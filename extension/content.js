// Injected on demand (popup, shortcut, context menu). The guard keeps repeated
// injections into the same page from registering duplicate listeners.
if (!window.__langriaLoaded) {
  window.__langriaLoaded = true;

  const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEMPLATE', 'TEXTAREA', 'INPUT', 'SELECT', 'OPTION', 'CODE', 'PRE', 'KBD', 'SAMP', 'VAR', 'SVG', 'MATH', 'CANVAS', 'IFRAME']);
  const BATCH_CHARS = 2500;
  const BATCH_SEGMENTS = 40;
  // The first request is kept small so something appears quickly; the model
  // takes longer the more it has to write before replying.
  const FIRST_BATCH_CHARS = 400;
  const FIRST_BATCH_SEGMENTS = 8;
  const CONCURRENCY = 3;

  const originals = new Map(); // Text node -> original text, for restoring.
  // Translation -> original text. Some pages copy or re-render text into new
  // nodes, which `originals` does not know; restoring looks those up here so
  // a retranslation never starts from already translated text.
  const sources = new Map();
  // Nodes added after translation started that hold one of our translations.
  // Only these are restored through `sources`: text the page had from the
  // start may match a translation by chance and must be left alone.
  const copies = new Set();
  let seen = new WeakSet(); // Nodes already queued, so dynamic content is not translated twice.
  let state = { status: 'idle', done: 0, total: 0, error: '', target: '', mode: '' };
  let generation = 0; // Bumped on restore so late replies are ignored.
  let observer = null; // MutationObserver for content added after translation starts.
  let visibility = null; // IntersectionObserver for text approaching the viewport.
  const nodesByElement = new Map(); // Element -> text nodes waiting for it to come into view.
  let queue = []; // Text nodes in view, waiting to be sent.
  let inFlight = 0;
  let pumpTimer = null;
  let firstBatch = true;
  let pendingNodes = [];
  let observerTimer = null;
  let bubbleHost = null;

  // Frames from other sites cannot be reached from the page. Each one Langria
  // may access (a site the user allowed in the popup) gets its own copy of
  // this script, started through the service worker; the top frame starts
  // and stops them and adds their progress to its own.
  const isTop = window === window.top;
  // A frame its parent can reach (same site) is translated from the parent.
  const reachedByParent = !isTop && Boolean(window.frameElement);
  const otherSiteFrames = new Set(); // Frame elements whose document cannot be reached.
  const frameStates = new Map(); // Frame id -> state of a frame translated on its own.
  let framesTimer = null;

  // UI text follows the language picked in the extension (lib/i18n.js is
  // injected before this script).
  const { t } = LangriaI18n;
  const languageReady = chrome.storage.local.get('uiLanguage').then(({ uiLanguage }) => LangriaI18n.setLanguage(uiLanguage), () => {});
  chrome.storage.onChanged.addListener((changes, area) => { if (area === 'local' && changes.uiLanguage) LangriaI18n.setLanguage(changes.uiLanguage.newValue); });

  const isOwnUi = (element) => bubbleHost && (element === bubbleHost || bubbleHost.contains(element));

  function setState(patch) {
    state = { ...state, ...patch };
    publish();
  }

  function publish() {
    if (isTop) chrome.runtime.sendMessage({ type: 'status', ...overall() }).catch(() => {});
    else chrome.runtime.sendMessage({ type: 'frameStatus', state: { ...state, frameSites: frameSites() } }).catch(() => {});
  }

  // This document's state with the frames translated on their own added in.
  function overall() {
    const frames = [...frameStates.values()];
    const result = { ...state, frameSites: [...new Set([...frameSites(), ...frames.flatMap((frame) => frame.frameSites || [])])] };
    const running = frames.filter((frame) => frame.status !== 'idle');
    if (state.status === 'idle' || !running.length) return result;
    const all = [state, ...running];
    const failed = all.find((item) => item.status === 'error');
    const status = failed ? 'error' : all.some((item) => item.status === 'translating') ? 'translating' : state.status;
    const sum = (key) => all.reduce((total, item) => total + (item[key] || 0), 0);
    return { ...result, status, error: failed?.error || '', done: sum('done'), total: sum('total') };
  }

  // The match pattern for a frame's site, which the popup asks access for.
  // Patterns cannot hold a port, so one covers every port of the host.
  function sitePattern(frame) {
    try {
      const url = new URL(frame.src, frame.baseURI);
      return /^https?:$/.test(url.protocol) ? `${url.protocol}//${url.hostname}/*` : null;
    } catch {
      return null;
    }
  }

  // Sites of the frames that need their own access. Small or hidden frames
  // (trackers, captcha badges and the like) are not worth asking about.
  function frameSites() {
    for (const frame of document.querySelectorAll('iframe, frame')) if (!frame.contentDocument && !skipFrame(frame)) otherSiteFrames.add(frame);
    const sites = new Set();
    for (const frame of otherSiteFrames) {
      if (!frame.isConnected || frame.offsetWidth < 200 || frame.offsetHeight < 100 || !frame.checkVisibility({ opacityProperty: true, visibilityProperty: true })) continue;
      const site = sitePattern(frame);
      if (site) sites.add(site);
    }
    return [...sites];
  }

  // Asks the service worker to inject into and start the frames from other
  // sites. Only frames Langria has access to are reached; it does nothing
  // for the rest.
  function translateFrames() {
    clearTimeout(framesTimer);
    framesTimer = setTimeout(() => chrome.runtime.sendMessage({ type: 'translateFrames' }).catch(() => {}), 300);
  }

  // One character is usually a symbol or a mark, but a Han character can be a
  // whole word (旅, 食 in a menu). One that follows a digit, like the 月 of
  // <b>12</b>月, only makes sense with it and is left alone.
  function isLoneWord(node, text) {
    return /^\p{Script=Han}$/u.test(text) && !/\d\s*$/.test((node.previousSibling || node.parentNode.previousSibling)?.textContent ?? '');
  }

  function alreadyInTarget(text, target) {
    // Only skips text that is clearly in the target already: kana is only
    // used in Japanese, while plain Latin letters are shared by many
    // languages. The model returns other segments in the target unchanged.
    return target === 'Japanese' && /[぀-ヿ]/.test(text);
  }

  // The element a text node sits in. Text placed directly in a shadow root
  // has no parent element, so its host stands in.
  const elementOf = (node) => node.parentElement || node.parentNode?.host || null;
  // Steps out of a shadow root to its host, so attributes such as
  // translate="no" on a host also cover its shadow tree.
  const parentOf = (element) => element.parentElement || element.parentNode?.host || null;

  function shouldSkipElement(element) {
    for (let current = element; current && current !== current.ownerDocument.body; current = parentOf(current)) {
      if (SKIP_TAGS.has(current.tagName.toUpperCase())) return true;
      if (current.isContentEditable || isOwnUi(current)) return true;
      if (current.getAttribute('translate') === 'no' || current.classList.contains('notranslate')) return true;
    }
    return false;
  }

  // Shadow roots and frames are separate trees that a TreeWalker does not
  // enter. Closed shadow roots are reached through chrome.dom, which only
  // custom elements are checked with to keep the walk cheap. Cross-origin
  // frames give no contentDocument and are left alone.
  function innerTree(element) {
    const shadow = element.shadowRoot || (element.localName.includes('-') && chrome.dom?.openOrClosedShadowRoot?.(element));
    if (shadow) return shouldSkipElement(element) ? null : shadow;
    if (element.localName !== 'iframe' && element.localName !== 'frame') return null;
    if (skipFrame(element)) return null;
    watchFrameLoads(element);
    if (element.contentDocument) return element.contentDocument.body || null;
    otherSiteFrames.add(element);
    if (visibility) translateFrames();
    return null;
  }

  const skipFrame = (frame) => frame.getAttribute('translate') === 'no' || frame.classList.contains('notranslate') || shouldSkipElement(parentOf(frame));

  // A frame that loads or navigates after translation started gets a new
  // document, which is collected and watched like the first one.
  const framesWatched = new WeakSet();
  function watchFrameLoads(frame) {
    if (framesWatched.has(frame)) return;
    framesWatched.add(frame);
    frame.addEventListener('load', () => {
      const tree = visibility && frame.isConnected && innerTree(frame);
      if (tree) watchNodes(collectTree(tree, state.target));
    });
  }

  function collectTree(tree, target) {
    observer?.observe(tree, { childList: true, subtree: true });
    listenHover(tree);
    return collectTextNodes(tree, target);
  }

  function collectTextNodes(root, target) {
    const nodes = [];
    if (!root) return nodes;
    if (root.nodeType === Node.TEXT_NODE) root = root.parentNode;
    if (!root) return nodes;
    const trees = [];
    if (root.nodeType === Node.ELEMENT_NODE) {
      // The walker never filters its root, so a root that is itself a
      // shadow host or a frame (e.g. one just added) is checked here.
      const tree = innerTree(root);
      if (tree) trees.push(tree);
      else if (shouldSkipElement(root)) return nodes;
    }
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        if (node.nodeType === Node.ELEMENT_NODE) {
          const tree = innerTree(node);
          if (tree) trees.push(tree);
          return NodeFilter.FILTER_SKIP;
        }
        if (seen.has(node) || originals.has(node)) return NodeFilter.FILTER_REJECT;
        const text = node.data.trim();
        // A copy of our own translation; restoring puts its original back.
        if (sources.has(text)) { copies.add(node); return NodeFilter.FILTER_REJECT; }
        if ((text.length < 2 && !isLoneWord(node, text)) || !/\p{L}/u.test(text) || alreadyInTarget(text, target)) return NodeFilter.FILTER_REJECT;
        return shouldSkipElement(elementOf(node)) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT;
      }
    });
    while (walker.nextNode()) nodes.push(walker.currentNode);
    for (const tree of trees) nodes.push(...collectTree(tree, target));
    return nodes;
  }

  // Only text near the viewport is translated. Elements are watched with an
  // IntersectionObserver and queued when they scroll within this margin.
  const VIEWPORT_MARGIN = '50% 0px';

  function watchNodes(nodes) {
    for (const node of nodes) {
      seen.add(node);
      const element = elementOf(node);
      if (!element) continue;
      if (!nodesByElement.has(element)) {
        nodesByElement.set(element, []);
        visibility.observe(element);
      }
      nodesByElement.get(element).push(node);
    }
  }

  function onVisibility(entries) {
    let added = 0;
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      visibility.unobserve(entry.target);
      const nodes = nodesByElement.get(entry.target) || [];
      nodesByElement.delete(entry.target);
      queue.push(...nodes);
      added += nodes.length;
    }
    if (added) setState({ total: state.total + added });
    schedulePump();
  }

  function schedulePump() {
    clearTimeout(pumpTimer);
    pumpTimer = setTimeout(pump, 120);
  }

  // Rects inside a frame are relative to the frame; this shifts them into the page.
  function frameOffset(doc) {
    const offset = { left: 0, top: 0 };
    for (let view = doc.defaultView; view && view !== window && view.frameElement; view = view.parent) {
      const rect = view.frameElement.getBoundingClientRect();
      offset.left += rect.left; offset.top += rect.top;
    }
    return offset;
  }

  function distanceFromViewport(node) {
    const rect = elementOf(node)?.getBoundingClientRect();
    if (!rect) return Infinity;
    const offset = frameOffset(node.ownerDocument).top;
    const top = rect.top + offset, bottom = rect.bottom + offset;
    if (bottom < 0) return -bottom;
    if (top > window.innerHeight) return top - window.innerHeight;
    return 0;
  }

  // Picks the queued segments closest to what the user is looking at right
  // now, so fast scrolling never leaves the visible area waiting behind text
  // that has already scrolled away.
  function takeBatch() {
    const distances = new Map(queue.filter((node) => node.isConnected).map((node) => [node, distanceFromViewport(node)]));
    const sorted = [...distances.keys()].sort((a, b) => distances.get(a) - distances.get(b));
    const [maxChars, maxSegments] = firstBatch ? [FIRST_BATCH_CHARS, FIRST_BATCH_SEGMENTS] : [BATCH_CHARS, BATCH_SEGMENTS];
    const batch = [];
    let size = 0;
    for (const node of sorted) {
      const length = node.data.trim().length;
      if (batch.length && (size + length > maxChars || batch.length >= maxSegments)) break;
      batch.push(node); size += length;
    }
    if (batch.length) firstBatch = false;
    queue = sorted.slice(batch.length);
    // Document order inside a batch lets adjacent fragments give each other context.
    return batch.sort((a, b) => (a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1));
  }

  function applyTranslation(node, translated) {
    if (!node.isConnected || !translated) return;
    const original = node.data;
    const leading = original.match(/^\s*/)[0], trailing = original.match(/\s*$/)[0];
    if (!originals.has(node)) originals.set(node, original);
    node.data = leading + translated.trim() + trailing;
    sources.set(translated.trim(), (originals.get(node) || original).trim());
  }

  // The original of a node that still holds our translation, or null.
  function originalOf(node) {
    const text = node.data.trim();
    if (!sources.has(text)) return null; // The page has changed it since.
    if (originals.has(node)) return originals.get(node);
    if (!copies.has(node)) return null;
    return node.data.match(/^\s*/)[0] + sources.get(text) + node.data.match(/\s*$/)[0];
  }

  function pump() {
    if (!visibility) return;
    while (inFlight < CONCURRENCY && queue.length) sendBatch(takeBatch());
    const status = inFlight || queue.length ? 'translating' : 'translated';
    if (state.status !== status) setState({ status });
  }

  async function sendBatch(batch) {
    if (!batch.length) return;
    const run = generation;
    inFlight++;
    try {
      const response = await chrome.runtime.sendMessage({ type: 'translateSegments', segments: batch.map((node) => node.data.trim()), target: state.target });
      if (run !== generation) return;
      if (response?.error) throw new Error(response.error);
      batch.forEach((node, index) => applyTranslation(node, response.translations[index]));
      inFlight--;
      setState({ done: state.done + batch.length });
      pump();
    } catch (error) {
      if (run !== generation) return;
      // Replies still in flight for this run are dropped, so they cannot
      // count inFlight below zero and report the page as translating again.
      generation++;
      stopWatching();
      setState({ status: 'error', error: error.message });
    }
  }

  function startObserver() {
    if (observer) return;
    observer = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        mutation.addedNodes.forEach((node) => { if (!isOwnUi(node)) pendingNodes.push(node); });
      }
      clearTimeout(observerTimer);
      observerTimer = setTimeout(() => {
        const roots = pendingNodes; pendingNodes = [];
        if (visibility) watchNodes(roots.flatMap((root) => (root.isConnected ? collectTextNodes(root, state.target) : [])));
      }, 300);
    });
    observer.observe(document.body, { childList: true, subtree: true });
    listenHover(document.body);
  }

  function stopWatching() {
    observer?.disconnect();
    observer = null;
    clearTimeout(observerTimer);
    pendingNodes = [];
    visibility?.disconnect();
    visibility = null;
    nodesByElement.clear();
    queue = [];
    inFlight = 0;
    clearTimeout(pumpTimer);
    clearTimeout(framesTimer);
  }

  async function translatePage() {
    if (state.status === 'translating' || state.status === 'translated') return overall();
    const { settings } = await chrome.runtime.sendMessage({ type: 'getSettings' });
    await languageReady;
    const { target, mode } = settings;
    if (!target) return failStart(new Error(t('ext.missingTargetPopup')));
    seen = new WeakSet(); // Lets a retry after an error pick up segments that failed.
    firstBatch = true;
    frameStates.clear();
    setState({ status: 'translating', done: 0, total: 0, error: '', target, mode });
    visibility = new IntersectionObserver(onVisibility, { rootMargin: VIEWPORT_MARGIN });
    // The observer comes first so shadow roots and frames found while
    // collecting can be added to it.
    startObserver();
    watchNodes(collectTextNodes(document.body, target));
    schedulePump();
    return overall();
  }

  function failStart(error) {
    setState({ status: 'error', done: 0, error: error?.message || t('ext.startFailed') });
    return overall();
  }

  function restorePage() {
    generation++;
    hideOriginal();
    stopWatching();
    for (const [node, text] of originals) if (node.isConnected) node.data = text;
    originals.clear();
    for (const node of copies) {
      const text = node.isConnected ? originalOf(node) : null;
      if (text !== null) node.data = text;
    }
    copies.clear();
    sources.clear();
    if (isTop) {
      frameStates.clear();
      chrome.runtime.sendMessage({ type: 'restoreFrames' }).catch(() => {});
    }
    setState({ status: 'idle', done: 0, total: 0, error: '' });
    return overall();
  }

  // ---- Original text on hover ----------------------------------------------

  // Resting the pointer on translated text shows the original of the whole
  // paragraph: links and bold text split it into many nodes, and a fragment
  // alone is hard to compare. On unless turned off in the popup.
  const HOVER_DELAY = 500;
  const HOVER_SLACK = 6; // Covers the gaps between lines, which no text rect includes.
  let hoverEnabled = true;
  let hoverEvent = null; // Last event handled, so an outer tree does not handle it again.
  let hoverTimer = null;
  let tipHost = null;
  let tipBlock = null; // What the tip shows; see blockAt().
  chrome.storage.local.get('hoverOriginal').then(({ hoverOriginal }) => { hoverEnabled = hoverOriginal !== false; }, () => {});
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local' || !changes.hoverOriginal) return;
    hoverEnabled = changes.hoverOriginal.newValue !== false;
    if (!hoverEnabled) hideOriginal();
  });

  // `tree` is a document's body or a shadow root. Shadow roots need listeners
  // of their own, since events are retargeted to the host outside them.
  // Adding the same listener again has no effect.
  function listenHover(tree) {
    const root = tree.nodeType === Node.DOCUMENT_FRAGMENT_NODE ? tree : tree.ownerDocument;
    root.addEventListener('mousemove', onHover, { passive: true });
    root.addEventListener('mouseover', onHover, { passive: true }); // Entering a frame gives no mousemove.
    root.addEventListener('scroll', hideOriginal, { capture: true, passive: true });
    if (root === tree) return;
    root.addEventListener('mousedown', hideOriginal, true);
    root.addEventListener('keydown', hideOriginal, true);
    root.documentElement.addEventListener('mouseleave', hideOriginal);
  }

  function onHover(event) {
    if (event === hoverEvent) return;
    hoverEvent = event;
    clearTimeout(hoverTimer);
    if (!hoverEnabled || event.buttons || !originals.size) { hideOriginal(); return; }
    const root = event.target.getRootNode(), { clientX: x, clientY: y } = event;
    if (tipBlock) {
      const block = blockAt(root, x, y);
      if (block ? block.element === tipBlock.element : root === tipBlock.root && within(tipBlock.rect, x, y)) return;
      hideOriginal();
    }
    hoverTimer = setTimeout(() => showOriginal(blockAt(root, x, y), x, y), HOVER_DELAY);
  }

  const within = (rect, x, y) => x >= rect.left && x <= rect.right && y >= rect.top - HOVER_SLACK && y <= rect.bottom + HOVER_SLACK;

  function textRects(node) {
    const range = node.ownerDocument.createRange();
    range.selectNodeContents(node);
    return [...range.getClientRects()];
  }

  // The paragraph whose text is at a point. Looks below the topmost element
  // too, because a card's link often covers its text with an empty layer, but
  // not below anything that hides what is under it.
  function blockAt(root, x, y) {
    for (const element of root.elementsFromPoint?.(x, y) || []) {
      if (isOwnUi(element)) return null;
      const node = [...element.childNodes].find((child) => child.nodeType === Node.TEXT_NODE && child.data.trim() && textRects(child).some((rect) => within(rect, x, y)));
      if (node) return blockOf(node, root);
      const { backgroundColor, backgroundImage } = getComputedStyle(element);
      if (backgroundImage !== 'none' || !/^rgba\(.*, 0\)$/.test(backgroundColor) || /^(img|video|canvas|iframe)$/i.test(element.localName)) return null;
    }
    return null;
  }

  // The closest ancestor that is not inline, with the text laid out in it.
  function blockOf(node, root) {
    let element = node.parentNode;
    while (element.nodeType === Node.ELEMENT_NODE && element.parentNode && /^(inline|contents|ruby.*)$/.test(getComputedStyle(element).display)) element = element.parentNode;
    const nodes = [];
    const walker = document.createTreeWalker(element, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
      acceptNode(child) {
        if (child.nodeType === Node.TEXT_NODE || child.localName === 'br') return NodeFilter.FILTER_ACCEPT;
        // Blocks inside this one are paragraphs of their own.
        return /^(inline|contents|ruby)/.test(getComputedStyle(child).display) && !/^(textarea|select|svg)$/i.test(child.localName) ? NodeFilter.FILTER_SKIP : NodeFilter.FILTER_REJECT;
      }
    });
    while (walker.nextNode()) nodes.push(walker.currentNode);
    const rects = nodes.filter((child) => child.nodeType === Node.TEXT_NODE && child.data.trim()).flatMap(textRects);
    const rect = {
      left: Math.min(...rects.map((item) => item.left)), right: Math.max(...rects.map((item) => item.right)),
      top: Math.min(...rects.map((item) => item.top)), bottom: Math.max(...rects.map((item) => item.bottom))
    };
    return { element, root, nodes, rect };
  }

  // The original of a block, or '' when none of its text was changed.
  function originalText({ nodes }) {
    let changed = false;
    const text = nodes.map((node) => {
      if (node.nodeType !== Node.TEXT_NODE) return '\n';
      const original = originalOf(node) ?? node.data;
      if (original.trim() !== node.data.trim()) changed = true;
      const parent = elementOf(node);
      return parent && getComputedStyle(parent).whiteSpace.startsWith('pre') ? original : original.replace(/\s+/g, ' ');
    }).join('');
    return changed ? text.replace(/ *\n */g, '\n').replace(/ {2,}/g, ' ').trim() : '';
  }

  function showOriginal(block, x, y) {
    if (!block || bubbleHost?.isConnected) return;
    const text = originalText(block);
    if (!text) return;
    if (!tipHost) {
      tipHost = document.createElement('langria-original');
      tipHost.attachShadow({ mode: 'open' }).innerHTML = `
        <style>
          :host { all: initial; position: fixed; z-index: 2147483647; pointer-events: none; }
          .card { width: max-content; max-width: min(480px, calc(100vw - 16px)); box-sizing: border-box; padding: 10px 14px 12px; border-radius: 12px; background: #171c1d; color: #edf0ea; border: 1px solid #2a3233; box-shadow: 0 12px 36px rgba(0,0,0,.35); font: 14px/1.6 "Noto Sans JP", system-ui, sans-serif; }
          .head { margin-bottom: 6px; color: #8f9894; font: 700 11px/1 system-ui, sans-serif; letter-spacing: .04em; }
          .body { display: -webkit-box; -webkit-box-orient: vertical; overflow: hidden; white-space: pre-wrap; overflow-wrap: anywhere; }
          @media (prefers-color-scheme: light) { .card { background: #fff; color: #161a17; border-color: #dde2d9; box-shadow: 0 12px 36px rgba(0,0,0,.18); } .head { color: #69726c; } }
        </style>
        <div class="card" role="tooltip"><div class="head"></div><div class="body" dir="auto"></div></div>`;
    }
    const shadow = tipHost.shadowRoot;
    const card = shadow.querySelector('.card'), body = shadow.querySelector('.body');
    shadow.querySelector('.head').textContent = t('ext.original');
    body.textContent = text;
    body.style.webkitLineClamp = '';
    tipHost.style.left = tipHost.style.top = '0';
    document.documentElement.appendChild(tipHost);
    tipBlock = block;

    // Clear of the paragraph when there is room, so both can be read side by
    // side; otherwise next to the pointer, cut to the space there.
    const offset = frameOffset(block.element.ownerDocument);
    const { width, height } = card.getBoundingClientRect();
    const above = block.rect.top + offset.top - 8, below = block.rect.bottom + offset.top + 8;
    const pointer = y + offset.top;
    let top;
    if (below >= 0 && below + height <= window.innerHeight - 8) top = below;
    else if (above <= window.innerHeight && above - height >= 8) top = above - height;
    else {
      const under = pointer < window.innerHeight / 2;
      const room = (under ? window.innerHeight - pointer : pointer) - 32;
      if (height > room) {
        const lineHeight = parseFloat(getComputedStyle(body).lineHeight);
        body.style.webkitLineClamp = Math.max(1, Math.floor((room - (height - body.offsetHeight)) / lineHeight));
      }
      top = under ? pointer + 24 : pointer - 24 - card.offsetHeight;
    }
    tipHost.style.top = `${top}px`;
    tipHost.style.left = `${Math.max(8, Math.min(x + offset.left - 40, document.documentElement.clientWidth - width - 8))}px`;
  }

  function hideOriginal() {
    clearTimeout(hoverTimer);
    tipBlock = null;
    tipHost?.remove();
  }

  // ---- Selection translation bubble ----------------------------------------

  function selectionRect() {
    const selection = window.getSelection();
    if (selection && selection.rangeCount) {
      const rect = selection.getRangeAt(0).getBoundingClientRect();
      if (rect.width || rect.height) return rect;
    }
    return { left: window.innerWidth / 2 - 180, bottom: 80, top: 80 };
  }

  function showBubble(text, { loading = false, error = false } = {}) {
    if (!bubbleHost) {
      bubbleHost = document.createElement('langria-bubble');
      const shadow = bubbleHost.attachShadow({ mode: 'open' });
      shadow.innerHTML = `
        <style>
          :host { all: initial; position: fixed; z-index: 2147483647; }
          .card { width: min(360px, calc(100vw - 32px)); max-height: 320px; overflow: auto; box-sizing: border-box; padding: 14px 16px 16px; border-radius: 14px; background: #171c1d; color: #edf0ea; border: 1px solid #2a3233; box-shadow: 0 18px 50px rgba(0,0,0,.35); font: 14px/1.7 "Noto Sans JP", system-ui, sans-serif; }
          .head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 8px; color: #8f9894; font: 700 11px/1 system-ui, sans-serif; letter-spacing: .04em; }
          .brand { display: flex; align-items: center; gap: 6px; } .brand i { width: 7px; height: 7px; border-radius: 99px; background: #c8f859; }
          button { border: 0; background: transparent; color: #8f9894; cursor: pointer; font: 16px/1 system-ui; padding: 2px 4px; } button:hover { color: #edf0ea; }
          .body { white-space: pre-wrap; word-break: break-word; } .body.loading { color: #8f9894; } .body.error { color: #ff8f8f; }
          .actions { display: flex; justify-content: flex-end; margin-top: 10px; } .copy { font: 700 11px system-ui; border: 1px solid #2a3233; border-radius: 8px; padding: 6px 10px; }
          @media (prefers-color-scheme: light) { .card { background: #fff; color: #161a17; border-color: #dde2d9; box-shadow: 0 18px 50px rgba(0,0,0,.15); } .head, button { color: #69726c; } button:hover { color: #161a17; } .brand i { background: #5f8a1a; } .copy { border-color: #dde2d9; } .body.loading { color: #69726c; } .body.error { color: #c62828; } }
        </style>
        <div class="card" role="dialog">
          <div class="head"><span class="brand"><i></i>Langria</span><button class="close">×</button></div>
          <div class="body"></div>
          <div class="actions"><button class="copy"></button></div>
        </div>`;
      shadow.querySelector('.close').addEventListener('click', hideBubble);
      shadow.querySelector('.copy').addEventListener('click', async (event) => {
        await navigator.clipboard.writeText(shadow.querySelector('.body').textContent);
        event.target.textContent = t('copied');
      });
      document.addEventListener('keydown', (event) => { if (event.key === 'Escape') hideBubble(); });
      document.addEventListener('mousedown', (event) => { if (bubbleHost?.isConnected && !event.composedPath().includes(bubbleHost)) hideBubble(); });
    }
    const shadow = bubbleHost.shadowRoot;
    shadow.querySelector('.card').setAttribute('aria-label', t('ext.bubble'));
    shadow.querySelector('.close').setAttribute('aria-label', t('ext.close'));
    const body = shadow.querySelector('.body');
    body.textContent = text;
    body.className = `body${loading ? ' loading' : ''}${error ? ' error' : ''}`;
    shadow.querySelector('.actions').style.display = loading || error ? 'none' : 'flex';
    shadow.querySelector('.copy').textContent = t('ext.copy');
    if (!bubbleHost.isConnected) {
      const rect = selectionRect();
      const top = rect.bottom + 340 < window.innerHeight ? rect.bottom + 8 : Math.max(8, rect.top - 340);
      bubbleHost.style.top = `${top}px`;
      bubbleHost.style.left = `${Math.max(8, Math.min(rect.left, window.innerWidth - 376))}px`;
      document.documentElement.appendChild(bubbleHost);
    }
  }

  function hideBubble() { clearInterval(waitTimer); bubbleHost?.remove(); }

  // Counts down a rate limit wait while the bubble is still loading.
  let waitTimer = null;
  function showWait({ until, perMinute, busy, name, model }) {
    clearInterval(waitTimer);
    const render = () => {
      const body = bubbleHost?.isConnected && bubbleHost.shadowRoot.querySelector('.body.loading');
      const seconds = Math.ceil((until - Date.now()) / 1000);
      if (!body || seconds <= 0) {
        clearInterval(waitTimer);
        if (body) body.textContent = t('status.translating');
        return;
      }
      body.textContent = t(busy ? 'limit.waitBusy' : perMinute ? 'limit.waitCount' : 'limit.wait', { name, model, limit: perMinute, seconds });
    };
    render();
    waitTimer = setInterval(render, 1000);
  }

  async function translateSelection(text) {
    const selected = (text || window.getSelection()?.toString() || '').trim();
    if (!selected) return;
    await languageReady;
    hideOriginal();
    hideBubble();
    showBubble(t('status.translating'), { loading: true });
    const response = await chrome.runtime.sendMessage({ type: 'translateText', text: selected });
    clearInterval(waitTimer);
    if (!bubbleHost?.isConnected) return;
    if (response?.error) showBubble(response.error, { error: true });
    else showBubble(response.translation);
  }

  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (message.type === 'translateSelection') {
      translateSelection(message.text);
      sendResponse({});
      return true;
    }
    if (message.type === 'selectionWait') { showWait(message); return false; }
    // Page-wide messages reach every frame of the tab; only the top frame
    // answers them. The other frames follow it through the service worker.
    if (!isTop) {
      if (message.type === 'translateFrame' && !reachedByParent) translatePage().then(() => sendResponse({}), (error) => { failStart(error); sendResponse({}); });
      else if (message.type === 'restoreFrame') { restorePage(); sendResponse({}); }
      else return false;
      return true;
    }
    if (message.type === 'frameStatus') {
      frameStates.set(message.frameId, message.state);
      publish();
      sendResponse({});
    } else if (message.type === 'getStatus') sendResponse(overall());
    else if (message.type === 'translatePage') translatePage().then(sendResponse, (error) => sendResponse(failStart(error)));
    else if (message.type === 'restorePage') sendResponse(restorePage());
    else if (message.type === 'toggle') {
      if (state.status === 'translating' || state.status === 'translated' || originals.size) sendResponse(restorePage());
      else translatePage().then(sendResponse, (error) => sendResponse(failStart(error)));
    } else return false;
    return true;
  });
}
