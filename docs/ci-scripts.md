# CI向けスクリプト

## `test:unit`

`pnpm run test:unit` で Vitest を一度実行します。既存の Lint ジョブで Worker テストの後に実行し、
Playwright やビジュアルスナップショットには依存しません。
対象とローカルでの実行方法は [ユニットテスト](./unit-testing.md) を参照してください。

## `build:ci`

```bash
pnpm run build:ci
```

CIでビルドだけを実行するためのスクリプトです。

- 実行内容: `astro build`
- `build:ci` 自体のコマンドとして `astro build` を直接実行します。
- `prebuild` は `build` スクリプトに紐づくフック名のため、`pnpm run build:ci` では実行されません。
- このリポジトリのCIでは `lint` を独立ステップで実行しているため、`prebuild` の重複実行を避ける目的で使います。

## `build:e2e`

```bash
pnpm run build:e2e
```

フルページ比較専用の `playwright.visual.config.ts` の `webServer` が使うビルドです。`build:ci` と同じく `prebuild` を経由せずに `astro build` を実行しますが、`TZ=UTC` と `NODE_OPTIONS=--import ./tests/e2e/support/network-stub.ts` を付けて、ビルド時の外部 HTTP（リンクカードの OGP 取得など）を決定的なスタブ応答に置き換えます。本番デプロイには使いません。通常の E2E は従来どおり `build:ci` を使います。詳細は [E2E テスト](./e2e-testing.md) を参照してください。

## 使い分け

- ローカル開発: `pnpm run build`
  - `prebuild` が有効で、`pnpm lint` を先に実行します。
- CI: `pnpm run build:ci`
  - `prebuild` をスキップし、ビルドのみ実行します。

## pnpm 12設定

CIでは `package.json` の `devEngines.packageManager` に従ってpnpm 12を使用します。

- pnpm 12でも `.npmrc` からはauth/registry設定のみを読み、プロジェクトのpnpm設定は `pnpm-workspace.yaml` に集約します。
- 依存パッケージのビルドスクリプト許可は `allowBuilds` で明示します。
- `strictDepBuilds` の既定値が有効なため、未レビューのビルドスクリプトがあると `pnpm install` は失敗します。
- pnpmのバージョンは `package.json` の `devEngines.packageManager` に正確なバージョンで固定します(`onFail: download`)。トップレベルの `packageManager` フィールドは使いません。pnpmは自身のバージョンが一致しない場合に宣言された版へ自動で切り替えます。固定しているため、`pnpm-workspace.yaml` に未知の設定キーがあるとpnpm 12はエラーで検出してくれます。
- Node.jsのバージョンは `package.json` の `devEngines.runtime` に正確なバージョンで固定します(`onFail: download`)。`pnpm install` がそのバージョンのNode.jsを導入し、指定した正確なバージョンとチェックサムは `pnpm-lock.yaml` に記録されます。`pnpm run` はそのNode.jsでスクリプトを実行します。
- 同じNode.jsのバージョンをルートの `.node-version` にも書きます。`.node-version` は Cloudflare Workers Builds がビルド時のNode.jsのバージョンを選ぶために読むファイルです。Workers Builds は `.node-version` を読んで既定のNode.jsではなくそのバージョンを使うため、`devEngines.runtime` を完全一致で固定してもビルド環境とずれません。ローカルとCIのpnpmは `devEngines.runtime` を使います。
- CIは `actions/setup-node` を使いません。`pnpm/setup` が `package.json` の `devEngines.packageManager` と `devEngines.runtime` を読み、pnpm とNode.jsを導入します。`cache: true` でpnpmストア(Node.js runtimeを含む)をキャッシュし、`require-lockfile: true` で `pnpm install --frozen-lockfile` まで実行します。lockfileと `package.json` がずれていればセットアップの時点で失敗します。
- バージョンの更新はRenovateが担当します。pnpmは `devEngines.packageManager` を、Node.jsは `devEngines.runtime` と `.node-version` を同じPRで更新します。pnpmのmajor更新は他のmajor更新と混ぜず単独PRになります。

## Git pre-commit

Git 2.54 の設定ベース pre-commit hook では、CI のうち次のチェックを逐次実行します。

1. `pnpm run format:check`
2. `pnpm run lint`
3. `pnpm run build:ci`

Playwright E2E はブラウザとフォントの環境準備が必要で実行時間も長いため、pre-commit には含めず GitHub Actions で実行します。導入方法は [Git hooks](./git-hooks.md) を参照してください。
