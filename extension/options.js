import { configs, loadSettings, normalizeBaseUrl, serverAccess } from './lib/providers.js';

const $ = (selector) => document.querySelector(selector);
const t = (key, params) => LangriaI18n.t(key, params);
const orbs = { openai: '✦', anthropic: 'A', gemini: '✧', compatible: '⇄' };

// `keepTyped` keeps values typed but not saved yet, for redrawing in another UI language.
function renderFields(settings, { keepTyped = false } = {}) {
  const typed = keepTyped ? [...$('#providerFields').querySelectorAll('input')].map((input) => [input.id, input.value]) : [];
  $('#providerFields').innerHTML = '';
  for (const [id, config] of Object.entries(configs)) {
    const compatible = id === 'compatible';
    const section = document.createElement('section');
    section.className = 'provider-card';
    section.innerHTML = `
      <h2><span class="provider-orb ${id}">${orbs[id]}</span>${compatible ? t('web.compatible') : config.name}</h2>${compatible ? `
      <label class="field-label" for="baseUrl">${t('web.baseUrl')}</label>
      <input id="baseUrl" class="model-input" type="text" inputmode="url" autocomplete="off" spellcheck="false" placeholder="https://example.com/v1" aria-describedby="baseUrlNote baseUrlHint" />
      <p class="field-note" id="baseUrlNote" role="status"></p>
      <p class="field-hint" id="baseUrlHint">${t('options.baseUrlHint')}</p>` : ''}
      <label class="field-label" for="key-${id}">${t('settings.apiKey')}</label>
      <div class="key-field"><input id="key-${id}" type="password" autocomplete="off" placeholder="${t(compatible ? 'web.compatibleKeyPlaceholder' : 'settings.keyPlaceholder')}" /><button type="button" data-toggle="key-${id}">${t('settings.show')}</button></div>
      <label class="field-label" for="model-${id}">${t('settings.model')}</label>
      <input id="model-${id}" class="model-input" type="text" placeholder="${compatible ? t('web.compatibleModelPlaceholder') : config.model}" />
      <label class="field-label" for="rate-${id}">${t('options.rateLimit')} <span class="hint">${t('options.rateHint')}</span></label>
      <input id="rate-${id}" class="model-input" type="number" min="0" step="1" />`;
    const keyInput = section.querySelector(`#key-${id}`);
    keyInput.value = keysLocked() ? '' : apiKeys()[id] || '';
    keyInput.disabled = keysLocked();
    section.querySelector(`[data-toggle="key-${id}"]`).disabled = keysLocked();
    if (keysLocked()) keyInput.placeholder = t('settings.lockedPlaceholder');
    section.querySelector(`#model-${id}`).value = settings.models?.[id] || config.model;
    section.querySelector(`#rate-${id}`).value = settings.rateLimits[id];
    $('#providerFields').appendChild(section);
  }
  $('#baseUrl').value = settings.compatibleUrl;
  $('#baseUrl').addEventListener('input', () => showBaseUrlNote(''));
  checkServerAccess(settings.compatibleUrl);
  for (const [id, value] of typed) {
    const input = document.getElementById(id);
    if (input && !input.disabled) input.value = value;
  }
  document.querySelectorAll('[data-toggle]').forEach((button) => button.addEventListener('click', () => {
    const input = document.getElementById(button.dataset.toggle);
    const hidden = input.type === 'password';
    input.type = hidden ? 'text' : 'password';
    button.textContent = t(hidden ? 'settings.hide' : 'settings.show');
  }));
}

function showBaseUrlNote(message) { $('#baseUrlNote').textContent = message; }

async function checkServerAccess(baseUrl) {
  const allowed = !baseUrl || await chrome.permissions.contains(serverAccess(baseUrl));
  showBaseUrlNote(allowed ? '' : t('options.noServerAccess', { site: new URL(baseUrl).host }));
}

function toast(message) {
  $('#toast').textContent = message;
  $('#toast').classList.add('show');
  setTimeout(() => $('#toast').classList.remove('show'), 1800);
}

