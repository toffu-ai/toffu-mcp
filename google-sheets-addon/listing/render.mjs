// Runs the real side panel (src/Sidebar.html) on the real .gs code in Chrome,
// checks the main flows, and writes the listing images.
//   NODE_PATH=<a node_modules with playwright> node listing/render.mjs
// The grid beside the panel is a plain drawing with invented numbers.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { loadAddon, makeSheet } from "../test/sheet.mjs";

const { chromium } = createRequire(process.env.NODE_PATH ? process.env.NODE_PATH + "/x.js" : import.meta.url)("playwright");
const out = (name) => fileURLToPath(new URL(name, import.meta.url));
const read = (path) => readFileSync(new URL(path, import.meta.url));
const ROWS = [
  ["Week", "Campaign", "Cost", "Leads", "Cost per lead"],
  ["1", "Brand", "$1,200", "60", "$20.00"], ["1", "Generic", "$2,400", "48", "$50.00"],
  ["2", "Brand", "$1,180", "59", "$20.00"], ["2", "Generic", "$2,430", "50", "$48.60"],
  ["3", "Brand", "$1,950", "52", "$37.50"], ["3", "Generic", "$2,390", "47", "$50.85"],
];
// Shortened from a live answer to this question on these cells.
const ANSWER = "Total cost per lead rose from $33.12 in week 2 to $43.84 in week 3 (+32%), and almost all of it is Brand. "
  + "Brand spend went from $1,180 to $1,950 (+65%) while Brand leads fell from 59 to 52. Generic was roughly flat.\n\n"
  + "All figures come from cells A1:E7.";
const DRAFT = "Lower the Brand daily budget to its week 2 level.\n\nDraft, not applied:\nCampaign: Brand\n"
  + "Current daily budget: $279\nNew daily budget: $169\n\nTo make this change, ask for it in Toffu at https://toffu.ai and approve it there.";

const logo = `data:image/png;base64,${read("../../assets/toffu-logo.png").toString("base64")}`;
const browser = await chromium.launch();

