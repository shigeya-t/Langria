# Chrome ウェブストア 掲載情報（貼り付け用）

Developer Dashboard の各欄にそのまま貼り付けられるテキストです。手順は [README.md](README.md) を参照してください。

## ストアの掲載情報（Store listing）

### 英語（English, 既定の言語）

**Name / Summary**: `_locales/<言語>/messages.json` の `extName`（manifest の `name`）と `description` がそのまま使われます（ダッシュボードでは編集できません）。

**Description**

```text
Langria translates the web page you are viewing — or just the text you select — into the language you want, using the AI service you choose: ChatGPT (OpenAI), Claude (Anthropic) or Gemini (Google). Pages keep their layout, and you can switch back to the original in one click.

Langria uses your own API key, and your text goes straight from your browser to that service. A free Gemini API key from Google AI Studio is enough to get started.

HOW IT WORKS
• Click the toolbar icon and press "Translate this page". Only the text is replaced; the layout stays the same.
• What is on screen is translated first, and the rest as you scroll, so long pages start quickly and use less of your API quota.
• Content that appears later (for example after "Show more") is translated too.
• Rest the pointer on translated text to see the original of that paragraph. You can turn this off in the popup.
• Parts embedded from another site, such as a job application form, are translated too once you allow Langria to access that site from the popup.
• Press "Show original" or Alt+Shift+T to switch back at any time.
• Select text, right-click and choose "Translate … with Langria" to see just that part in a small bubble.

FEATURES
• Switch between ChatGPT, Claude and Gemini, and set the model for each.
• Or use any OpenAI-compatible API, such as OpenRouter or a model running on your own computer with Ollama or LM Studio.
• Translate into English, Japanese, Chinese, Korean, Spanish, French, German and many more — or type any language under "Other".
• Five translation modes: Faithful, Natural, Business, Casual & social, Technical.
• Works well on free API plans: when a service says "too many requests", Langria waits, tries again and spaces out later requests for you. You can also set a per-minute limit yourself.
• Input fields, code blocks and elements marked translate="no" are left untouched.
• The interface is available in English and Japanese.

PRIVACY
• No Langria server: the developer never sees your text or your keys.
• API keys and settings are stored only in this browser. You can encrypt your API keys with a passkey (Touch ID, etc.) or a passphrase.
• Langria can read a tab only after you ask it to translate that tab.
• No analytics, no tracking, no ads.

REQUIREMENTS
An API key for at least one of OpenAI, Anthropic or Google Gemini (Google AI Studio), or a server with an OpenAI-compatible API. API usage is billed by each service according to its pricing; Gemini offers a free tier.

Langria is an independent project and is not affiliated with or endorsed by OpenAI, Anthropic or Google.

Source code: https://github.com/shigeya-t/Langria
```

### 日本語（Japanese）

**Description**

```text
Langria は、表示中のWebページや選択した文章を、選んだAIサービス — ChatGPT（OpenAI）・Claude（Anthropic）・Gemini（Google）— で好きな言語に翻訳する拡張機能です。ページのレイアウトはそのままで、ワンクリックで原文に戻せます。

ご自身のAPIキーを使い、文章はブラウザから各サービスへ直接送られます。Google AI Studio で取得できる無料の Gemini APIキーがあれば、すぐに試せます。

使い方
・ツールバーのアイコンを開いて「このページを翻訳」を押すだけ。レイアウトはそのままに、文章だけを差し替えます。
・画面に見えている部分から先に翻訳し、残りはスクロールに合わせて翻訳します。長いページでもすぐに読み始められ、APIの使用量も抑えられます。
・「もっと見る」などで後から表示された部分も翻訳します。
・翻訳した文章にマウスを乗せると、その段落の原文を表示します。ポップアップでオフにできます。
・応募フォームなど、別のサイトから埋め込まれた部分も、ポップアップでそのサイトへのアクセスを許可すれば翻訳します。
・「原文に戻す」または Alt+Shift+T で、いつでも原文に戻せます。
・文章を選んで右クリックし「Langria で「…」を翻訳」を選ぶと、その部分の訳文を吹き出しで表示します。

主な機能
・ChatGPT / Claude / Gemini を切り替えられます。モデルもサービスごとに設定できます。
・OpenAI互換API（OpenRouter や、手元のパソコンの Ollama・LM Studio など）も使えます。
・英語・日本語・中国語・韓国語・スペイン語・フランス語・ドイツ語など多数の言語に翻訳できます。一覧にない言語も「その他」で指定できます。
・翻訳モードは5種類（原文に忠実 / ネイティブらしい自然な訳 / ビジネス文書向け / 会話・SNS向け / 技術文書向け）。
・無料プランでも使いやすいよう、サービスから「リクエストが多すぎる」と返されたときは少し待って自動で再試行し、以降のリクエストの間隔も調整します。1分あたりの上限を自分で設定することもできます。
・入力欄、コードブロック、translate="no" が指定された要素は翻訳しません。
・画面の表示は日本語と英語に対応しています。

プライバシー
・Langria 独自のサーバーはありません。開発者が翻訳する文章やAPIキーを見ることはありません。
・APIキーと設定は、このブラウザの中にだけ保存されます。APIキーはパスキー（Touch ID など）またはパスフレーズで暗号化できます。
・翻訳を指示したタブ以外のページは読み取りません。
・アクセス解析・トラッキング・広告はありません。

必要なもの
OpenAI・Anthropic・Google Gemini（Google AI Studio）のいずれかのAPIキー、または OpenAI互換API のサーバー。APIの利用料金は各サービスの料金体系に従って請求されます（Gemini には無料枠があります）。

Langria は個人による独立したプロジェクトであり、OpenAI・Anthropic・Google とは提携しておらず、これらの企業による承認を受けたものではありません。

ソースコード: https://github.com/shigeya-t/Langria
```

