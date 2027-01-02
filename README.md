# Chill Labo Akasaka — OPEN HOUSE

赤坂4-3-27の1階にある日本酒バーの日英公式サイトです。飲み比べ、料理付きコース、営業時間、予約方法とアクセスを案内します。

本番：日本語 https://chilllabo.tokyo/ ／ English https://chilllabo.tokyo/en/
エバーグリーン：Story https://chilllabo.tokyo/story/ ／ Sake Guide https://chilllabo.tokyo/guide/sake-karakuchi/

**2026-09-11 08:57 JST、本番HTTPS公開を確認しました。** 正しいドメインの証明書、日英ページの200応答、HTTPS強制、HTTP／wwwから正規URLへの転送を、通常DNSと証明書検証ありで確認済みです。従来のGitHub PagesプロジェクトURLも本番へ転送されます。

日英HTMLと全15素材は本番bundleに一致。検索設定・旧URL対応・関連サイトへの到達と、ブラウザーの主要操作を確認しています。公開記録と未検証範囲は[GO_LIVE.md](GO_LIVE.md)を参照してください。証明書待ちの自動確認は停止済みです。

## 編集とビルド

Node.js 22以上を使用。ビルドはNode標準機能のみで動作します。

```sh
npm run build
npm run check
npm run package
```

- `scripts/build.mjs`：日英共通の本文・リンク・メタ情報の編集元。`index.html`、`en/index.html`、`404.html`、`robots.txt`、`sitemap.xml`と旧URLの互換案内を生成します。生成HTMLだけの手修正は次のビルドで失われます。
- `scripts/bottles.json` はSAKE ART TOKYOの2銘柄の税込価格、商品写真と日英文案の共通編集元です。`scripts/bottles.mjs` がトップの `#sat-intro`（ラベルから物語へ）、`#discover`（2本の店頭販売）と日英の商品ページ `bottles/urazato/`、`bottles/tsuchida/` を生成します。店頭で在庫を確認し、購入する形です。営業時間は両方とも既存のアクセス欄 `#pickup` を参照します。BASEの注文や在庫には接続しません。
- `scripts/tasting.mjs` で飲み比べと料理付きコースの税込料金、おでんの提供日を管理します。日英トップ、FAQ、メニューの構造化データ、記事の料金例が参照します。
- `scripts/visit.mjs` は日英の休業日と営業時間、ランチ・席の案内を管理します。期限の過ぎた特別営業は次のビルドから除外します。2027年1月4日、6日、12日の各日0時17分（日本時間）に再ビルドを予約し、終了した案内を日英トップとガイドから順に除きます。定刻は目安です。次回の臨時営業を追加する際は有効期限の翌日を配信設定と更新日に反映します。売り切れで変わるランチ終了時刻は固定していません。
- `scripts/groups.mjs` は `/guide/groups/` と `/en/guide/groups/` の団体利用案内を生成します。コース料金・二次会の例は `scripts/tasting.mjs` から計算します。
- `scripts/editorial.mjs` で `/story/`、`/guide/sake-karakuchi/` と記事の共通部分を生成します。`scripts/tasting-guide.mjs` は `/guide/sake-tasting/` と `/en/guide/sake-tasting/` の料金例や注文方法を担当します。
- `scripts/page-dates.mjs` は商品、記事とトップの更新日をサイトマップと構造化データで共有します。内容が変わったページだけ更新します。
- `scripts/build-production.mjs`：本番ドメインと検索許可を指定するローカル生成用入口。`npm run build:production` で実行でき、DNSやPagesの設定は変更しません。
- `scripts/legacy.mjs` で旧URLの静的な移転案内を生成します。HTTP 301は別途サーバー側で設定します。
- `assets/css/styles.css`：レイアウト・配色・レスポンシブ表示。
- `assets/js/site.js`：メニュー、閲覧位置を引き継ぐ言語切替、予約文のコピー、スマホ固定CTA。
- `assets/images/`、`assets/fonts/`：同じサイトから配信する画像・フォント。提供実写とSATラベルをローカルWebPで使用し、WordPressの画像URLへの依存は解消しています。
- `scripts/check.mjs`：日英・H1・価格・構造化データ・アンカー・ローカル素材・旧URL・本番検索設定などの静的検査。
- `scripts/package.mjs`：互換ページを含む公開ファイルだけを `_site/` に集約。既存の `_site/` は作り直します。

