import assert from "node:assert/strict";
import { test } from "node:test";
import { loadAddon, makeSheet } from "./sheet.mjs";

const ROWS = [["Campaign", "Cost"], ['Brand, "US"', "$1,200.50"], ["Generic", "$90.00"]];

function server(tool, { status = 200, stream = false, isError = false } = {}) {
  const calls = [];
  const fetch = (url, options) => {
    const request = JSON.parse(options.payload);
    calls.push({ url, options, request });
    const text = typeof tool === "string" ? tool : JSON.stringify(tool);
    const reply = JSON.stringify({ jsonrpc: "2.0", id: request.id, result: { content: [{ type: "text", text }], isError } });
    const note = JSON.stringify({ jsonrpc: "2.0", method: "notifications/progress", params: {} });
    return {
      getResponseCode: () => status,
      getContentText: () => (stream ? `event: message\r\ndata: ${note}\r\n\r\nevent: message\r\ndata: ${reply}\r\n\r\n` : reply),
    };
  };
  return { calls, fetch };
}

test("sends the shown values, the question and the read-only header to Toffu only", () => {
  const { calls, fetch } = server({ success: true, response: "Brand spends most.", session_id: "s1" });
  const addon = loadAddon({ sheet: makeSheet(ROWS), select: [1, 1, 3, 2], fetch, key: "toffu_k" });
  const reply = addon.askToffu(" Which campaign costs most? ");
  assert.equal(reply.answer, "Brand spends most.");
  assert.deepEqual({ ...reply.target }, { sheetId: 7, row: 1, column: 3 });
  const [{ url, options, request }] = calls;
  assert.equal(url, "https://mcp.toffu.ai/mcp");
  assert.equal(options.headers.Authorization, "Bearer toffu_k");
  assert.equal(options.headers["X-Toffu-Read-Only"], "1");
  assert.equal(request.params.name, "send_message");
  const message = request.params.arguments.message;
  assert.match(message, /Which campaign costs most\?/);
  assert.match(message, /'Sheet1'!A1:B3/);
  assert.ok(message.includes('Campaign,Cost\n"Brand, ""US""","$1,200.50"\nGeneric,$90.00'));
  assert.ok(!JSON.stringify(reply).includes("toffu_k"));
});

test("reads a reply that comes as an event stream after a progress note", () => {
  const { fetch } = server({ success: true, status: "working", session_id: "s1" }, { stream: true });
  const addon = loadAddon({ sheet: makeSheet(ROWS), select: [1, 1, 3, 2], fetch, key: "k" });
  const reply = addon.askToffu("q");
  assert.equal(reply.status, "working");
  assert.equal(reply.sessionId, "s1");
});

test("a selection of whole columns is cut to the rows with content", () => {
  const { calls, fetch } = server({ success: true, response: "ok" });
  loadAddon({ sheet: makeSheet(ROWS), select: [1, 1, 1000, 26], fetch, key: "k" }).askToffu("q");
  assert.ok(calls[0].request.params.arguments.message.includes("Generic,$90.00\nSHEET_DATA_"));
});

test("too many cells, empty cells and no key stop before any request", () => {
  const { calls, fetch } = server({});
  const big = makeSheet(Array.from({ length: 501 }, () => Array(11).fill("1")));
  assert.throws(() => loadAddon({ sheet: big, select: [1, 1, 501, 11], fetch, key: "k" }).askToffu("q"), /5511 cells/);
  assert.throws(() => loadAddon({ sheet: makeSheet(ROWS), select: [9, 1, 2, 2], fetch, key: "k" }).askToffu("q"), /empty/);
  assert.throws(() => loadAddon({ sheet: makeSheet(ROWS), select: [1, 1, 3, 2], fetch }).askToffu("q"), /key first/);
  assert.equal(calls.length, 0);
});

test("a refused key is not saved", () => {
  const { fetch } = server({}, { status: 401 });
  const addon = loadAddon({ sheet: makeSheet(ROWS), select: [1, 1], fetch });
  assert.throws(() => addon.saveKey("toffu_bad"), /did not accept this key/);
  assert.equal(addon.props.size, 0);
});

test("a tool failure is an error, not an answer", () => {
  const { fetch } = server({ success: false, error: "No credits left" });
  const addon = loadAddon({ sheet: makeSheet(ROWS), select: [1, 1, 3, 2], fetch, key: "k" });
  assert.throws(() => addon.askToffu("q"), /No credits left/);
});

test("an answer never replaces content without consent and never runs as a formula", () => {
  const sheet = makeSheet([["a", "b", "mine"]], { maxColumns: 3 });
  const addon = loadAddon({ sheet, select: [1, 1], fetch: null, key: "k" });
  assert.deepEqual({ ...addon.writeAnswer({ sheetId: 7, row: 1, column: 3 }, "x", false) }, { written: false, cell: "C1" });
  assert.equal(sheet.cells.get("1,3"), "mine");
  addon.writeAnswer({ sheetId: 7, row: 1, column: 3 }, '=IMPORTXML("https://x.test")', true);
  assert.equal(sheet.cells.get("1,3"), `'=IMPORTXML("https://x.test")`);
  assert.deepEqual({ ...addon.writeAnswer({ sheetId: 7, row: 1, column: 4 }, "edge", false) }, { written: true, cell: "D1" });
});
