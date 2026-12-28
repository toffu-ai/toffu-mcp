import assert from "node:assert/strict";
import { createHash } from "node:crypto";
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
  const addon = loadAddon({ sheet: makeSheet(ROWS), select: [1, 1, 3, 2], fetch, token: "toffu_k" });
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
  const addon = loadAddon({ sheet: makeSheet(ROWS), select: [1, 1, 3, 2], fetch, token: "k" });
  const reply = addon.askToffu("q");
  assert.equal(reply.status, "working");
  assert.equal(reply.sessionId, "s1");
});

test("a selection of whole columns is cut to the rows with content", () => {
  const { calls, fetch } = server({ success: true, response: "ok" });
  loadAddon({ sheet: makeSheet(ROWS), select: [1, 1, 1000, 26], fetch, token: "k" }).askToffu("q");
  assert.ok(calls[0].request.params.arguments.message.includes("Generic,$90.00\nSHEET_DATA_"));
});

test("too many cells, empty cells and no sign-in stop before any request", () => {
  const { calls, fetch } = server({});
  const big = makeSheet(Array.from({ length: 501 }, () => Array(11).fill("1")));
  assert.throws(() => loadAddon({ sheet: big, select: [1, 1, 501, 11], fetch, token: "k" }).askToffu("q"), /5511 cells/);
  assert.throws(() => loadAddon({ sheet: makeSheet(ROWS), select: [9, 1, 2, 2], fetch, token: "k" }).askToffu("q"), /empty/);
  assert.throws(() => loadAddon({ sheet: makeSheet(ROWS), select: [1, 1, 3, 2], fetch }).askToffu("q"), /Sign in to Toffu first/);
  assert.equal(calls.length, 0);
});

// The OAuth half of mcp.toffu.ai. A refresh token works once.
const CALLBACK = "https://script.google.com/macros/d/SCRIPT/usercallback";
function authServer({ refuse = false, status = 200, reject = [] } = {}) {
  const calls = [];
  let refresh = "r1";
  const fetch = (url, options) => {
    calls.push({ url, options });
    const answer = (code, body) => ({ getResponseCode: () => code, getContentText: () => JSON.stringify(body) });
    if (url.endsWith("/oauth/register")) {
      return JSON.parse(options.payload).redirect_uris?.[0] === CALLBACK ? answer(201, { client_id: "c1" }) : answer(400, {});
    }
    if (url.endsWith("/oauth/token")) {
      if (status !== 200) return answer(status, {});
      // The fields that the real server requires.
      const { grant_type, client_id, refresh_token, code, code_verifier, redirect_uri } = options.payload;
      const good = client_id === "c1" && (grant_type === "refresh_token" ? refresh_token === refresh
        : grant_type === "authorization_code" && code && code_verifier && redirect_uri === CALLBACK);
      if (refuse || !good) return answer(400, { error: "invalid_grant" });
      refresh = "r2";
      return answer(200, { access_token: "a2", refresh_token: refresh, expires_in: 2592000 });
    }
    if (reject.includes(options.headers.Authorization.slice(7))) return answer(401, {});
    const { id } = JSON.parse(options.payload);
    return answer(200, { jsonrpc: "2.0", id, result: { content: [{ type: "text", text: '{"success":true,"response":"ok"}' }] } });
  };
  return { calls, fetch, to: (path) => calls.filter((c) => c.url.endsWith(path)) };
}
// What Google does with the state token: it checks it and adds its arguments.
const comeBack = (addon, url, params) => {
  const state = JSON.parse(new URL(url).searchParams.get("state"));
  return addon[state.method]({ parameter: { ...params, ...state.args } }).html;
};

test("sign-in: the code is exchanged with the verifier behind the challenge, once", () => {
  const toffu = authServer();
  const addon = loadAddon({ sheet: makeSheet(ROWS), select: [1, 1, 3, 2], fetch: toffu.fetch });
  const url = addon.getSignInUrl();
  const query = new URL(url).searchParams;
  assert.ok(url.startsWith("https://mcp.toffu.ai/oauth/authorize?"));
  assert.equal(query.get("code_challenge_method"), "S256");
  assert.equal(query.get("redirect_uri"), CALLBACK);
  assert.equal(query.get("response_type"), "code");
  assert.equal(query.get("client_id"), "c1");
  addon.getSignInUrl();
  assert.equal(toffu.to("/oauth/register").length, 1);

  assert.match(comeBack(addon, url, { code: "code1" }), /is connected/);
  const { payload } = toffu.to("/oauth/token")[0].options;
  assert.equal(createHash("sha256").update(payload.code_verifier).digest("base64url"), query.get("code_challenge"));
  assert.equal(payload.redirect_uri, query.get("redirect_uri"));
  assert.equal(addon.lock.taken, 2); // the client registration and the save
  addon.askToffu("q");
  assert.equal(toffu.to("/mcp")[0].options.headers.Authorization, "Bearer a2");
  assert.ok(!JSON.stringify(addon.getState()).includes("a2"));

  assert.match(comeBack(addon, url, { code: "code1" }), /expired/);
  assert.equal(toffu.to("/oauth/token").length, 1);
});