ローカル表示はビルド後に次を実行し、`http://localhost:8080/` と `http://localhost:8080/en/` を開きます。

```sh
python3 -m http.server 8080
```

## 表示内容と予約先

- 飲み比べは最初の1時間が1名3,300円、以降は15分ごとに275円で自動延長です。税込、料理別、チャージなしです。
- 夜の単品利用は1名550円（税込）のカバーチャージがかかります。有料の飲み比べプランとランチはチャージなしです。おでんは営業日毎日提供します。
- 料理付きコースは2時間6,600円、3時間8,800円（各1名税込）。月〜金の2〜16名で、2日前までの予約が必要です。
- 予約先はLINE、Instagram DM、食べログ、ぐるなびです。LINEとDMは返信後に確定します。17名以上、貸切、当日16時以降の予約は電話で相談を受けます。
- バーは1階25席です。お子様連れはランチを含む営業時間内の17時まで利用できます。お客様用コンセントはありません。
- SATのトップページとPLAYGROUNDの香り・米への出発リンクを実装。他サイト側からChill Laboへの帰り道の追加・修正は別作業です。

## 検索と配信設定

環境変数なしのローカルビルドはGitHub Pages確認用です。本番のActionsは、設定済みのリポジトリ変数を使用します。

| 設定 | 既定値／動作 |
|---|---|
| `SITE_ORIGIN` | `https://toraikura.github.io/chill-labo-next` |
| `SITE_INDEXABLE` | 未指定時は検索対象外。日英HTMLに `noindex,follow` |
| `GA_MEASUREMENT_ID` | 本番 `https://chilllabo.tokyo` だけで使用。未指定時は `G-GL74MVB738`。GitHub previewでは送信しない |
| canonical / hreflang | 設定したoriginから日英の自己参照canonicalと相互の言語URLを生成 |
| robots.txt | `GPTBot` は `Disallow: /`、`OAI-SearchBot` とその他は `Allow: /`。本番の検索許可時のみSitemap行を追加 |
| sitemap.xml | 日英トップ、日英飲み比べガイド、日英団体予約ガイド、日英2銘柄の商品詳細、ストーリー、辛口ガイド、日英プライバシーポリシーの14 URL。旧URLや404は除外 |

GitHubのプロジェクト配下の `robots.txt` を、ドメインルートのクローラー制御と同一視しません。確認用公開の検索除外はHTMLの `noindex` で示します。GoogleやAIサービスの到達・掲載・引用を確認したという意味ではありません。

`.github/workflows/pages.yml` はmainへのpush、手動実行、上記の年始案内の更新時に、Node 22によるbuild・check・packageの後に `_site/` をGitHub Pagesへ配信します。リポジトリ変数は `SITE_ORIGIN=https://chilllabo.tokyo`、`SITE_INDEXABLE=true` に設定済み。Pagesの独自ドメインも `chilllabo.tokyo` に設定済みです。変数が未設定の場合に限り、上記の確認用設定へ戻ります。

本番用のローカル確認は次のとおりです。Actions側の変数設定やドメイン切替とは別の操作です。

```sh
npm run build:production
npm run check
npm run package
```

再デプロイ時も本番用のリポジトリ変数を維持します。GitHub確認用originのまま検索許可する指定はビルド側で拒否します。

## 旧URLと本番公開

| 旧経路 | 互換案内先 |
|---|---|
| `/home/` | `/` |
| `/access/`、`/contact/` | `/#access` |
| `/archives/tag/日本酒飲み比べ/` | `/guide/sake-tasting/` |
| `/archives/tag/日本酒飲み放題/`、`/archives/tag/飲み放題/` | `/guide/sake-tasting/#cost` |
| `/sakebar_chilllaboakasaka` | `/en/` |
| `/archives/129` | `/` |
| `/archives/132` | `/en/` |
| `/page/2` | `/` |
| `/archives/689` | `/story/` |
| `/archives/709` | `/guide/sake-karakuchi/` |

