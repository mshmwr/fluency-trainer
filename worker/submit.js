// 共用題庫申請的後台（Cloudflare Worker）：收到訓練頁送來的詞，檢查後寫進 Notion 資料庫「反應力訓練｜共用題庫申請」，狀態設成「待審」。
// 做法照抄 world-festival-calendar 的 worker/report.js。這個程式本身不儲存任何資料；
// Notion 金鑰只存在 Worker 的密鑰設定（NOTION_TOKEN），不在網站或 repo 裡。
// 部署方式見 worker/README.md。
const ALLOWED_ORIGINS = ["https://mshmwr.github.io"];
export const CATEGORIES = ["畫家", "科學家", "經濟用語", "作家", "作曲家", "國家", "前端技術詞", "其他"];
const NOTION_VERSION = "2025-09-03";

const clean = (v, max) => typeof v === "string" ? v.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "").trim().slice(0, max) : "";
const text = s => s ? [{ type: "text", text: { content: s } }] : [];

// 檢查並整理送來的欄位；回傳 { ok, data } 或 { ok:false, error }
export function validate(b) {
  if (!b || typeof b !== "object") return { ok: false, error: "格式錯誤" };
  const words = clean(b.words, 300);
  if (!words) return { ok: false, error: "沒有要提交的詞" };
  const content = clean(b.content, 2000);
  if (!content) return { ok: false, error: "提交內容是空的" };
  let category = clean(b.category, 30);
  let newCategory = clean(b.newCategory, 50);
  if (!CATEGORIES.includes(category)) { newCategory = newCategory || category; category = "其他"; }
  if (category === "其他" && !newCategory) return { ok: false, error: "新類別要有名稱" };
  if (category !== "其他") newCategory = "";
  const drawer = clean(b.drawer, 50);
  const submitter = clean(b.submitter, 50);
  return { ok: true, data: { words, content, category, newCategory, drawer, submitter } };
}

// 轉成 Notion 建立頁面的內容
export function notionPage(d, dataSourceId) {
  const props = {
    "詞": { title: text(d.words) },
    "類別": { select: { name: d.category } },
    "提交內容": { rich_text: text(d.content) },
    "狀態": { status: { name: "待審" } },
  };
  if (d.newCategory) props["新類別名稱"] = { rich_text: text(d.newCategory) };
  if (d.drawer) props["抽屜"] = { rich_text: text(d.drawer) };
  if (d.submitter) props["提交者"] = { rich_text: text(d.submitter) };
  return { parent: { type: "data_source_id", data_source_id: dataSourceId }, properties: props };
}

export default {
  async fetch(req, env) {
    const origin = req.headers.get("Origin") || "";
    const cors = { "Access-Control-Allow-Origin": ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0], "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type", "Access-Control-Max-Age": "86400", "Vary": "Origin" };
    const reply = (status, body) => new Response(JSON.stringify(body), { status, headers: { ...cors, "Content-Type": "application/json; charset=utf-8" } });
    if (req.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
    if (req.method !== "POST") return reply(405, { ok: false, error: "只接受 POST" });
    if (!ALLOWED_ORIGINS.includes(origin)) return reply(403, { ok: false, error: "來源網站不允許" });
    if ((req.headers.get("Content-Length") | 0) > 10000) return reply(413, { ok: false, error: "內容太長" });
    let body;
    try { body = await req.json(); } catch { return reply(400, { ok: false, error: "格式錯誤" }); }
    if (body && body.website) return reply(200, { ok: true }); // 蜜罐欄位：機器人才會填，假裝成功
    const v = validate(body);
    if (!v.ok) return reply(400, v);
    const r = await fetch("https://api.notion.com/v1/pages", {
      method: "POST",
      headers: { "Authorization": `Bearer ${env.NOTION_TOKEN}`, "Notion-Version": NOTION_VERSION, "Content-Type": "application/json" },
      body: JSON.stringify(notionPage(v.data, env.NOTION_DATA_SOURCE_ID)),
    });
    if (!r.ok) return reply(502, { ok: false, error: "暫時無法送出，請稍後再試" });
    return reply(200, { ok: true });
  },
};
