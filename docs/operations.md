# 維運文件

翻譯與公開 JSON 的修改、發布與檢查流程。資料與建置的架構看 [README](../README.md)。

## 檔案結構

| 位置 | 內容 |
| --- | --- |
| `docs/locales/<語系>/*.json` | 翻譯檔，每個語系一個資料夾 |
| `docs/country.json`、`docs/staff.json` | 公開的國家與人員資料 |
| `docs/CNAME` | 網域設定，不要刪 |

- 語系：`en-US`、`es-ES`、`fa-IR`、`ja-JP`、`pt-BR`、`ru-RU`、`tr-TR`、`zh-CN`、`zh-TW`。每個語系都有 `show.json`，但 Show 只讀取不含 `ja-JP` 的八個；`ja-JP/show.json` 只是讓各語系的 key 集合一致。
- 檔案：`app`、`badge`、`country`、`message`、`position`、`privacy`、`rpc`、`rules`、`show`、`system`、`terms`、`website`（`.json`）。
- `zh-TW` 是來源語系，Crowdin 從它翻出其他語系（見 `crowdin.yml`）。

本機建置：

```bash
yarn install --frozen-lockfile
yarn build          # 輸出到 dist/，含 manifest.json（檔案路徑、SHA-256、版本、時間）
yarn sort-json      # 只在要整理 key 順序時才跑
```

不要隨手跑 `yarn format`，它會改寫整批來源檔。這個 repo 沒有 PR 檢查，`yarn build` 失敗只能自己在本機看到。

## 新增或修改 key

key 是 App、Website、Show 共用的讀取契約，改動會影響正式站。

1. 從 `dev` 開功能分支，先改 `docs/locales/zh-TW/` 的檔案。
2. 其他語系：新增的 key 同步補上（沒翻好前先放 `zh-TW` 或 `en-US` 的內容，不要留空），讓各語系的 key 集合一致。
3. `yarn build` 確認建置通過。
4. PR 到 `dev`，審過後合併。
5. 要上線時，開 PR `dev` -> `main`，用 merge commit 合併，**不要勾刪除分支**，否則 `dev` 會被刪掉。

### 刪除或改名 key

合進 `main` 會立刻影響正式站，所以**還被正式版使用的 key 不能先刪**。順序：

1. 先讓使用端（App、Website、Show）改用新 key 並發布。
2. 確認正式版都不再讀舊 key。
3. 才開 PR 刪掉舊 key。

改名等於「新增新 key，過一陣子再刪舊 key」。目前 `*-groups` 和 `*-servers` 兩組 key 並存就是這個原因。

## 上線

合進 `main` 後，`pages.yml` 約 1 分鐘把 `dist/` 部署到 GitHub Pages，網址是 `https://docs.ricecall.com`。回應帶 `cache-control: max-age=600`，所以使用者端最多 10 分鐘後才會看到新內容。

`deploy.yml` 是舊的部署流程，會一直顯示 cancelled，可以忽略。

### 上線後檢查

```bash
# 檔案內容是新的、JSON 合法
curl -s https://docs.ricecall.com/locales/zh-TW/website.json | jq .

# 要檢查的 key 在不在
curl -s https://docs.ricecall.com/locales/zh-TW/website.json | jq '.common'

# manifest 的版本是這次 main 的 commit 前 12 碼
curl -s https://docs.ricecall.com/manifest.json | jq '.version, .updatedAt'

# 八個語系都能讀到
for l in en-US es-ES fa-IR pt-BR ru-RU tr-TR zh-CN zh-TW; do
  curl -s -o /dev/null -w "$l %{http_code}\n" https://docs.ricecall.com/locales/$l/website.json
done
```

剛部署完還拿到舊內容，是快取，等最多 10 分鐘再查；想繞過快取可以在網址後面加 `?t=<任意數字>`。

## Crowdin PR

Crowdin 會自動開分支 `l10n_main` 的 PR。目前那個 PR 的檔案路徑是錯的，**不要合併**；要先修 `crowdin.yml` 和 Crowdin 專案端的路徑設定，PR 內容確認每個檔案都落在 `docs/locales/<語系>/` 底下才可以合。合併前也要確認它沒有刪掉正式版還在用的 key。