test("sign-in: a refusal, another server or a failed exchange connects nothing", () => {
  for (const [params, options] of [[{ error: "access_denied" }], [{ code: "c", iss: "https://evil.test" }], [{ code: "c" }, { refuse: true }]]) {
    const addon = loadAddon({ sheet: makeSheet(ROWS), fetch: authServer(options).fetch });
    assert.doesNotMatch(comeBack(addon, addon.getSignInUrl(), params), /is connected/);
    assert.equal(addon.isSignedIn(), false);
  }
});

test("a token that is about to end is renewed under the lock and the new refresh token is kept", () => {
  const toffu = authServer();
  const addon = loadAddon({ sheet: makeSheet(ROWS), select: [1, 1, 3, 2], fetch: toffu.fetch, token: "a1", expiresIn: 60 });
  addon.askToffu("q");
  addon.askToffu("q");
  assert.equal(toffu.to("/oauth/token").length, 1);
  assert.equal(toffu.to("/mcp")[1].options.headers.Authorization, "Bearer a2");
  const saved = JSON.parse(addon.props.get("TOFFU_TOKENS"));
  assert.equal(saved.refresh, "r2");
  assert.ok(Math.abs(saved.expiresAt - Date.now() - 30 * 86400e3) < 60e3);
  assert.equal(addon.lock.held, 0);
});

test("a refused renewal signs out, an outage does not", () => {
  const start = (options) => loadAddon({ sheet: makeSheet(ROWS), select: [1, 1, 3, 2], fetch: authServer(options).fetch, token: "a1", expiresIn: 60 });
  const refused = start({ refuse: true });
  assert.throws(() => refused.askToffu("q"), /Sign in again/);
  assert.equal(refused.isSignedIn(), false);
  assert.throws(() => start({ status: 404 }).askToffu("q"), /Try again in a minute/);
  const outage = start({ status: 503 });
  assert.throws(() => outage.askToffu("q"), /Try again in a minute/);
  assert.equal(outage.isSignedIn(), true);
  assert.equal(outage.checkAnswer("s1").status, "working");
  assert.equal(outage.lock.held, 0);
});

test("the renewal waits for the lock and uses what another panel saved meanwhile", () => {
  const toffu = authServer();
  const addon = loadAddon({ sheet: makeSheet(ROWS), select: [1, 1, 3, 2], fetch: toffu.fetch, token: "a1", expiresIn: 60 });
  addon.lock.tryLock = () => {
    addon.props.set("TOFFU_TOKENS", JSON.stringify({ access: "other", refresh: "r9", expiresAt: Date.now() + 3600e3 }));
    return true;
  };
  addon.askToffu("q");
  assert.equal(toffu.to("/oauth/token").length, 0);
  assert.equal(toffu.to("/mcp")[0].options.headers.Authorization, "Bearer other");
  addon.props.set("TOFFU_TOKENS", JSON.stringify({ access: "old", refresh: "r1", expiresAt: 0 }));
  addon.lock.tryLock = () => false;
  assert.throws(() => addon.askToffu("q"), /busy/);
  assert.equal(toffu.to("/oauth/token").length, 0);
});

test("a 401 renews the token and asks again; only a refused renewal signs out", () => {
  const start = (options) => {
    const toffu = authServer(options);
    return Object.assign(loadAddon({ sheet: makeSheet(ROWS), select: [1, 1, 3, 2], fetch: toffu.fetch, token: "a1" }), { toffu });
  };
  assert.equal(start({ reject: ["a1"] }).askToffu("q").answer, "ok");
  const fault = start({ reject: ["a1", "a2"] }); // Toffu cannot check any token for a moment
  assert.deepEqual({ ...fault.checkAnswer("s1") }, { status: "working", sessionId: "s1" });
  assert.equal(fault.toffu.to("/mcp").length, 2);
  assert.equal(fault.isSignedIn(), true);
  const ended = start({ reject: ["a1"], refuse: true });
  assert.throws(() => ended.askToffu("q"), /has ended/);
  assert.equal(ended.isSignedIn(), false);
});

