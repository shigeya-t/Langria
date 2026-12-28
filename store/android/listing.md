# Google Play 掲載情報（貼り付け用）

Play Console の各欄に貼り付けるテキストと、質問への回答です。手順は [README.md](README.md) を参照してください。文字数の上限はかっこ内に書いています。

## アプリの基本情報

| 項目 | 値 |
| --- | --- |
| パッケージ名（applicationId） | `net.langria.app`（アプリを作成するときに入力する。あとから変えられず、削除しても再利用できない） |
| アプリ名（30） | 英語: `Langria – AI Translator` / 日本語: `Langria – AI翻訳` |
| デフォルトの言語 | English (United States) – en-US |
| アプリかゲームか | アプリ |
| 無料か有料か | 無料（あとから有料にはできない） |
| 連絡先のメールアドレス | `support@langria.net`（アプリを作成するときに入力する。ストアに公開される。あとで **ストアの設定** で変えられる） |
| デベロッパー名 | `Langria`（Play Console の **デベロッパー アカウント → 自己紹介**。本名でなくてよい。審査のあとで反映） |

## メインのストアの掲載情報

### 簡単な説明（80）

他社の商標（ChatGPT・Claude・Gemini）は、アプリ名と簡単な説明には入れません（詳しい説明で対応サービスとして触れるだけにする）。

```text
Translate text, photos and voice with the AI you choose, using your own API key.
```

```text
入力・写真・音声を、選んだAIとご自身のAPIキーで翻訳。サーバーもアカウントも不要。
```

### 詳しい説明（4000）

```text
Langria translates what you type, say or photograph into the language you want, using the AI service you choose: ChatGPT (OpenAI), Claude (Anthropic) or Gemini (Google).

Langria uses your own API key, and your text goes straight from your phone to that service. A free Gemini API key from Google AI Studio is enough to get started.

TRANSLATE ANYTHING
• Type or paste text — it is translated as soon as you pause.
• Photograph a sign, menu or document, or pick a photo: the text is read on your device and translated. Only the text is sent, never the image.
• Speak to type, and have the translation read aloud in the target language.
• Share text from any app to Langria, or select text and choose "Langria" in the menu.
• Swap the languages with one tap for a back-and-forth conversation.
• Remembers your language pair: type in either language and the other becomes the target.

FEATURES
• Switch between ChatGPT, Claude and Gemini, and set the model for each.
• Or use any service with an OpenAI-compatible API: enter its base URL (https) and a model name.
• Translate into English, Japanese, Chinese, Korean, Spanish, French, German and many more — or type any language under "Other".
• Five translation modes: Faithful, Natural, Business, Casual & social, Technical.
• On tablets and wide screens, the original and the translation sit side by side.
• Light and dark appearance; the interface is available in English and Japanese.

PRIVACY
• No Langria server and no account: the developer never sees your text or your keys.
• API keys are encrypted with a key kept in the Android Keystore, only on this device, and never backed up. Turn on the lock to require your fingerprint, face or screen lock.
• Photos are read on your device. Speech is recognized by the system speech service, on the device when the language is available there.
• The app shows a banner ad from Google AdMob at the end of the page. The text you translate is never used for ads.

REQUIREMENTS
An API key for at least one of OpenAI, Anthropic or Google Gemini (Google AI Studio), or an OpenAI-compatible API. API usage is billed by each service according to its pricing; Gemini offers a free tier.

Langria is an independent project and is not affiliated with or endorsed by OpenAI, Anthropic or Google.

Source code: https://github.com/shigeya-t/Langria
```

