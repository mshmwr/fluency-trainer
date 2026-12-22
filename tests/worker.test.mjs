// node tests/worker.test.mjs
import assert from "node:assert/strict";
import worker, { validate, notionPage } from "../worker/submit.js";

// validate
assert.equal(validate(null).ok, false);
assert.equal(validate({ words: "", content: "x", category: "畫家" }).ok, false);
assert.equal(validate({ words: "卡玉伯特", content: "", category: "畫家" }).ok, false);
const a = validate({ words: "卡玉伯特", content: "類別：畫家\n【印象派】\n卡玉伯特：雨天", category: "畫家", drawer: "印象派", newCategory: "x" });
assert.equal(a.ok, true);
assert.equal(a.data.newCategory, "");
const b = validate({ words: "板南線", content: "台北捷運站", category: "台北捷運站" });
assert.equal(b.data.category, "其他");
assert.equal(b.data.newCategory, "台北捷運站");
assert.equal(validate({ words: "x", content: "y", category: "其他" }).ok, false);

// notionPage
const p = notionPage(a.data, "ds-1");
assert.equal(p.parent.data_source_id, "ds-1");
assert.equal(p.properties["詞"].title[0].text.content, "卡玉伯特");
assert.equal(p.properties["類別"].select.name, "畫家");
assert.equal(p.properties["狀態"].status.name, "待審");
assert.equal(p.properties["抽屜"].rich_text[0].text.content, "印象派");
assert.equal(p.properties["新類別名稱"], undefined);

// fetch handler
const env = { NOTION_TOKEN: "t", NOTION_DATA_SOURCE_ID: "ds-1" };
const req = (origin, body, method = "POST") => new Request("https://w.example/", { method, headers: { Origin: origin, "Content-Type": "application/json" }, body: body === undefined ? undefined : JSON.stringify(body) });
let sent = null;
globalThis.fetch = async (url, init) => { sent = { url, init }; return new Response("{}", { status: 200 }); };
assert.equal((await worker.fetch(req("https://evil.example", { words: "a", content: "b", category: "畫家" }), env)).status, 403);
assert.equal((await worker.fetch(req("https://mshmwr.github.io", { words: "a", content: "b", category: "畫家", website: "bot" }), env)).status, 200);
assert.equal(sent, null, "honeypot must not write to Notion");
const ok = await worker.fetch(req("https://mshmwr.github.io", { words: "a", content: "b", category: "畫家" }), env);
assert.equal(ok.status, 200);
assert.equal(sent.url, "https://api.notion.com/v1/pages");
assert.equal(sent.init.headers.Authorization, "Bearer t");
assert.equal((await worker.fetch(req("https://mshmwr.github.io", undefined, "OPTIONS"), env)).status, 204);
console.log("worker tests passed");