互換ページはcanonical・noindex・即時meta refresh・JavaScriptによる移動を備えます。旧英語URLは英語ページへ、既知の旧アンカーはJavaScriptで対応付けます。meta refreshはJavaScriptやクローラー実装に依存せずhead内で直接指定します。その他の旧記事は、現在ページに明確な同等コンテンツがない限り通常の404を返します。無関係な旧記事をトップへ一括転送してsoft 404化することは避けます。なおGitHub Pages単体では任意パスのHTTP 301を設定できないため、この静的互換をHTTP 301とは呼びません。真の301が必要な場合はCloudflare等のリダイレクト可能な配信層を前段に置きます。

ドメイン登録はお名前.com、現在の権威DNSはCloudflareです。NSは `brett.ns.cloudflare.com` / `maya.ns.cloudflare.com`。GitHub Pages用apex A 4本はCloudflare Proxy（Proxied）、`www` の `toraikura.github.io` CNAMEはDNS onlyで運用しています。メールはXServerを継続し、MX `0 sv7415.xserver.jp.` とSPF `v=spf1 +a:sv7415.xserver.jp +mx include:spf.sender.xserver.jp ~all` を維持しています。

Cloudflare Single Redirectsでは旧URLをHTTP 301へ正規化しています。2026-10-02時点で9ルールがActiveで、旧英語URL、旧home/contact/access、旧WordPressの一部既知URL、`eo_month` 旧カレンダーURLを処理済みです。旧記事689/709はこのリポジトリ側でも静的互換を用意しますが、検索評価を明示的に新ページへ統合するためのCloudflare HTTP 301は別途追加確認が必要です。Single RedirectsのFree枠上限を超えないよう、既存ルールの統合またはBulk Redirects移行を先に行います。

DNS・TLS・HTTPS強制と、HTTPルート `/` のHTTPSへの301転送は実測済みです。Cloudflare SSL/TLSはFull、Universal SSL / TLS 1.3 / Automatic HTTPS Rewritesは有効。正確な設定値・観測時刻・最終記録欄は[GO_LIVE.md](GO_LIVE.md)も参照してください。

## 初回公開時の検証記録

本番向けの静的検査とActionsは成功済みです。通常DNS＋TLSで取得した日英HTMLと全15素材は本番bundleと全バイト一致し、robots・sitemap・canonical・hreflang、旧4経路の静的互換、廃止4記事のHTTP 404を確認しました。SAT・PLAYGROUND・AROMA LABO・RICE LINEAGEへの到達も確認済みです。

実ブラウザーでは390px幅の日英表示、画像5枚、閲覧位置を引き継ぐ言語切替、メニュー・アクセス移動、2時間コースの料理展開、英語予約文コピーの成功表示を確認しました。クリップボード内容の読戻し成功は未確認です。HTTPルート `/` のHTTPSへの301転送も実測済みです。実機iPhone、検索順位、AIによる引用、予約成立・売上への効果は未検証です。

## 検索と来店導線の計測

本番ドメインでのみGA4を読み込みます。日本語トップから英語料金への移動は `english_pricing`、飲み比べガイドへの移動は `tasting_guide` と `tasting_examples`、ガイドから予約案内への移動は `guide_to_booking` で追えます。既存の予約先へのクリックとは分けて確認します。予約成立や来店の確認には別途店舗の記録が必要です。

公開後は日英のページごとに、Search Consoleの通常検索と生成AIの表示回数・クリック数を分けて比較します。検索順位、AIでの引用、予約数の改善はローカル検査の対象外です。

日英の予約先は `scripts/booking.mjs` で共通管理しています。ヘッダーの言語切替は `language_switch`、予約先の選択メニューを開いた操作は `booking_menu_open`、ガイド内の予約欄への移動は `guide_booking_options` で記録します。ガイドから直接予約先に進む場合もトップと同じ4種類の外部リンクイベントを使います。各イベントに表示位置を示す `placement` を付け、ページと操作を区別します。GA4の自動計測 `click` と外部リンクイベントは同じ操作で発生しうるため、合算しません。
