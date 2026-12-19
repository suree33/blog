# 静的アセットのブラウザキャッシュ

Cloudflare Workers Static Assets は `public/_headers` を読み込みます。このファイルはAstroのビルド時に `dist/_headers` へコピーされます。`/_astro/*` のルールは、ファイル名にハッシュを含むAstroのアセットの `Cache-Control` を、既定値から `public, max-age=31536000, immutable` に上書きします。内容が変わるとURLも変わるため、1年間キャッシュしても問題ありません。このルールには、セキュリティ系のヘッダー（`X-Content-Type-Options`、`Referrer-Policy`、`X-Frame-Options`、`Permissions-Policy`）も含まれます。

`/link-card-images/*` は対象外です。`src/lib/markdown/link-card.ts` の `cacheImage()` がハッシュ化するのは、ダウンロードした画像のバイト列ではなく、デコードした取得元URLです。リモートの画像が変わっても、ローカルのファイル名は変わらない場合があります。このパスはWorkerを先に通りますが、Workerは `env.ASSETS.fetch()` の応答ヘッダーを保持するため、`Cache-Control` はCloudflareの既定値のままです。

HTML、faviconも `_headers` の対象外で、Cloudflareの既定値である `public, max-age=0, must-revalidate` のままです。サイト全体に `immutable` を適用するルールは追加しないでください。

`wrangler.toml` の `assets.run_worker_first = ["/*", "!/_astro/*"]` により、Workerを先に実行するのは `/_astro/*` 以外のすべてのパスです。`/_astro/*` の静的アセットはWorkerをバイパスして配信されるため、`public/_headers` のルールが直接適用されます。一方、それ以外のパスはWorkerを先に通るため、`public/_headers` のルールは適用されません。`_headers` はWorkerのレスポンス全般に適用されるミドルウェアではありません。

`src/worker.ts` は `env.ASSETS.fetch()` で静的アセットのレスポンスを取得し、`Cache-Control` などの既存ヘッダーを保持したうえで、すべてのレスポンスに `SECURITY_HEADERS`（`public/_headers` と同じセキュリティ系ヘッダー）を付けます。ページURLでは `Vary: Accept` を付け、200応答では `Link` ヘッダーも追加します。Markdownやテキストでは `Content-Type` に `charset=utf-8` を補います。`SECURITY_HEADERS` は `public/_headers` と対応しているため、どちらかを変更するときはもう一方も合わせて変更します。

`_headers` の対応状況、上書き方法、Workerが生成するレスポンスへの注意点は、[Cloudflare Workers Static Assets のヘッダーに関するドキュメント](https://developers.cloudflare.com/workers/static-assets/headers/)を参照してください。

デプロイ時の挙動をローカルで確認するには、`pnpm run build:ci` の後に `pnpm exec wrangler dev` を実行します。`/_astro/` 配下に生成されたCSSまたは画像のURLを `curl -I` で確認し、`/posts/nespresso-mold/`、`/favicon.png`、ビルドで生成された `/link-card-images/` 配下のURLと比較します。`/_astro/*` では `Cache-Control: public, max-age=31536000, immutable` とセキュリティ系のヘッダーが付き、`Vary: Accept` と `Link` は付きません。`/posts/nespresso-mold/` では `Cache-Control: public, max-age=0, must-revalidate`、セキュリティ系のヘッダー、`Vary: Accept`、`Link` が付きます。`/favicon.png` と `/link-card-images/*` では `Cache-Control: public, max-age=0, must-revalidate` とセキュリティ系のヘッダーが付き、`immutable` は付きません。Astro previewではCloudflareの `_headers` ルールが適用されないため、Wranglerを使ってください。
