# 60 秒反應力訓練

選一個類別，在時間內說出越多越好。單一 `index.html`，放在 GitHub Pages：https://mshmwr.github.io/fluency-trainer/

- 個人題庫、複習清單、紀錄都存在使用者瀏覽器的 localStorage。
- 「我的題庫」的「送到共用題庫」會送到 Cloudflare Worker（`worker/submit.js`），寫進 Notion「反應力訓練｜共用題庫申請」，狀態「待審」。部署見 `worker/README.md`。

原本是 Claude artifact，2026-12-22 搬來這裡，提交方式從「複製貼上到 Notion 公開表單」改成直接送出。