```text
Langria は、入力した文章・話した言葉・写真の文字を、選んだAIサービス — ChatGPT（OpenAI）・Claude（Anthropic）・Gemini（Google）— で好きな言語に翻訳するアプリです。

ご自身のAPIキーを使い、文章はスマホから各サービスへ直接送られます。Google AI Studio で取得できる無料の Gemini APIキーがあれば、すぐに試せます。

なんでも翻訳
・文章を入力・貼り付けると、手を止めたところで翻訳します。
・看板・メニュー・書類を撮影するか写真を選ぶと、文字を端末の中で読み取って翻訳します。送るのは文字だけで、画像は送りません。
・話して入力し、訳文を翻訳先の言語で読み上げられます。
・ほかのアプリから文章を Langria に共有したり、文字を選んだときのメニューの「Langria」で送ったりできます。
・入れ替えボタンで言語をすぐに切り替えられるので、会話にも使えます。
・言語の組み合わせを覚え、どちらの言語で入力しても、もう一方に翻訳します。

主な機能
・ChatGPT / Claude / Gemini を切り替えられます。モデルもサービスごとに設定できます。
・OpenAI互換API のサービスも、ベース URL（https）とモデル名を入力して使えます。
・英語・日本語・中国語・韓国語・スペイン語・フランス語・ドイツ語など多数の言語に翻訳できます。一覧にない言語も「その他」で指定できます。
・翻訳モードは5種類（原文に忠実 / ネイティブらしい自然な訳 / ビジネス文書向け / 会話・SNS向け / 技術文書向け）。
・タブレットや横に広い画面では、原文と訳文を横に並べて表示します。
・ライト / ダーク表示。画面の表示は日本語と英語に対応しています。

プライバシー
・Langria 独自のサーバーもアカウント登録もありません。開発者が翻訳する文章やAPIキーを見ることはありません。
・APIキーは Android Keystore の鍵で暗号化して、この端末にだけ保存します（バックアップされません）。ロックをオンにすると、指紋・顔認証または画面ロックが必要になります。
・写真の文字は端末の中で読み取ります。音声はシステムの音声認識で文字にします（その言語のモデルが端末にあれば端末の中で処理します）。
・ページの最後に Google AdMob のバナー広告を表示します。翻訳する文章を広告に使うことはありません。

必要なもの
OpenAI・Anthropic・Google Gemini（Google AI Studio）のいずれかのAPIキー、または OpenAI互換API。APIの利用料金は各サービスの料金体系に従って請求されます（Gemini には無料枠があります）。

Langria は個人による独立したプロジェクトであり、OpenAI・Anthropic・Google とは提携しておらず、これらの企業による承認を受けたものではありません。

ソースコード: https://github.com/shigeya-t/Langria
```

### グラフィック

| 欄 | 規定 | 作り方 |
| --- | --- | --- |
| アプリのアイコン | 512 × 512、32ビット PNG、1MB 以下 | `images/icon-512.png`。`extension/icons/icon.svg` を 512 × 512 で書き出したもの（角丸は Play が付けるので、SVG の角丸の `clipPath` を外して四角いまま・透明なしにする） |
| フィーチャー グラフィック | 1024 × 500、JPEG または 24ビット PNG（透明なし） | `images/en-feature-graphic-1024x500.png` / `images/ja-feature-graphic-1024x500.png`。アイコンと名前、短いキャッチコピー（英語・日本語）。端に大事な文字を置かない。他社の商標（ChatGPT など）は入れない |
| スマートフォンのスクリーンショット | 2〜8枚、縦横とも 320〜3840px、長辺は短辺の2倍まで | `capture.sh` で撮り、`node store/caption.mjs android` で見出しを付けた `images/captioned/` の画像を入れる（1080 × 1920。[README.md](README.md) の「スクリーンショット」） |
| 7インチ・10インチのタブレット | 任意（最大8枚ずつ） | 撮ると大きい画面の端末で見つかりやすくなる。横並びの画面を見せる |
| プレビュー動画 | 任意。YouTube の URL（広告なし・年齢制限なし・埋め込み可） | `capture.sh --video` で録画し（`images/{en,ja}-demo.mp4`）、YouTube にアップロードする |

英語と日本語でスクリーンショットを分けます（**翻訳を管理 → 翻訳を追加** で日本語の掲載情報を作り、日本語の画像を入れる）。

## ストアの設定

| 項目 | 値 |
| --- | --- |
| アプリのカテゴリ | ツール（Tools） |
| タグ（最大5） | 翻訳（Translation）、辞書・翻訳、ユーティリティなど、候補から選ぶ |
| メールアドレス | 公開してよいアドレス（例: `support@langria.net`。本名の入った個人のアドレスにしない） |
| ウェブサイト | `https://langria.net/`（AdMob はこのドメインで `app-ads.txt` を探す） |
| 電話番号 | 空欄（個人アカウントでは任意） |
| 外部マーケティング | オン（Google の広告などに出てよい） |

## アプリのコンテンツ（ポリシーの申告）

### プライバシー ポリシー

```text
https://langria.net/privacy/
```

### 広告

**はい、広告を含む**（Google AdMob のバナー）。

### 広告 ID

- 広告 ID を使用しますか: **はい**
- 用途: **広告、マーケティング** / **分析** / **不正行為防止、セキュリティ、コンプライアンス**