### カテゴリ・言語など

| 項目 | 値 |
| --- | --- |
| Category | Productivity → Tools（仕事効率化 → ツール） |
| Language | English（既定）、日本語を追加 |
| Official URL | `https://langria.net/`（Search Console で所有権を確認してから選ぶ。手順は [README.md](README.md)） |
| Homepage URL | `https://langria.net/`（日本語の掲載では `https://langria.net/ja.html`） |
| Support URL | `https://github.com/shigeya-t/Langria/issues` |
| Mature content | なし |

### 画像（`store/chrome/images/`）

| 欄 | 英語 | 日本語 |
| --- | --- | --- |
| Store icon（128×128） | `store-icon-128.png` | （共通） |
| Screenshots（1280×800、最大5枚） | `en-1-page.png` → `en-2-selection.png` → `en-3-layout.png` → `en-4-settings.png` → `en-5-start.png` | `ja-1-page.png` → `ja-2-selection.png` → `ja-3-layout.png` → `ja-4-settings.png` → `ja-5-start.png` |
| Small promo tile（440×280） | `en-promo-small-440x280.png` | `ja-promo-small-440x280.png` |
| Marquee promo tile（1400×560、任意） | `en-promo-marquee-1400x560.png` | `ja-promo-marquee-1400x560.png` |

## プライバシーへの取り組み（Privacy practices）

### Single purpose（単一用途）

```text
Translates the web page the user is viewing, or text the user selects, into the user's chosen language using the AI service (OpenAI, Anthropic, Google Gemini, or an OpenAI-compatible server the user sets up) and API key the user provides.
```

### Permission justification（権限の理由）

**activeTab**

```text
Lets Langria read and replace the text of the current tab only after the user asks to translate it (toolbar popup, context menu or keyboard shortcut). No host access to websites is granted at install; access to frames embedded from other sites, and to an OpenAI-compatible server the user sets up, is optional and asked for per site (see the host permission).
```

**scripting**

```text
Injects Langria's own bundled content script (content.js and lib/i18n.js) into the tab the user chose to translate, and into frames embedded from other sites the user has allowed (see the host permission), to extract their text, replace it with the translation, and restore the original. No remote code is injected.
```

**storage**

```text
Stores the user's settings (selected AI service, model names, base URL of an OpenAI-compatible API, target language, translation mode, UI language) and the API keys the user enters, locally in chrome.storage.local. When encryption is enabled, only the encrypted keys are stored; unlocked keys are kept in chrome.storage.session until the browser closes. A per-minute request limit reported by a service (e.g. the Gemini free tier) is also kept there, to space out requests. While the popup asks for access to a site, the tab's ID is kept there briefly, so that the site's frames can be translated once access is granted.
```

**contextMenus**

```text
Adds "Translate this page with Langria" and "Translate “<selected text>” with Langria" to the right-click menu.
```

**Host permission**

ダッシュボードの欄は1つで、`host_permissions`（AIサービスのAPI）と `optional_host_permissions`（https://\*/\* / http://\*/\*）の両方をここで説明する。

```text
api.openai.com, api.anthropic.com and generativelanguage.googleapis.com: sends the text to be translated, with the user's own API key, directly to the AI service the user selected. Langria has no server of its own; the only other host it contacts is an OpenAI-compatible server, if the user sets one up (below).

Optional https://*/* and http://*/*: nothing is granted at install. They are used for two things, each asked for one site at a time.

1. Frames from other sites. Some pages embed part of their content (for example a job application form) in a frame from another site, which activeTab does not reach. When the page being translated has such a frame, the popup names that site, and access is granted for that one site only after the user clicks "Allow access to translate it" and approves Chrome's prompt. Langria then injects its bundled content script into that site's frames to translate their text the same way as the page.

2. An OpenAI-compatible API. The user can enter the base URL of a server of their choice in the settings (for example OpenRouter, or Ollama on their own computer; https only, except localhost). Its address is not known in advance, so when the user presses Save, Chrome asks for access to that one server. Langria then sends the text to be translated to it, with the API key the user entered for it, if any.

The user can withdraw each site's access in chrome://extensions.
```

### Remote code（リモートコード）

「**No, I am not using remote code**」を選びます。

### Data usage（データの使用）

収集するデータとしてチェックする項目:

- [x] **Authentication information**（APIキーを保存し、選択したサービスへの認証に使うため）
- [x] **Website content**（翻訳するページや選択テキストを、選択したサービスへ送るため）
- そのほか（個人を特定できる情報、健康、金融、個人的な通信、位置情報、ウェブ履歴、ユーザーのアクティビティ）はチェックしない

次の3つすべてにチェックを入れます:

- [x] I do not sell or transfer user data to third parties, outside of the approved use cases
- [x] I do not use or transfer user data for purposes that are unrelated to my item's single purpose
- [x] I do not use or transfer user data to determine creditworthiness or for lending purposes

### Privacy policy URL

```text
https://langria.net/privacy/
```

## 配布（Distribution）

| 項目 | 値 |
| --- | --- |
| Payments | Free of charge |
| Visibility | **Public**（公開: ストアの検索に表示され、誰でもインストールできる） |
| Regions | All regions |

## 審査担当者へのメモ（Test instructions、任意）

```text
Langria needs the user's own API key for OpenAI, Anthropic or Google Gemini. To test:
1. Open the extension's options page (toolbar icon → gear) and enter an API key for one service, then Save.
2. On any article page, click the toolbar icon, choose that service and press "Translate this page".
3. Select some text, right-click and choose "Translate … with Langria" to see the selection bubble.
A free Gemini API key from Google AI Studio (https://aistudio.google.com/apikey) is enough for testing.
```
