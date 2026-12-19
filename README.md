<!-- Generated from RiceCallBlueprint/docs/operations/repos/static-json.md by scripts/sync-readmes.mjs. Do not edit; change the source and run the script. -->
# RiceCall Static JSON

RiceCall 的翻譯與公開 JSON，以 Cloudflare Pages 託管：`main` 在 `https://docs.ricecall.com`，`dev` 在 `https://docs-dev.ricecall.com`。有哪些檔案、誰在讀、key 的規則，見 RiceCallBlueprint 的 [`docs/services/static-json.md`](https://github.com/NerdyHomeReOpen/RiceCallBlueprint/blob/main/docs/services/static-json.md)。

## 設定

需要 Node.js 26.13.1（`.node-version`）與 Yarn 1.22.22（`corepack enable`）；不需要 `.env` 或資料庫。

| 位置 | 內容 |
| --- | --- |
| `docs/locales/<語系>/*.json` | 翻譯檔，`zh-TW` 是來源語系 |
| `docs/country.json`、`docs/staff.json` | 國家清單、工作人員清單 |
| `crowdin.yml` | Crowdin 的路徑設定；Crowdin 之後會移除 |

## 開發

```bash
yarn install --frozen-lockfile
yarn verify       # Prettier 檢查、建置到 dist/（產生 manifest.json）、跑 tests/ 的語系契約測試
yarn sort-json    # 只在要整理 key 順序時才跑
```

PR 與推到 `main`、`dev` 時，GitHub Actions（`.github/workflows/verify.yml`）會跑 `yarn verify`。

新增或修改 key：從 `dev` 開功能分支，先改 `docs/locales/zh-TW/`，其他語系同步補上新 key，`yarn verify` 通過後 PR 到 `dev`。

## 部署

Cloudflare Pages 有兩個專案，設定相同（build 指令 `node scripts/build.cjs`、輸出 `dist`），只差分支與網域。合進 `dev` 約 1 分鐘部署到 `docs-dev.ricecall.com`，Dev 環境的 App、Website、Show 讀這裡，可以先測新 key。

上正式站：開 PR `dev` → `main`，用 merge commit 合併，不要勾刪除分支，否則 `dev` 會被刪掉。合進 `main` 約 1 分鐘部署到 `docs.ricecall.com`，**立刻影響正式站**。

- 刪除或改名 key 前，先確認正式版的 App、Website、Show 都不再讀舊 key。
- 部署後檢查：

  ```bash
  curl -s https://docs.ricecall.com/locales/zh-TW/website.json | jq .
  curl -s https://docs.ricecall.com/manifest.json | jq '.version, .updatedAt'   # version 是部署分支的 commit 前 12 碼（正式站 main、dev 站 dev）
  for l in en-US es-ES fa-IR ja-JP pt-BR ru-RU tr-TR zh-CN zh-TW; do
    curl -s -o /dev/null -w "$l %{http_code}\n" https://docs.ricecall.com/locales/$l/website.json
  done
  ```

- 剛部署完拿到舊內容是快取（`dist/_headers` 設定 10 分鐘），最多等 10 分鐘，或在網址後加 `?t=<任意數字>`。
- Crowdin 開的 PR（分支 `l10n_main`、`l10n_dev`）不要合併，翻譯直接改各語系檔。