Google Mobile Ads SDK が `com.google.android.gms.permission.AD_ID` を manifest に足します（`android/app/src/main/AndroidManifest.xml` には書いていない）。「使用する」と申告すると、Android 13 以降を対象にしたリリース（`targetSdk = 37`）でこの権限がないものはアップロード時にブロックされます。SDK を更新したり manifest で権限を外したりしたときは、ビルド後の manifest（下の「権限」）に `AD_ID` が残っているか確かめてください。

### ログイン情報（Sign-in details。以前の「アプリのアクセス権」）

機能が制限されている（審査に必要な情報がある）と答え、**新しい手順の追加** で次を入れます（審査用の Gemini APIキーを作って `<API_KEY>` に入れる。審査が終わったら Google AI Studio で削除する）。手順は5つまで登録できます。

- 名前: `API key for review`
- ユーザー名: 空欄 / パスワード: `<API_KEY>`
- 「このログイン情報ですべての機能を利用できる」のチェック: オン（APIキーがあれば全機能を試せる）
- その他の情報（500文字以内。下の文は約440文字）:

```text
No account. Langria translates with the user's own AI API key.
1. Tap the gear (Settings), choose Gemini, paste the key from the password field into "API key" and go back.
2. Type text in the top box; the translation appears below.
3. Camera/photo: text is read on the device (ML Kit) and translated. Mic: speech to text.
4. In another app, select text and choose "Langria", or share text to it.
The key is only for this review (free tier).
```

### コンテンツのレーティング（IARC のアンケート）

最初に IARC からの連絡用のメールアドレス（公開されない）を入れ、カテゴリを選んで利用規約に同意します。

- カテゴリ: **その他のアプリの種類**（All other app types。ほかは「ゲーム」と「ソーシャルまたはコミュニケーション」）
- ユーザー コンテンツの共有: **いいえ**（翻訳結果をほかの利用者に見せる機能はない）
- オンライン コンテンツ: 画面の質問文に合わせて答える（表示するのは、利用者が入力した文章を利用者が選んだAIサービスで訳した結果だけで、開発者が配信するコンテンツはない）
- 暴力・性的表現・言葉づかい・規制薬物・年齢制限のある商品の宣伝: すべて **いいえ**
- その他: デジタル商品の購入・ランダムなアイテム・現金や賞品: **いいえ** / ウェブブラウザまたは検索エンジン: **いいえ** / ニュースまたは教育: **いいえ**
- 結果は IARC 3+ / 全年齢（日本は IARC 3+）の見込み

### ターゲット ユーザー

- 対象年齢: **18歳以上** だけを選ぶ（13歳未満を含めるとファミリー ポリシーの対象になり、広告の制限や審査が増える）
- 子どもの興味を引く可能性: 聞かれたら **いいえ**

### データ セーフティ

