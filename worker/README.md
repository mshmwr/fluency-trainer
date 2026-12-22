# 共用題庫申請後台（Cloudflare Worker）

訓練頁「我的題庫」的「送到共用題庫」按鈕把詞送到這個 Worker，Worker 檢查後寫進 Notion 資料庫「反應力訓練｜共用題庫申請」，狀態設成「待審」。做法和 world-festival-calendar 的 `festival-report` Worker 一樣。Worker 不儲存資料；Notion 金鑰只放在 Worker 的密鑰設定。

## 部署（一次性）

1. **讓整合能寫入題庫資料庫**：打開「反應力訓練｜共用題庫申請」→ 右上「⋯」→「連線」→ 加入節慶網站用的那個整合（或另建一個有「插入內容」權限的內部整合）。
2. **建立 Worker**：Cloudflare → Workers & Pages → 建立 → 「從 Hello World 開始」→ 名稱 `wordbank-submit` → 部署 → 「編輯程式碼」，把 `worker/submit.js` 全部內容貼上取代，按「部署」。
3. **設定變數**（Worker → 設定 → 變數與密鑰）：
   - `NOTION_TOKEN`：類型「密鑰」，貼上整合的內部整合密鑰（和 festival-report 用的同一串就可以）
   - `NOTION_DATA_SOURCE_ID`：類型「純文字」，值 `42ffbfbd-d7bc-81ed-8cc0-000b7b03b76b`
4. 把 Worker 網址（例如 `https://wordbank-submit.rsp93050420.workers.dev`）填到 `index.html` 的 `SUBMIT_ENDPOINT`。

## 防濫用

只接受來自 `https://mshmwr.github.io` 的請求、限制欄位長度、有機器人用的隱藏蜜罐欄位。遇到灌水時，可以在 Cloudflare 對這個 Worker 加上速率限制規則或 Turnstile。

## 測試

`node tests/worker.test.mjs`
