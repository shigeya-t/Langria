import { configs, translationModes, targetLanguages, customTarget, targetLanguageName, loadSettings, modelFor, isConfigured, requestUnlock, unlockVault, missingKeyMessage, contentScripts } from './lib/providers.js';

const $ = (selector) => document.querySelector(selector);
const t = (key, params) => LangriaI18n.t(key, params);
let tabId = null;
let pageState = null;
let missingSites = []; // Frame sites on the page that Langria has no access to.
let framesRender = 0;
let shownSettings = null; // Settings the popup shows, for the rate limit note.
let limitTimer = null;

function fillSelect(select, entries, value) {
  select.innerHTML = '';
  for (const [key, label] of entries) select.add(new Option(label, key));
  select.value = value;
}

function renderProvider(settings) {
  shownSettings = settings;
  document.querySelectorAll('.provider').forEach((button) => {
    const active = button.dataset.provider === settings.provider;
    button.classList.toggle('active', active);
    button.setAttribute('aria-selected', active);
  });
  $('#modelLabel').textContent = modelFor(settings);
  // A passphrase can be typed right here; a passkey needs the unlock window
  // because Chrome closes the popup when it shows its passkey dialog.
  const passphrase = settings.locked && settings.lockMethod === 'passphrase';
  $('#unlockPassphrase').hidden = !passphrase;
  // No key for any service yet: the guide says where to get one, in place of
  // the missing-key warning. Locked keys do not count as missing, and an
  // OpenAI-compatible API may need none.
  const setup = !settings.locked && settings.provider !== 'compatible' && !settings.compatibleUrl && !Object.values(settings.apiKeys || {}).some(Boolean);
  $('#setupGuide').hidden = !setup;
  if (setup && (!pageState || pageState.status === 'idle')) showStatus('');
  else if (passphrase) showStatus(t('popup.lockedPassphrase'), 'warn');
  else if (settings.locked) showStatus(t('popup.lockedPasskey'), 'warn');
  else if (!isConfigured(settings)) showStatus(missingKeyMessage(settings), 'warn');
  else if (!pageState || pageState.status === 'idle') showStatus('');
}

function showStatus(message, tone = '') {
  $('#status').textContent = message;
  $('#status').className = `status ${tone}`;
}

// While translating, says why it is slow or paused: the service worker
// records a wait after a 429 and the per-minute limit it learned (Gemini's
// free tier, for instance), so the page does not just look stuck.
async function renderLimit() {
  clearTimeout(limitTimer);
  const { rateLimitWait: wait, learnedLimits = {} } = await chrome.storage.session.get(['rateLimitWait', 'learnedLimits']).catch(() => ({}));
  let text = '';
  if (pageState?.status === 'translating' && shownSettings) {
    const { provider } = shownSettings, model = modelFor(shownSettings), name = configs[provider].name;
    const seconds = wait?.provider === provider && wait.model === model ? Math.ceil((wait.until - Date.now()) / 1000) : 0;
    const pace = learnedLimits[`${provider}:${model}`];
    if (seconds > 0) {
      text = t(wait.busy ? 'limit.waitBusy' : wait.perMinute ? 'limit.waitCount' : 'limit.wait', { name, model, limit: wait.perMinute, seconds });
      limitTimer = setTimeout(renderLimit, 1000);
    } else if (pace) text = t('popup.limitPace', { name, limit: pace });
  }
  $('#limitNote').textContent = text;
}

// Frames from other sites are translated only once the user allows each site.
async function renderFrames(sites = []) {
  const run = ++framesRender;
  const missing = [];
  for (const site of sites) if (!(await chrome.permissions.contains({ origins: [site] }))) missing.push(site);
  if (run !== framesRender) return;
  missingSites = missing;
  $('#framesNotice').hidden = !missing.length;
  $('#framesText').textContent = t('popup.framesNotice', { sites: missing.map((site) => site.split('//')[1].slice(0, -2)).join(', ') });
}

function renderPage(state) {
  pageState = state;
  renderFrames(state.frameSites);
  renderLimit();
  const button = $('#actionButton');
  button.disabled = false;
  const progress = $('#progress');
  progress.hidden = state.status !== 'translating';
  if (state.total) $('#progressBar').style.width = `${Math.round((state.done / state.total) * 100)}%`;
  if (state.status === 'translating') {
    button.textContent = t('popup.stop');
    showStatus(state.total ? t('popup.translatingCount', { done: state.done, total: state.total }) : t('popup.translating'));
  } else if (state.status === 'translated') {
    button.textContent = t('popup.restore');
    showStatus(state.total ? t('popup.translated', { total: state.total }) : t('popup.nothing'), 'ok');
  } else if (state.status === 'error') {
    button.textContent = t(state.done ? 'popup.restore' : 'popup.retry');
    showStatus(state.error, 'error');
  } else {
    button.textContent = t('popup.translate');
  }
}

// True while the page shows (or is fetching) a translation.
function pageTranslated() {
  return Boolean(pageState && (pageState.status === 'translating' || pageState.status === 'translated' || (pageState.status === 'error' && pageState.done)));
}

// After the target language or translation mode changes on a translated page, translate it again
// right away instead of making the user restore and translate by hand.
async function retranslate() {
  if (!pageTranslated()) return;
  const settings = await loadSettings();
  const target = targetLanguageName(settings);
  if (!target || (target === pageState.target && settings.mode === pageState.mode) || settings.locked) return;
  // Restoring first would throw away the translation on screen for a request
  // that is bound to fail.
  if (!isConfigured(settings)) { showStatus(missingKeyMessage(settings), 'warn'); return; }
  try {
    await chrome.tabs.sendMessage(tabId, { type: 'restorePage' });
    renderPage(await chrome.tabs.sendMessage(tabId, { type: 'translatePage' }));
  } catch {
    showStatus(t('popup.retranslateFailed'), 'error');
  }
}