Google の案内: [Google Mobile Ads SDK](https://developers.google.com/admob/android/privacy/play-data-disclosure)、[ML Kit](https://developers.google.com/ml-kit/android-data-disclosure)

**全般**

| 質問 | 回答 |
| --- | --- |
| 必要なユーザーデータを収集または共有しますか | はい |
| 収集するデータはすべて転送時に暗号化されますか | はい（HTTPS / TLS。OpenAI互換API も https のアドレスだけを受け付ける） |
| データの削除をリクエストする方法を提供していますか | いいえ（アカウントがなく、開発者はデータを受け取らない。キーと設定はアプリの設定画面で消すか、アプリを削除すれば消える） |
| アカウントの作成方法 | アプリでアカウントを作成できない（アカウント削除の URL も不要） |

**データの種類**（「収集」は端末の外へ送ること、「共有」は第三者へ渡すこと）

| データの種類 | 収集 | 共有 | 用途 | 一時的に処理されるか | 必須か |
| --- | --- | --- | --- | --- | --- |
| 位置情報 → おおよその位置情報（IP アドレス。AdMob） | はい | はい | 広告、マーケティング / 分析 / 不正行為防止、セキュリティ、コンプライアンス | いいえ | 必須 |
| アプリのアクティビティ → アプリ インタラクション（AdMob） | はい | はい | 同上 | いいえ | 必須 |
| アプリのアクティビティ → その他のユーザー作成コンテンツ（翻訳する文章） | はい | いいえ | アプリの機能 | いいえ | 必須 |
| アプリの情報、パフォーマンス → 診断（AdMob・ML Kit） | はい | はい | 分析 / 広告、マーケティング / 不正行為防止、セキュリティ、コンプライアンス | いいえ | 必須 |
| デバイスまたはその他の ID → デバイスまたはその他の ID（広告 ID・アプリセット ID・ML Kit のインストールごとの ID） | はい | はい | 広告、マーケティング / 分析 / 不正行為防止、セキュリティ、コンプライアンス | いいえ | 必須 |

申告しない・こう答える理由:

- **翻訳する文章は「収集」だが「共有」ではない**: Play の定義では、端末の外に送るものはすべて「収集」です。一方、利用者が自分で選んだサービスへ、利用者の操作で送るもの（利用者が送られると分かっているもの）は「共有」から除かれます。送り先のAIサービスが保存することがあるので、「一時的に処理されますか」は **いいえ** にします。写真から読んだ文字・音声入力の文字もここに含まれます。
- **OpenAI互換API**: 送り先は利用者が自分で入力したサーバーなので、上と同じく「共有」ではありません。
- **写真**: 端末の中（ML Kit）で読み、送りません。
- **音声**: アプリは録音せず、システムの音声認識サービスに渡して文字だけを受け取ります（送るかどうかはそのサービスの処理）。
- **APIキー・設定**: 端末の中にだけ保存し、APIキーは選んだサービスへの認証にだけ使います。
- **ML Kit**: データを第三者に渡さない（Google の案内）ので、ML Kit の分だけなら「共有」ではありません。フォームはデータの種類ごとに1つしか答えられず、同じ種類を AdMob が共有するので「共有: はい」になります。

SDK を更新したら、上の Google の案内を見直して、変わっていないか確かめてください。

### そのほかの申告

| 項目 | 回答 |
| --- | --- |
| 政府機関のアプリ | いいえ |
| 金融機能 | 金融機能はない |
| 健康アプリ | 健康に関する機能はない |
| ニュースアプリ | いいえ |
| 新型コロナウイルス感染症の接触確認・ステータス | いいえ |
| 写真と動画へのアクセス権 | 該当なし（写真はシステムの写真ピッカーで受け取り、`READ_MEDIA_IMAGES` などを持たない） |
| フォアグラウンド サービス | 該当なし（WorkManager が `FOREGROUND_SERVICE` を足すが、種類を宣言したサービスはない） |

### 権限（ビルドに含まれるもの）

| 権限 | どこから | 理由 |
| --- | --- | --- |
| `INTERNET` | アプリ | 選んだAIサービスへの翻訳のリクエスト、広告 |
| `RECORD_AUDIO` | アプリ | 音声入力。マイクのボタンを初めて押したときに許可を求める |
| `USE_BIOMETRIC` | アプリ | APIキーのロックを指紋・顔認証で解除する |
| `AD_ID`、`ACCESS_ADSERVICES_*` | Google Mobile Ads SDK | 広告 ID・Privacy Sandbox |
| `ACCESS_NETWORK_STATE`、`WAKE_LOCK`、`FOREGROUND_SERVICE` | Google Mobile Ads SDK / WorkManager | SDK の内部処理 |

カメラ・ストレージの権限は持ちません（撮影はシステムのカメラアプリ、写真はシステムの写真ピッカー）。確認するには、ビルドしてから `app/build/intermediates/merged_manifest/release/processReleaseMainManifest/AndroidManifest.xml` を見ます。

## 配布

| 項目 | 値 |
| --- | --- |
| 国 / 地域 | 製品版は Play の一覧178件のうち、下の37件を除く141件（「その他の地域」を含む） |
| 端末 | スマートフォン・タブレット（Android 11 以降。`minSdk = 30`）。Wear OS・TV・Chromebook はそのまま（自動で判定される） |

製品版で外している国・地域（2026年11月に設定。理由は [README.md](README.md) の「配信する国」）:

- **EEA（30）**: トレーダー申告（Digital Services Act）で住所・電話番号を EU のストアに出さないため。EU 27か国（オーストリア、ベルギー、ブルガリア、クロアチア、キプロス、チェコ、デンマーク、エストニア、フィンランド、フランス、ドイツ、ギリシャ、ハンガリー、アイルランド、イタリア、ラトビア、リトアニア、ルクセンブルク、マルタ、オランダ、ポーランド、ポルトガル、ルーマニア、スロバキア、スロベニア、スペイン、スウェーデン）とアイスランド・リヒテンシュタイン・ノルウェー。イギリス・スイスは EEA ではないので残す
- **API が使えない（7）**: 中国、香港、マカオ、ロシア、ベラルーシ、イラン、キューバ。ChatGPT / Claude / Gemini のどれも対応していない
- クローズド テストのトラックの国は別の設定で、変えていない

## リリースノート（各版の「このリリースの新機能」、500）

### versionCode 9（1.4）

```text
<en-US>
- Translate with any service that has an OpenAI-compatible API: choose "Compatible" in the settings, then enter its base URL (https) and model
- Fixed Claude sometimes leaving some paragraphs of a long text untranslated
- A language typed under "Other" is now settled on one language name reliably with more AI models
- If a Gemini model isn't available on the free tier, Langria now explains why and what to do
</en-US>
<ja-JP>
- OpenAI互換API に対応したサービスで翻訳できるようにしました。設定で「互換API」を選び、ベース URL（https）とモデル名を入力します
- Claude で長い文章を翻訳すると、一部の段落が原文のまま残ることがある問題を直しました
- 「その他」で入力した翻訳先の言語名を1つに決める処理が、より多くの AI モデルで確実に働くようにしました
- 選んだ Gemini のモデルが無料枠で使えないとき、その理由と対処を案内するようにしました
</ja-JP>
```

### versionCode 7（1.3）

```text
<en-US>
- Langria remembers your language pair: type in the target language and it switches the target to your other language
- If the AI's usage limit is hit, Langria says so: it waits out a per-minute limit and continues, or shows when a daily limit resets
- A language typed under "Other" is settled on one language name first, for consistent translations
- Fixed the layout around the system bars on some devices
</en-US>
<ja-JP>
- 言語の組み合わせを覚えるようにしました。翻訳先の言語で入力すると、翻訳先をもう一方の言語に切り替えます
- AI の利用上限に達したとき、状況を表示するようにしました。1分あたりの上限なら待ってから自動で続け、1日の上限ならリセットの時刻を出します
- 「その他」で入力した翻訳先の言語名を、1つの言語名に決めてから翻訳するようにしました。訳がぶれにくくなります
- 一部の端末で、ステータスバーやナビゲーションバーまわりの表示を直しました
</ja-JP>
```

### versionCode 5（1.2）

```text
<en-US>
- New to Langria? Until you add an API key, the translation pane now shows three steps to get started, with a link to get a free Gemini API key
- The settings now link to each AI service's API key page
- You can rate Langria from the settings
</en-US>
<ja-JP>
- はじめての方へ: APIキーを入れるまで、翻訳欄に3ステップの案内を出すようにしました。無料の Gemini APIキーを取得するページへのリンクもあります
- 設定に、各 AI サービスの APIキー取得ページへのリンクを加えました
- 設定から Langria を評価できるようにしました
</ja-JP>
```

### versionCode 4（1.1.1）

```text
<en-US>
- When the AI sends the text back untranslated, Langria now asks it once more
</en-US>
<ja-JP>
- AI が原文を翻訳せずにそのまま返したとき、もう一度頼み直すようにしました
</ja-JP>
```

### versionCode 3（1.1）

```text
<en-US>
- The original and translation panes now share the screen, and long text scrolls inside each one, so you can see what you type and its translation together, even with the keyboard open
- When a translation fails, tap "Translate again" to send it again. If the API key or model is wrong, "Open settings" appears instead
- The banner ad now sits along the bottom of the screen
</en-US>
<ja-JP>
- 原文と翻訳の欄が画面を分け合い、長い文章は欄の中でスクロールするようにしました。キーボードを開いていても、入力中の文と訳文を同時に見られます
- 翻訳に失敗したとき、「もう一度翻訳」でその場で送り直せるようにしました。APIキーやモデルが正しくないときは「設定を開く」が出ます
- バナー広告を画面の下端に置くようにしました
</ja-JP>
```

### versionCode 2（1.0）

```text
<en-US>
- With the API key lock on, the keys now lock again a few minutes after you leave the app with the camera or photo picker open
- Voice input and read-aloud now stop when you open the camera or photo picker
- Photos taken for text recognition are no longer kept on the device
- Fixed a case where reading two photos in a row could show the wrong status
- Other stability fixes
</en-US>
<ja-JP>
- APIキーのロックがオンのとき、カメラや写真の選択を開いたまま離れても、数分でロックが掛かるようにしました
- カメラや写真の選択を開くと、音声入力と読み上げを止めるようにしました
- 文字の読み取りのために撮った写真を、端末に残さないようにしました
- 写真を続けて読み取ると、状態の表示が正しくないことがある問題を直しました
- そのほか安定性を改善しました
</ja-JP>
```

### versionCode 1（1.0）

```text
<en-US>
First release.
</en-US>
<ja-JP>
最初のリリースです。
</ja-JP>
```
