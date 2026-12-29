# Langria

English | [日本語](README.ja.md)

Formerly called MyLingo.

A simple browser translation tool that lets you switch between ChatGPT, Claude and Gemini. Translate into English, Japanese or any language you like. It comes in four forms:

- **Web app**: translates text you type or paste. Try it at <https://langria.net/app/> — no installation needed, just enter your own API key.
- **Chrome extension**: translates the web page you are viewing, or the text you select. Install it from the [Chrome Web Store](https://chromewebstore.google.com/detail/nkoehfnflmidmigojnlfldmmgjnnkmoa) (see [Chrome extension](#chrome-extension-page-translation)).
- **iOS app**: the web app’s translation on iPhone and iPad, plus reading and translating the text in photos you take or choose, and an Apple Watch app (see [iOS app](#ios-app-iphone--ipad)).
- **Android app**: the same as the iOS app on Android phones and tablets, without a watch app (see [Android app](#android-app)).

Project page: <https://langria.net/>

![Langria screenshot](assets/langria-screenshot.png)

## Features

- Detects the source language automatically. Pick the target language from a dropdown (Japanese by default when the UI is in Japanese, English otherwise), or type any other language under "Other"
- Switch between ChatGPT / Claude / Gemini, or use any OpenAI-compatible API (OpenRouter, Ollama, LM Studio and the like) — see [OpenAI-compatible API](#openai-compatible-api)
- Light and dark mode
- Translation modes (Faithful / Natural / Business / Casual & social / Technical)
- A swap button (swaps the two panes and the target language; the source language is guessed from the script, so Latin-script text counts as English; kanji-only text could be Japanese or Chinese, so the swap then only moves the translation into the input and translates it again)
- Remembers the language pair: after translating Japanese into English, text typed in English is translated into Japanese, switching the target automatically (and back again). The input language is guessed from the script, as for the swap button
- Changing the target language or translation mode translates again right away
- The speaker button in the translation pane reads the translation aloud with the browser's voice for the target language (for "Other", the language is guessed from the text). On-device voices are preferred; if the browser only has an online voice for the language (such as Chrome's "Google" voices), the browser sends the text to its maker to read it
- Translates automatically shortly after you stop typing (or press `⌘ / Ctrl + Enter`)
- The UI is in English and Japanese: Japanese when your browser (Chrome) is set to Japanese, English otherwise. Switch with the small "EN / JA" toggle (your choice is remembered)
- API keys and model names are stored only in the browser's `localStorage` (API keys can be encrypted with a passkey or passphrase)
- A static site with no build step. Nothing is stored on a server

## About the server

The app needs no backend server. It is a static site made of HTML, CSS and JavaScript, and the browser calls each AI service's API directly when translating.

### Published version

The web app is published with GitHub Pages under the custom domain `langria.net` at <https://langria.net/app/>, next to the project page and privacy policy in `docs/`. On every push to `master`, `.github/workflows/pages.yml` runs `scripts/build-pages.sh`, which puts `docs/` at the site root and the web app files below under `app/`, and deploys the result (the repository's Pages source must be set to "GitHub Actions"). The published copy shows a notice at the top saying it is a demo you can set up for yourself from this repository, and that API keys stay in the browser and can be encrypted in Settings (close it with × and it stays closed in that browser); the notice stays hidden when you serve the repository yourself.

The site is served from its own domain, `langria.net`, so settings saved in the published version are stored in `localStorage` for `https://langria.net` and are not shared with other sites. (Settings saved before the move to `langria.net`, under `https://shigeya-t.github.io`, are not carried over; enter them again.) To protect API keys on a shared computer, encrypt them with a passkey or passphrase (see [Encrypting API keys](#encrypting-api-keys)), or host the app yourself.

### Required files

The web app does not work with `index.html` alone. Deploy the whole repository, or at least the following files in the same folder layout.

| File | Required | Purpose |
| --- | --- | --- |
| `index.html` | ✓ | Page |
| `styles.css` | ✓ | Styles |
| `app.js` | ✓ | Translation logic |
| `extension/lib/i18n.js` | ✓ | UI text in English and Japanese (shared with the extension) |
| `extension/lib/vault.js` | ✓ | API key encryption (shared with the extension) |
| `extension/lib/languages.js` | ✓ | Target languages (shared with the extension) |
| `extension/icons/icon.svg` | | Tab icon and logo (shared with the extension) |
| `extension/lib/version.js` | | Shows the commit hash (not tracked by git; optional) |

Fonts are loaded from Google Fonts.

### Serving on localhost

You can open `index.html` directly as a file, but encrypting API keys with a passkey (Touch ID, etc.) requires https or `http://localhost`. To use it locally, run one of these in the repository folder and open `http://localhost:8000` in your browser.

```sh
# Python (preinstalled on macOS)
python3 -m http.server 8000 --bind 127.0.0.1

# Node.js
npx serve -l 8000
```

Press `Ctrl + C` in the terminal to stop it.

- Use `http://localhost:8000`, not `http://127.0.0.1:8000`. Passkeys do not work on IP addresses.
- Settings (API keys, etc.) are stored separately for each origin. Settings saved while the page was opened as a file are not carried over, so enter them again. The same applies when you change the port.

### Running in a container

The web app is also published as a container image on the GitHub Container Registry. It holds only the files above (including `version.js` for the commit it was built from) and BusyBox's small web server on an empty base, about 1 MB in all, for `linux/amd64` and `linux/arm64`.

```sh
docker run --rm -p 8080:8080 ghcr.io/shigeya-t/langria
```

Then open `http://localhost:8080`. The server listens on port 8080 inside the container and runs as an unprivileged user. Tags: `latest` (the latest `master`) and `sha-<commit>` (a specific commit). The demo notice of the published version is not shown.

- As with [Serving on localhost](#serving-on-localhost), passkeys need `http://localhost` or https. To use the app from other devices, put it behind a reverse proxy that serves https.
- To build the image yourself: `docker build --build-arg COMMIT=$(git rev-parse --short HEAD) -t langria .` (`COMMIT` is optional).
- `.github/workflows/container.yml` builds and tests the image for pull requests that change the web app or the `Dockerfile`, and pushes it on pushes to `master` (or when run by hand). A newly created package is private; to let anyone pull it, change its visibility to Public in the package settings on GitHub.

## Usage

1. Choose a service (ChatGPT / Claude / Gemini / Compatible).
2. Open Settings (the gear at the top right) and enter the API key for the selected service. Until an API key is saved for any service, the translation pane shows a short guide: where to get a free Gemini API key (a link to Google AI Studio) and a button that opens Settings on Gemini. Encrypted keys that are still locked do not bring the guide back.
3. Change the model name if needed and press "Save".
4. Choose a translation mode at the top left of the "Original" pane ("Faithful" by default).
5. Choose the target language from the dropdown at the top (Japanese by default when the UI is in Japanese, English otherwise). For a language not in the list, choose "Other…" and type its name.
6. Type the text to translate in the left pane. The source language is detected automatically.

| Service | Default model |
| --- | --- |
| ChatGPT | `gpt-6-luna` |
| Claude | `claude-haiku-5-5` |
| Gemini | `gemini-3.5-flash-lite` |
| OpenAI-compatible API | None (enter the model name) |

### OpenAI-compatible API

Choose "Compatible" (the ⇄ button) to translate with any server that offers the OpenAI Chat Completions API, such as OpenRouter, Groq, DeepSeek, or a model running on your computer with Ollama or LM Studio. This works in the web app, the Chrome extension, the iOS app and the Android app.

1. In Settings, enter the **base URL**, usually the address that ends in `/v1` (for example `https://openrouter.ai/api/v1`, or `http://localhost:11434/v1` for Ollama). Requests are sent to `<base URL>/chat/completions`; a URL that already ends in `/chat/completions` works too.
2. Enter the **API key** if the server needs one (it is sent as `Authorization: Bearer …`; leave it blank for a local server), and the **model name** (there is no default).
3. Press "Save". In the extension, Chrome then asks whether Langria may access that server; allow it.

- The base URL must be https, except for this computer (`http://localhost` or `http://127.0.0.1`).
- **Web app**: the browser calls the server directly, so the server must allow requests from the page's origin (CORS). For Ollama, set `OLLAMA_ORIGINS` to the origin (for example `OLLAMA_ORIGINS=https://langria.net` or `http://localhost:8000`) before starting it. LM Studio has an "Enable CORS" option in its server settings.
- **iOS and Android apps**: only `https://` addresses work, so Ollama on a computer at home needs an HTTPS address (`http://` and `localhost` are not accepted). The server needs no CORS settings. The apps wait up to 4 minutes for a reply. It also works in the Apple Watch app and the share sheet.
- **Extension**: once you allow access to the server, it needs no CORS settings. Ollama, however, refuses requests from origins it does not know (HTTP 403), so add the extension's origin to `OLLAMA_ORIGINS` (`chrome-extension://nkoehfnflmidmigojnlfldmmgjnnkmoa` for the store version; a copy loaded from the repository has another ID, and the error message shows the right value). It waits up to 4 minutes for a reply.
- When a request fails in the web app, the translation pane says whether the server answered but refused the page (CORS; the message shows the origin to allow) or could not be reached. A page opened as a file (`file://`) is refused by most servers, so serve the folder and open it from `http://localhost`.
- Chrome may ask for permission when a page on the internet (such as `langria.net/app/`) connects to a server on this computer (local network access).
- Requests ask the model not to think (`"reasoning_effort": "none"`), as translation needs little reasoning and thinking makes models such as Qwen3 on Ollama slow. If the server rejects the setting, the request is sent again without it, and that model is called without it from then on (until the page is reloaded, or the extension's background worker stops). Ollama honors it from v0.12.5; with older versions, thinking models such as `qwen3` think before every translation and are slow, so update Ollama or use a model that does not think. Models that always think (such as Qwen3 Thinking) cannot be stopped this way and take a minute or more for a short passage, so use a model that does not think (an Instruct model, Gemma 3 and the like).
- **OpenRouter's free models** (names ending in `:free`) refuse requests for three reasons, and Langria tells them apart. After the per-minute limit it waits until the reset time OpenRouter gives, then sends again. When the daily limit is used up it stops at once and shows when it resets (midnight UTC); all free models share that limit, so use a paid model (the name without `:free`) or another service until then. When the provider behind the model is out of capacity, which is not your own limit, it says that the model is busy: the extension tries again a few times, and the web app and the mobile apps do so if OpenRouter says how long to wait.
- Thinking that a reasoning model puts ahead of its answer, ending with `</think>`, is removed from the translation.

### UI language

The UI is shown in Japanese when the browser's language is Japanese and in English otherwise. The "EN / JA" toggle (at the bottom right of the web app, and at the top of the extension's popup and settings page) switches it; the choice is saved per browser.

### Showing the commit hash

The bottom of the web app's settings panel and the extension's settings page shows a link to this GitHub repository and the commit hash of the running code. A git hook writes it to `extension/lib/version.js` (not tracked by git), so run the following once after cloning. After that it updates automatically on every commit, checkout and pull.

```sh
git config core.hooksPath .githooks && .githooks/write-version
```

## Chrome extension (page translation)

The `extension/` folder contains a Chrome extension that translates the whole page you are viewing. Like the web app, it lets you switch between ChatGPT / Claude / Gemini / an [OpenAI-compatible API](#openai-compatible-api).

<img src="assets/extension-popup.png" alt="Langria Chrome extension popup" width="340">

### Features

- Toggle "Translate this page" / "Show original" from the toolbar popup
- The UI follows Chrome's language (Japanese or English). The "EN / JA" toggle in the popup and the settings page also changes the context menu and the selection bubble (the extension's description and the shortcut's description follow Chrome's language)
- Switch between ChatGPT / Claude / Gemini / an OpenAI-compatible API and choose a translation mode (the same five as the web app)
- Choose the target language from the same list as the web app (Japanese by default when the UI is in Japanese, English otherwise), or type any other language under "Other"
- Changing the target language or translation mode in the popup after translating restores the original and translates again right away (including text the page copied or re-rendered from the translation)
- Translates what is on screen first and the rest as you scroll (faster, and uses less of your API quota than sending the whole page at once)
- Also translates content that appears later, e.g. after "Show more"
- Rest the pointer on translated text to see the original of that paragraph in a small bubble. Turn it off with "Show the original on hover" in the popup
- Limits requests per minute, and on a 429 (rate limit) error retries automatically after the wait the service asks for. A request that gets no reply in time is also retried. Text the service declines to translate (e.g. blocked by Gemini's safety filters) is left in the original language, and the rest of the page is still translated
- Select text, right-click and choose "Translate … with Langria" to see just that part translated in a bubble
- `Alt + Shift + T` toggles between translation and the original
- Does not translate input fields, code blocks, or elements marked `translate="no"` / `.notranslate`

### Installation

1. Install Langria from the [Chrome Web Store](https://chromewebstore.google.com/detail/nkoehfnflmidmigojnlfldmmgjnnkmoa).
2. Open the settings page from the Langria toolbar icon → gear, enter the API key (and model name if needed; for an OpenAI-compatible API, the base URL and model name) for the services you use, and save. Until an API key is saved, the popup shows the same short guide as the web app, with a link to get a free Gemini API key and a button that opens the settings page.

The extension stores its settings in `chrome.storage.local`, so you need to enter them separately from the web app. The privacy policy is in [docs/privacy/](docs/privacy/index.html) (published at <https://langria.net/privacy/>).

#### Loading from the repository (development)

To try the latest code in this repository instead of the store version, open `chrome://extensions` in Chrome, turn on "Developer mode" at the top right, click "Load unpacked" and select this repository's `extension` folder. Then enter your API keys as in step 2 above.

After updating the repository (pull, switching branches, etc.), press Langria's reload button (↻) in `chrome://extensions`. The popup and settings page load the new files each time they open, but the background service worker that does the translating keeps running the old code until it is reloaded, and the mismatch can cause errors. Reloading also locks encrypted API keys again.

### About Gemini's free tier

Gemini API's free tier limits requests per minute (e.g. 15 per minute for `gemini-3.5-flash-lite`). The extension does not limit requests by default. When the limit is hit, it waits as long as Gemini asks, retries automatically, and from then on spaces its requests evenly to stay under the limit Gemini reports (kept until the browser closes), so only the first time pauses. You can also set "Max requests per minute" on the settings page. While the extension waits or paces its requests, the popup and the selection bubble say so (with the seconds left before it continues), so translation never just looks stuck. If you hit the daily limit, the extension stops retrying and the popup shows when the quota resets (midnight Pacific time); until then, switch to another model or service, or to a paid plan.

The web app and the iOS and Android apps also wait out a per-minute limit when Gemini asks for a wait of up to 60 seconds: the translation pane counts down the seconds, then the text is sent again automatically (up to twice). When the daily limit is hit, the translation pane shows when it resets. The Apple Watch app and the iOS share sheet show the error without waiting (with the reset time for the daily limit).

### How it works

The extension extracts the page's text element by element and sends only the parts on screen (and a little beyond), closest to the viewport first, to the AI in batches, then replaces them with the translations (without changing the HTML structure). API calls are made from the extension's background service worker, so they are not affected by the site's settings. Page access is limited to `activeTab`, which is granted temporarily only to the tab you translate. Text inside Shadow DOM (web components) and inside frames from the same site is translated too; frames from other sites (embedded application forms, videos and the like) are beyond `activeTab`, so the popup lists their sites and asks for access. Once you allow a site (an optional host permission for that site only), its frames are translated along with the page, from then on too. You can withdraw the access under "Site access" in the extension's details in `chrome://extensions`.

## iOS app (iPhone / iPad)

The `ios/` folder contains a SwiftUI app for iPhone and iPad (iOS 17 or later) with the same features as the web app, plus translating text from photos. It is available free on the [App Store](https://apps.apple.com/app/id6828902876).

- Same as the web app: switching between ChatGPT / Claude / Gemini / an [OpenAI-compatible API](#openai-compatible-api) (`https://` only), target language (including “Other”), translation modes, automatic translation a moment after typing, the swap button, copying, reading aloud, the English / Japanese UI (follows the device unless chosen in Settings) and light / dark appearance
- When a translation fails, **Translate again** sends it again (for network errors, timeouts and rate limits); an invalid key or model shows **Open settings** instead
- **First-run guide**: until an API key is saved, the translation pane shows three steps: where to get a free Gemini API key (a link to Google AI Studio) and where to enter it. The settings also link to each service’s API key page
- **Rating**: **Rate Langria** in the settings opens the store page. The iOS app may also ask for the system’s rating prompt after a translation on your 3rd, 10th and 30th day of use (iOS decides whether to show it)
- **Translate from the share sheet**: select text in another app and choose Share → **Langria** to translate it right in the share sheet, without opening the app. When a page is shared with Safari’s share button, it translates the selected text, or, with nothing selected, up to the first 5,000 characters of the page’s main text. A link shared from other apps (Chrome, news and social apps and the pages opened inside them, a link’s Share menu), also as text with just the page’s title beside it, is opened on the device to read its main text the same way (without cookies, keeping nothing); pages that need signing in can’t be read, so open them in Safari and share the selected text. The translation can be copied or read aloud, and the target language can be changed there (the app’s setting stays as it is). It uses the app’s API keys and settings, and asks for Face ID or the like when locked
- **Send text from other apps**: the **Translate with Langria** action puts the text into the original pane and translates it at once. Use it from Shortcuts, the Action button or Siri (“Translate with Langria”). The app opens to translate, so it asks to unlock when locked
- **Translate text in photos**: take a photo with the camera button or pick one with the photo button. The text is read on the device (Apple’s Vision framework), put into the original pane where you can edit it, and translated. Lines are joined back into paragraphs so sentences are translated whole. Only the text is sent to the AI service, never the image
- **Voice input and reading aloud**: the microphone button in the original pane turns speech into text (pick the language you speak in the menu next to it; **Auto** listens in the device’s language, or in the other person’s — the last target — when translating into the device’s language, so the swap button switches it too). Recognition runs on the device when the language supports it; otherwise the audio goes to Apple’s speech recognition, as with keyboard dictation. The speaker button in the translation pane reads the translation aloud with the system voice for the target language, on the device
- API keys are stored in the device’s keychain (not synced). Turn on **Unlock with Face ID** in Settings to require Face ID (or Touch ID / the passcode) each time the app opens; the keys are locked again when the app moves to the background
- A banner ad from Google AdMob is shown at the end of the page, below the translation, and scrolls with it. The app asks for consent where the law requires it (Google’s consent form) and for permission to track (App Tracking Transparency); the text you translate is never used for ads. Debug builds show Google’s test ads
- **Apple Watch**: turn on **Use on Apple Watch** in Settings to use Langria on the watch (watchOS 10 or later). The iPhone sends the API keys and settings to the watch, which keeps a copy of the keys in its own keychain and calls the AI service directly. Speak, scribble or type the text, pick the target language, and have the translation read aloud. The dictation language is the watch’s own: swipe up from the bottom of the input screen to switch it (some languages offer no dictation on the watch; use voice input on iPhone for those). If the watch app is not installed automatically, install it in the iPhone’s Watch app (My Watch → Available Apps); Settings shows this until it is installed. Turning the setting off deletes the keys from the watch; with the lock on, the keys are sent while they are unlocked
- The UI text and the target language list are the same files as the web app and the extension (`extension/lib/i18n.js` and `languages.js`, which also holds each language’s locale for voice input and reading aloud), run in JavaScriptCore

### Building

You need macOS with Xcode and [XcodeGen](https://github.com/yonaskolb/XcodeGen) (`brew install xcodegen`). The Xcode project is not in git; it is generated from `ios/project.yml`. The only external library, the Google Mobile Ads SDK, is fetched by Swift Package Manager.

1. In `ios/`, run `cp Local.xcconfig.example Local.xcconfig` and set `DEVELOPMENT_TEAM` to your Team ID (change `LANGRIA_BUNDLE_ID` there too if needed; the watch app uses it with `.watchkitapp` added). `Local.xcconfig` is not committed
2. In `ios/`, run `xcodegen generate` and open `Langria.xcodeproj`. Regenerate after adding or removing files or switching branches
3. Run the **Langria** scheme on an iPhone, iPad or simulator. The Apple Watch app is built and embedded with it; to try it in the simulator, use an iPhone simulator paired with a watch simulator. Tests: `xcodebuild test -project ios/Langria.xcodeproj -scheme Langria -destination 'platform=iOS Simulator,name=<simulator>'`

The camera button appears only on devices with a camera (not in the simulator).

To publish on the App Store, `scripts/archive-ios.sh --upload` archives a Release build and uploads it to App Store Connect; the full steps and the listing text are in [store/ios/README.md](store/ios/README.md) (Japanese).

## Android app

The `android/` folder contains a Jetpack Compose app for Android phones and tablets (Android 11 or later) with the same features as the iOS app, except the watch app.

- Same as the iOS app: switching between ChatGPT / Claude / Gemini / an [OpenAI-compatible API](#openai-compatible-api) (`https://` only), target language (including “Other”), translation modes, automatic translation a moment after typing, the swap button, copying, translating text in photos (camera or the system photo picker), voice input with the language you speak (**Auto** works as on iOS) and reading aloud, the English / Japanese UI and light / dark appearance. On tablets and wide windows the panes sit side by side. The panes share the screen and long text scrolls inside each one, so what you type and its translation stay in view together, also with the keyboard open
- When a translation fails, **Translate again** sends it again (for network errors, timeouts and rate limits); an invalid key or model shows **Open settings** instead
- **First-run guide**: until an API key is saved, the translation pane shows three steps: where to get a free Gemini API key (a link to Google AI Studio) and where to enter it. The settings also link to each service’s API key page
- **Rating**: **Rate Langria** in the settings opens the store page. The iOS app may also ask for the system’s rating prompt after a translation on your 3rd, 10th and 30th day of use (iOS decides whether to show it)
- **Share to Langria**: text shared from another app, or picked with **Langria** in another app’s text selection menu, is put into the original pane and translated
- Text in photos is read on the device with Google’s ML Kit, whose models come with Google Play services (the Latin, Japanese, Chinese and Korean models each read the photo; the one that reads it best is used). Only the text is sent to the AI service, never the image
- Voice input uses the system’s speech recognition: on the device when the language’s model is installed, otherwise through the speech recognition service (Google’s, on most devices), as with keyboard voice typing. Reading aloud uses the system’s text to speech
- API keys are stored on the device only, encrypted with a key in the Android Keystore (not backed up). Turn on **Unlock with your fingerprint, face or screen lock** in Settings to require it each time the app opens; the keys are locked again when the app moves to the background
- A banner ad from Google AdMob is shown along the bottom of the screen, under the panes (the keyboard covers it while typing). The app asks for consent where the law requires it (Google’s consent form); Android has no tracking prompt. Debug builds show Google’s test ads
- The UI text and the target language list are the same files as the other apps (`extension/lib/i18n.js` and `languages.js`). The build copies them into the app, which reads them once in a WebView

### Building

You need JDK 17 or later and the Android SDK (Android Studio, or `brew install --cask android-commandlinetools`). The only external libraries are the Google Mobile Ads SDK (with UMP), ML Kit text recognition and AndroidX / Jetpack Compose, fetched by Gradle.

1. In `android/`, run `cp local.properties.example local.properties` and set `sdk.dir` (Android Studio does this when you open the folder). For a release build, also set the AdMob IDs of the Android app (`admob.appId`, `admob.bannerUnitId`) and the signing key there; without them the release build uses Google’s test ads and is unsigned. `local.properties` is not committed
2. Open `android/` in Android Studio and run the **app** configuration, or run `./gradlew installDebug` with a device or emulator connected
3. Tests: `./gradlew testDebugUnitTest` (the API calls go to a local stub server, so no API key is needed)

To publish on Google Play, `./gradlew bundleRelease` builds a signed AAB to upload in Play Console; the full steps and the listing text are in [store/android/README.md](store/android/README.md) (Japanese).

## About API keys

This app has no backend; the browser sends requests directly to each AI service's API. API keys are stored in `localStorage` and are never part of the repository.

### Encrypting API keys

Under "API key encryption" in Settings, choose how API keys are stored: "Do not encrypt" (default), "Encrypt with a passkey" or "Encrypt with a passphrase" (in both the web app and the extension). You can switch to another method later (only while unlocked).

- **Passkey (Touch ID, etc.)**: Uses the WebAuthn PRF extension to obtain an encryption key from the authenticator. Requires Chrome 116+ or Safari 18+ and a supporting authenticator. In the web app it only works over https (with a domain name) or at `http://localhost` (not when `index.html` is opened as a file).
  - Password managers such as 1Password sometimes cannot save a passkey for the extension's settings page (`chrome-extension://`) and report that the passkey cannot be saved (the extension's settings page shows a note about this when you choose a passkey). In that case, try one of the following:
    - In the password manager's dialog, choose another option such as a security key, and create the passkey with Touch ID in the browser's own dialog (it is saved in Chrome or iCloud Keychain).
    - In 1Password's settings (right-click the toolbar icon → "Settings" → "Autofill & save"), temporarily turn off "Offer to save and sign in with passkeys" while creating it. The same may be needed when unlocking.
    - Encrypt with a passphrase and keep the passphrase in 1Password.
- **Passphrase**: Derives the encryption key with PBKDF2 (SHA-256, 600,000 iterations). For environments where passkeys are not available.

Keys are encrypted with AES-GCM, and plaintext keys are no longer stored. The web app needs unlocking every time the page is opened, the extension every time the browser starts (on the settings page). The extension keeps unlocked keys in `chrome.storage.session` (in memory) until the browser closes. Trying to translate while locked starts unlocking right away (the authentication prompt for a passkey, an input field for a passphrase) and continues the translation once unlocked. The web app unlocks in the translation pane. The extension unlocks in the popup for a passphrase, and for a passkey in a small unlock window that opens automatically (Chrome closes the popup when it shows the passkey prompt). If you lose the passkey or forget the passphrase, the keys cannot be decrypted, so keep the keys themselves in 1Password or your keychain as well.

Encryption protects against the browser's stored data being read or copied. It does not protect against malicious scripts injected into the page while unlocked (XSS).

> **Note:** Storing API keys in a browser app is meant for personal, local use.
> `localStorage` is isolated per browser, but on a public site, tampered code or XSS could leak every user's keys at once.

## Files

```
.
├── index.html   # Page structure
├── styles.css   # Responsive dark/light UI
├── app.js       # Translation, settings and API calls
├── README.md    # README in English (this file)
├── README.ja.md # README in Japanese
├── AGENTS.md    # Development notes for AI coding agents
├── assets/      # Images for the README
├── .githooks/   # Hooks that write the commit hash to version.js
├── ios/         # iOS app (SwiftUI; project.yml for XcodeGen, Langria/ sources, LangriaWatch/ Apple Watch app, LangriaTests/)
├── android/     # Android app (Jetpack Compose; Gradle project, app/src/main sources, app/src/test unit tests)
├── docs/        # Project page and privacy policy (published with GitHub Pages)
├── Dockerfile   # Container image of the web app (with .dockerignore)
├── .github/     # workflows/pages.yml: deploys docs/ and the web app to GitHub Pages; workflows/container.yml: publishes the container image
├── store/       # Listing text, images and publishing steps: chrome/: Chrome Web Store; ios/: App Store; android/: Google Play
├── scripts/     # package-extension.sh: store zip; build-pages.sh: GitHub Pages site; archive-ios.sh: App Store build
└── extension/   # Chrome extension (page translation)
    ├── manifest.json
    ├── background.js    # API calls, context menu, shortcut
    ├── content.js       # Extracts and replaces page text, selection bubble
    ├── popup.html/js    # Toolbar popup
    ├── options.html/js  # Settings page for API keys and models
    ├── unlock.html/js   # Small window for unlocking with a passkey
    ├── ui.css
    ├── lib/
    │   ├── providers.js   # Service settings, loading settings
    │   ├── translator.js  # Translation requests, rate limiting, retries
    │   ├── i18n.js        # UI text in English and Japanese (shared with the web app)
    │   ├── vault.js       # API key encryption (shared with the web app)
    │   ├── languages.js   # Target languages (shared with the web app)
    │   └── version.js     # Commit hash (not tracked by git; generated)
    ├── _locales/        # Manifest descriptions (English and Japanese)
    └── icons/           # icon.svg (also the web app's tab icon and logo) and PNGs
```