test("a user whose admin blocks AI apps reads why, and the polls do not renew again and again", () => {
  const toffu = authServer({ reject: ["a1", "a2"] });
  const addon = loadAddon({ sheet: makeSheet(ROWS), select: [1, 1, 3, 2], fetch: toffu.fetch, token: "a1" });
  assert.throws(() => addon.askToffu("q"), /AI apps are blocked/);
  for (let i = 0; i < 5; i++) addon.checkAnswer("s1");
  assert.equal(toffu.to("/oauth/token").length, 1);
  assert.equal(addon.isSignedIn(), true);
});

test("an old tab with a bad code does not end a good sign-in", () => {
  const addon = loadAddon({ sheet: makeSheet(ROWS), fetch: authServer({ refuse: true }).fetch, token: "a1" });
  assert.match(comeBack(addon, addon.getSignInUrl(), { code: "old" }), /could not finish/);
  assert.equal(addon.isSignedIn(), true);
});

test("sign out waits for a renewal in another panel", () => {
  const addon = loadAddon({ sheet: makeSheet(ROWS), fetch: null, token: "a1" });
  addon.signOut();
  assert.equal(addon.lock.taken, 1);
  assert.equal(addon.isSignedIn(), false);
});

test("a selection with only hidden cells stops before any request", () => {
  const { calls, fetch } = server({});
  const sheet = makeSheet(ROWS, { hiddenColumns: [1, 2] });
  assert.throws(() => loadAddon({ sheet, select: [1, 1, 3, 2], fetch, token: "k" }).askToffu("q"), /hidden/);
  assert.equal(calls.length, 0);
});

test("a tool failure is an error, not an answer", () => {
  const { fetch } = server({ success: false, error: "No credits left" });
  const addon = loadAddon({ sheet: makeSheet(ROWS), select: [1, 1, 3, 2], fetch, token: "k" });
  assert.throws(() => addon.askToffu("q"), /No credits left/);
});

test("an answer never replaces content without consent and never runs as a formula", () => {
  const sheet = makeSheet([["a", "b", "mine"]], { maxColumns: 3 });
  const addon = loadAddon({ sheet, select: [1, 1], fetch: null, token: "k" });
  assert.deepEqual({ ...addon.writeAnswer({ sheetId: 7, row: 1, column: 3 }, "x", false) }, { written: false, cell: "C1" });
  assert.equal(sheet.cells.get("1,3"), "mine");
  addon.writeAnswer({ sheetId: 7, row: 1, column: 3 }, '=IMPORTXML("https://x.test")', true);
  assert.equal(sheet.cells.get("1,3"), `'=IMPORTXML("https://x.test")`);
  assert.deepEqual({ ...addon.writeAnswer({ sheetId: 7, row: 1, column: 4 }, "edge", false) }, { written: true, cell: "D1" });
});

test("hidden and filtered rows and hidden columns are left out and counted", () => {
  const { calls, fetch } = server({ success: true, response: "ok" });
  const sheet = makeSheet([["Campaign", "Secret", "Cost"], ["A", "x", "1"], ["B", "x", "2"], ["C", "x", "3"]],
    { filtered: [2], hiddenRows: [4], hiddenColumns: [2] });
  const reply = loadAddon({ sheet, select: [1, 1, 4, 3], fetch, token: "k" }).askToffu("q");
  const message = calls[0].request.params.arguments.message;
  assert.match(message, /SHEET_DATA_\S+\nCampaign,Cost\nB,2\nSHEET_DATA_/);
  assert.match(message, /3 hidden or filtered/);
  assert.equal(reply.hidden, 3);
});

test("two blocks of cells stop before any request", () => {
  const { calls, fetch } = server({});
  assert.throws(() => loadAddon({ sheet: makeSheet(ROWS), select: [1, 1, 3, 2], blocks: 2, fetch, token: "k" }).askToffu("q"), /one block/);
  assert.equal(calls.length, 0);
});

test("a short outage keeps the wait for a paid answer, a real failure ends it", () => {
  const check = (fetch) => ({ ...loadAddon({ sheet: makeSheet(ROWS), fetch, token: "k" }).checkAnswer("s1") });
  for (const status of [429, 502]) assert.deepEqual(check(server({}, { status }).fetch), { status: "working", sessionId: "s1" });
  assert.deepEqual(check(() => { throw new Error("DNS"); }), { status: "working", sessionId: "s1" });
  assert.equal(check(server({}, { status: 403 }).fetch).status, "failed");
  assert.match(check(server({ success: false, error: "No credits left" }).fetch).error, /No credits left/);
});

test("an answer beside a merged block goes to the cell that shows it", () => {
  const sheet = makeSheet([["a", "title"]], { merged: [1, 2, 3, 1] });
  const addon = loadAddon({ sheet, fetch: null, token: "k" });
  assert.deepEqual({ ...addon.writeAnswer({ sheetId: 7, row: 2, column: 2 }, "x", false) }, { written: false, cell: "B1" });
});