async function open({ key, answer, rows = ROWS, working = 0 }) {
  const sheet = makeSheet(rows);
  let polls = working;
  const fetch = (_, o) => {
    const { id, method } = JSON.parse(o.payload);
    const body = method === "initialize" ? {} : polls-- > 0
      ? { success: true, status: "working", session_id: "s1" } : { success: true, response: answer };
    return { getResponseCode: () => 200, getContentText: () => JSON.stringify({ jsonrpc: "2.0", id,
      result: { content: [{ type: "text", text: JSON.stringify(body) }] } }) };
  };
  const addon = loadAddon({ sheet, select: [1, 1, 7, 5], fetch, key });
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
  await page.exposeFunction("gs", (name, args) => {
    try { return { ok: JSON.parse(JSON.stringify(addon[name](...args) ?? null)) }; } catch (e) { return { error: e.message }; }
  });
  const bridge = `<script>window.google={script:{get run(){let ok,bad;const p=new Proxy({},{get:(_,n)=>
    n==="withSuccessHandler"?f=>(ok=f,p):n==="withFailureHandler"?f=>(bad=f,p):
    (...a)=>{parent.gs(n,a).then(r=>r.error?bad(new Error(r.error)):ok(r.ok))}});return p}}};<\/script>`;
  const panel = read("../src/Sidebar.html").toString().replace("<head>", "<head>" + bridge).replace("POLL_MS = 10000", "POLL_MS = 50");
  await page.setContent(`<style>
    body{margin:0;display:flex;height:800px;font:14px Arial;color:#202124;background:#fff}
    main{flex:1;overflow:hidden} table{border-collapse:collapse;table-layout:fixed;width:960px}
    td,th{border:1px solid #e1e3e6;height:34px;padding:0 8px;overflow:hidden;font-weight:normal}
    th{background:#f8f9fa;color:#5f6368;font-size:12px} td.s{background:#e8f0fe} tr.h td{font-weight:bold}
    td.a{white-space:pre-wrap;vertical-align:top;font-size:12px;padding:6px 8px}
    aside{width:320px;border-left:1px solid #dadce0;display:flex;flex-direction:column}
    header{display:flex;align-items:center;gap:8px;padding:12px 16px;font-size:16px;border-bottom:1px solid #dadce0}
    iframe{border:0;flex:1}</style><main></main><aside><header><img src="${logo}" width="24">Toffu</header><iframe></iframe></aside>`);
  const draw = () => page.evaluate((cells) => {
    const at = new Map(cells);
    let html = "<table><colgroup><col style='width:40px'><col style='width:70px'><col style='width:110px'><col style='width:90px'><col style='width:80px'><col style='width:130px'><col></colgroup><tr><th></th>"
      + "ABCDEF".split("").map((c) => `<th>${c}</th>`).join("") + "</tr>";
    for (let r = 1; r <= 21; r++) {
      html += `<tr class="${r === 1 ? "h" : ""}"><th>${r}</th>`;
      for (let c = 1; c <= 6; c++) html += `<td class="${r <= 7 && c <= 5 ? "s" : ""} ${c === 6 ? "a" : ""}" data-c="${r},${c}"></td>`;
      html += "</tr>";
    }
    document.querySelector("main").innerHTML = html + "</table>";
    for (const [k, v] of at) { const td = document.querySelector(`[data-c="${k}"]`); if (td) td.textContent = String(v).replace(/^'/, ""); }
  }, [...sheet.cells]);
  await draw();
  await page.evaluate((html) => { document.querySelector("iframe").srcdoc = html; }, panel);
  return { page, sheet, draw, panel: page.frameLocator("iframe") };
}

// 1. Explain the numbers. The answer comes after two "still working" replies.
{
  const { page, panel, sheet, draw } = await open({ key: "k", answer: ANSWER, working: 2 });
  await panel.locator("#question").fill("Why did the total cost per lead go up in week 3?");
  await panel.locator("#send").click();
  await panel.getByText("Written to cell F1.").waitFor();
  assert.equal(sheet.cells.get("1,6"), "'" + ANSWER);
  await draw();
  await page.screenshot({ path: out("screenshot-1-explain.png") });
}
// 2. A change comes back as a draft.
{
  const { page, panel, draw } = await open({ key: "k", answer: DRAFT });
  await panel.locator("#question").fill("What should I change in Brand next week?");
  await panel.locator("#send").click();
  await panel.getByText("Written to cell F1.").waitFor();
  assert.equal(await panel.locator("#answer a").getAttribute("href"), "https://toffu.ai");
  await draw();
  await page.screenshot({ path: out("screenshot-2-draft.png") });
}
// 3. First use: add the key. It leaves the panel after it is saved.
{
  const { page, panel } = await open({ answer: ANSWER });
  await panel.locator("#key").waitFor();
  await page.screenshot({ path: out("screenshot-3-key.png") });
  await panel.locator("#key").fill("toffu_example");
  await panel.locator("#save").click();
  await panel.locator("#question").waitFor();
  assert.equal(await panel.locator("#key").inputValue(), "");
}
// 4. Checks only: an occupied cell needs a click, and an answer never becomes HTML.
{
  const evil = '<img src=x onerror="document.title=1">';
  const rows = ROWS.map((row, i) => (i ? row : [...row, "mine"]));
  const { panel, sheet } = await open({ key: "k", answer: evil, rows });
  await panel.locator("#question").fill("q");
  await panel.locator("#send").click();
  await panel.getByText("Cell F1 has content.").waitFor();
  assert.equal(sheet.cells.get("1,6"), "mine");
  assert.equal(await panel.locator("#answer img").count(), 0);
  await panel.locator("#replace").click();
  await panel.getByText("Written to cell F1.").waitFor();
  assert.equal(sheet.cells.get("1,6"), "'" + evil);
}
// Icons and banner.
for (const size of [32, 48, 96, 128]) {
  const page = await browser.newPage({ viewport: { width: size, height: size } });
  await page.setContent(`<body style="margin:0"><img src="${logo}" width="${size}" height="${size}" style="display:block">`);
  await page.screenshot({ path: out(`icon-${size}.png`), omitBackground: true });
}
const banner = await browser.newPage({ viewport: { width: 220, height: 140 } });
await banner.setContent(`<body style="margin:0;height:140px;background:#fbf5e9;display:flex;flex-direction:column;align-items:center;justify-content:center;font:bold 15px Outfit,Arial;color:#1f3d2f;gap:8px">
  <img src="${logo}" width="52">Ask about your ads</body>`);
await banner.screenshot({ path: out("banner-220x140.png") });
await browser.close();
console.log("panel flows pass, images written");