async function connectToTab() {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  tabId = tab?.id;
  try {
    await chrome.scripting.executeScript({ target: { tabId }, files: contentScripts });
    renderPage(await chrome.tabs.sendMessage(tabId, { type: 'getStatus' }));
  } catch {
    $('#actionButton').disabled = true;
    showStatus(t('popup.unsupported'), 'warn');
  }
}

async function init() {
  const settings = await loadSettings();
  LangriaI18n.apply();
  $('#actionButton').textContent = t('popup.translate');
  // Everything here comes from storage and the tab, so reloading redraws it in the new language.
  LangriaI18n.mountSwitch($('#langSwitch'), async (language) => { await chrome.storage.local.set({ uiLanguage: language }); location.reload(); });
  fillSelect($('#modeSelect'), Object.keys(translationModes).map((key) => [key, t(`mode.${key}`)]), settings.mode);
  fillSelect($('#targetSelect'), [...Object.keys(targetLanguages).map((key) => [key, LangriaI18n.languageLabel(key)]), [customTarget, t('target.other')]], settings.target);
  $('#customTarget').value = settings.customTarget;
  $('#customTarget').hidden = settings.target !== customTarget;
  $('#hoverOriginal').checked = settings.hoverOriginal;
  renderProvider(settings);
  await connectToTab();
  if (pageState) renderProvider(settings);

  document.querySelectorAll('.provider').forEach((button) => button.addEventListener('click', async () => {
    await chrome.storage.local.set({ provider: button.dataset.provider });
    renderProvider(await loadSettings());
  }));
  $('#modeSelect').addEventListener('change', async () => {
    await chrome.storage.local.set({ mode: $('#modeSelect').value });
    retranslate();
  });
  // Pages already translated follow this at once (content.js watches it).
  $('#hoverOriginal').addEventListener('change', () => chrome.storage.local.set({ hoverOriginal: $('#hoverOriginal').checked }));
  let retranslateTimer;
  $('#targetSelect').addEventListener('change', async () => {
    const target = $('#targetSelect').value;
    await chrome.storage.local.set({ target });
    $('#customTarget').hidden = target !== customTarget;
    if (target === customTarget) $('#customTarget').focus();
    retranslate();
  });
  // A typed language name is applied once typing pauses, or at once on Enter.
  $('#customTarget').addEventListener('input', async () => {
    clearTimeout(retranslateTimer);
    await chrome.storage.local.set({ customTarget: $('#customTarget').value.trim() });
    retranslateTimer = setTimeout(retranslate, 1000);
  });
  $('#customTarget').addEventListener('keydown', (event) => {
    if (event.key !== 'Enter') return;
    clearTimeout(retranslateTimer);
    if (pageTranslated()) retranslate();
    else $('#actionButton').click();
  });
  $('#openOptions').addEventListener('click', () => chrome.runtime.openOptionsPage());
  // The guide is about Gemini, so it is made the service to use.
  $('#setupEnterKey').addEventListener('click', async () => { await chrome.storage.local.set({ provider: 'gemini' }); chrome.runtime.openOptionsPage(); window.close(); });
  $('#allowFrames').addEventListener('click', () => {
    // Asked first, while the click still counts as a user gesture. Chrome may
    // close the popup when it asks, so the service worker starts the frames
    // (permissions.onAdded) for the tab saved here.
    const request = chrome.permissions.request({ origins: missingSites });
    chrome.storage.session.set({ framesTab: tabId });
    request.then((granted) => { if (granted) renderFrames(pageState?.frameSites); }, () => {});
  });
  $('#unlockPassphrase').addEventListener('keydown', (event) => { if (event.key === 'Enter') $('#actionButton').click(); });
  $('#actionButton').addEventListener('click', async () => {
    const restore = pageTranslated();
    if (!restore) {
      let current = await loadSettings();
      if (!targetLanguageName(current)) { showStatus(t('popup.enterTarget'), 'warn'); $('#customTarget').focus(); return; }
      if (current.locked && current.lockMethod === 'passphrase') {
        const passphrase = $('#unlockPassphrase').value;
        if (!passphrase) { $('#unlockPassphrase').focus(); return; }
        try {
          await unlockVault(passphrase);
        } catch (error) {
          showStatus(LangriaVault.friendlyError(error), 'error');
          $('#unlockPassphrase').select();
          return;
        }
        current = await loadSettings();
        $('#unlockPassphrase').hidden = true;
      }
      if (current.locked) { await requestUnlock(tabId, { type: 'translatePage' }); window.close(); return; }
      if (!isConfigured(current)) { chrome.runtime.openOptionsPage(); return; }
      // The content script drives the translation, so the popup can close once it
      // has the request. Closing before the reply can drop the message while
      // Chrome is still opening the channel to the tab.
      $('#actionButton').disabled = true;
      showStatus(t('popup.starting'));
      try {
        const state = await chrome.tabs.sendMessage(tabId, { type: 'translatePage' });
        if (state?.status === 'error') { renderPage(state); return; }
        window.close();
      } catch {
        renderPage(pageState || { status: 'idle' });
        showStatus(t('popup.startFailed'), 'error');
      }
      return;
    }
    renderPage(await chrome.tabs.sendMessage(tabId, { type: 'restorePage' }));
  });

  // Progress updates broadcast by the content script.
  chrome.runtime.onMessage.addListener((message, sender) => {
    if (message.type === 'status' && sender.tab?.id === tabId) renderPage(message);
  });
  chrome.storage.onChanged.addListener((changes, area) => { if (area === 'session' && (changes.rateLimitWait || changes.learnedLimits)) renderLimit(); });
}

init();