$('#settingsForm').addEventListener('submit', async (event) => {
  event.preventDefault();
  const compatibleUrl = normalizeBaseUrl($('#baseUrl').value);
  if (!compatibleUrl && $('#baseUrl').value.trim()) { showBaseUrlNote(t('web.baseUrlInvalid')); $('#baseUrl').focus(); return; }
  // Asked first, while the click still counts as a user gesture. Chrome only
  // shows its prompt when the server is not allowed yet.
  const access = compatibleUrl && chrome.permissions.request(serverAccess(compatibleUrl)).catch(() => {});
  const models = {}, rateLimits = {};
  for (const [id, config] of Object.entries(configs)) {
    models[id] = $(`#model-${id}`).value.trim() || config.model;
    const rate = $(`#rate-${id}`).value.trim();
    rateLimits[id] = Math.max(0, Math.floor(Number(rate)) || 0);
  }
  await chrome.storage.local.set({ models, compatibleUrl, rateLimits, rateLimitsVersion: 1 });
  if (!keysLocked()) await saveApiKeys(typedKeys());
  $('#baseUrl').value = compatibleUrl;
  toast(t('options.saved'));
  await access;
  checkServerAccess(compatibleUrl);
});

// With encryption on, editing the keys needs the key derived on this page;
// keys unlocked earlier only sit in chrome.storage.session for translating.
let vault = null;
let unlocked = null; // { keys, key } while this page is unlocked.
let plain = {}; // Unencrypted keys, when encryption is off.
let sessionUnlocked = false; // Keys unlocked earlier are in chrome.storage.session.

function keysLocked() { return Boolean(vault && !unlocked); }
function apiKeys() { return vault ? unlocked?.keys || {} : plain; }
function typedKeys() { return Object.fromEntries(Object.keys(configs).map((id) => [id, $(`#key-${id}`).value.trim()])); }

async function saveApiKeys(keys) {
  if (!vault) { plain = keys; await chrome.storage.local.set({ apiKeys: keys }); return; }
  vault = await LangriaVault.reseal(vault, unlocked.key, keys);
  unlocked.keys = keys;
  await chrome.storage.local.set({ vault });
  await chrome.storage.session.set({ apiKeys: keys });
}

async function refresh() {
  ({ vault = null, apiKeys: plain = {} } = await chrome.storage.local.get(['vault', 'apiKeys']));
  const { apiKeys: sessionKeys } = await chrome.storage.session.get('apiKeys');
  sessionUnlocked = Boolean(sessionKeys);
  renderFields(await loadSettings());
  vaultPanel.render();
}

const vaultPanel = LangriaVault.mountPanel($('#vaultPanel'), {
  state: () => ({ method: vault?.method || null, unlocked: Boolean(unlocked), sessionUnlocked }),
  async protect(method, passphrase) {
    // Include keys typed into the form but not saved yet.
    const keys = typedKeys();
    const created = await LangriaVault.create(method, keys, passphrase);
    await chrome.storage.local.set({ vault: created.vault });
    await chrome.storage.local.remove('apiKeys');
    await chrome.storage.session.set({ apiKeys: keys });
    unlocked = { keys, key: created.key };
    await refresh();
  },
  async unlock(passphrase) {
    unlocked = await LangriaVault.unlock(vault, passphrase);
    await chrome.storage.session.set({ apiKeys: unlocked.keys });
    await refresh();
  },
  async lock() {
    unlocked = null;
    await chrome.storage.session.remove('apiKeys');
    await refresh();
  },
  async unprotect() {
    await chrome.storage.local.set({ apiKeys: unlocked.keys });
    await chrome.storage.local.remove('vault');
    await chrome.storage.session.remove('apiKeys');
    unlocked = null;
    await refresh();
  },
  async reset() {
    await chrome.storage.local.remove('vault');
    await chrome.storage.session.remove('apiKeys');
    unlocked = null;
    await refresh();
  }
});

$('#commitHash').textContent = globalThis.LANGRIA_COMMIT || '';

const languageSwitch = LangriaI18n.mountSwitch($('#langSwitch'), async (language) => {
  await chrome.storage.local.set({ uiLanguage: language });
  LangriaI18n.apply();
  renderFields(await loadSettings(), { keepTyped: true });
  vaultPanel.render();
});

loadSettings().then(() => { LangriaI18n.apply(); languageSwitch.render(); refresh(); });
