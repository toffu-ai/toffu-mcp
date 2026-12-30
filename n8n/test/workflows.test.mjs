// Checks the exported n8n workflows: n8n's template rules, and the code in the Code nodes.
// Run: node --test n8n/test/workflows.test.mjs
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';

const dir = new URL('../workflows/', import.meta.url);
const files = readdirSync(dir).filter((f) => f.endsWith('.json'));
const load = (f) => JSON.parse(readFileSync(new URL(f, dir), 'utf8'));

function runCode(file, node, reply, { settings = {}, runIndex = 0 } = {}) {
  const { jsCode } = load(file).nodes.find((n) => n.name === node).parameters;
  const $input = { first: () => ({ json: { content: [{ type: 'text', text: reply }] } }) };
  const $ = () => ({ first: () => ({ json: settings }) });
  return new Function('$input', '$', '$runIndex', jsCode)($input, $, runIndex);
}

for (const f of files) {
  test(`${f}: holds no credential, id or pinned data, and only known tools`, () => {
    const wf = load(f);
    assert.deepEqual(wf.pinData, {});
    for (const n of wf.nodes) assert.equal(n.credentials, undefined, n.name);
    const read = new Set(['query_campaign_performance', 'send_message', 'get_task_result']);
    for (const n of wf.nodes.filter((x) => x.type.includes('mcpClient'))) {
      assert.equal(n.parameters.endpointUrl, 'https://mcp.toffu.ai/mcp');
      assert.equal(n.parameters.authentication, 'mcpOAuth2Api');
      for (const t of n.parameters.includeTools ?? [n.parameters.tool.value]) assert.ok(read.has(t), t);
    }
  });

  test(`${f}: every connection joins two nodes that exist`, () => {
    const wf = load(f);
    const names = new Set(wf.nodes.map((n) => n.name));
    for (const [from, kinds] of Object.entries(wf.connections)) {
      assert.ok(names.has(from), from);
      for (const c of Object.values(kinds).flat(2)) assert.ok(names.has(c.node), c.node);
    }
  });

  test(`${f}: the overview note follows n8n's note rules`, () => {
    const note = load(f).nodes.find((n) => n.name === 'Overview').parameters.content;
    const words = note.split(/\s+/).length;
    assert.ok(words >= 100 && words <= 300, `${words} words`);
    assert.match(note, /### How it works/);
    assert.match(note, /### Setup/);
  });
}

const SPEND = 'daily-spend-alert.json';
const settings = { risePercent: 50, dropPercent: 50, minDailySpend: 10 };
const days = ['01', '02', '03', '04', '05', '06', '07', '08'].map((d) => `2030-01-${d}`);
const rows = (platform, before, yesterday, currency = 'USD') =>
  days.map((d, i) => ({ platform, currency, date_start: d, spend: i === 7 ? yesterday : before }));
const spend = (r, extra = {}) =>
  runCode(SPEND, 'Find unusual spend',
    { success: true, date_range: { start: days[0], end: days[7] }, rows: r, failures: [], ...extra }, { settings });

test('spend alert: a jump and a stop are reported', () => {
  const [{ json }] = spend([...rows('google_ads', 100, 160), ...rows('meta_ads', 40, 0)]);
  assert.match(json.alert, /google_ads\*: 160\.00 USD yesterday, up 60% \(7-day average 100\.00 USD\)/);
  assert.match(json.alert, /meta_ads\*: 0\.00 USD yesterday, down 100%/);
});
test('spend alert: ads that stopped have no row for yesterday and are still reported', () => {
  assert.match(spend(rows('meta_ads', 40, 0).slice(0, 7))[0].json.alert, /down 100%/);
});
test('spend alert: a normal day and small amounts send nothing', () => {
  assert.deepEqual(spend([...rows('google_ads', 100, 120), ...rows('tiktok_ads', 1, 5)]), []);
  assert.deepEqual(spend([]), []);
});
test('spend alert: campaigns of one platform are added, currencies are not', () => {
  assert.deepEqual(spend([...rows('google_ads', 50, 100), ...rows('google_ads', 50, 0)]), []);
  const { alert } = spend([...rows('google_ads', 100, 100), ...rows('google_ads', 100, 300, 'EUR')])[0].json;
  assert.match(alert, /300\.00 EUR/);
  assert.doesNotMatch(alert, /USD/);
});
test('spend alert: first spend after a week of none', () => {
  assert.match(spend(rows('x', 0, 30))[0].json.alert, /30\.00 USD yesterday, new spend/);
});
test('spend alert: a platform that could not be read is in the alert', () => {
  const [{ json }] = spend([], { failures: [{ platform: 'meta_ads', reason: 'reconnect' }] });
  assert.match(json.alert, /meta_ads\* could not be read: reconnect/);
});
test('spend alert: when no platform could be read, the reason still goes to Slack', () => {
  const [{ json }] = spend([], { success: false, date_range: undefined, error: 'No supported ad platforms connected for this query',
    failures: [{ platform: 'google_ads', error: 'reconnect' }] });
  assert.match(json.alert, /google_ads\* could not be read: reconnect/);
});
test('spend alert: a cut table is reported as not checked, never as a stop', () => {
  const [{ json }] = spend(rows('google_ads', 100, 0).slice(0, 7), {
    note: '640 rows total; showing first 500 chronologically; narrow the date range or platforms for the rest',
    failures: [{ platform: 'meta_ads', error: 'reconnect' }] });
  assert.match(json.alert, /meta_ads\* could not be read: reconnect/);
  assert.match(json.alert, /not compared: there are too many campaigns/);
  assert.doesNotMatch(json.alert, /down/);
});
test('spend alert: an account that failed inside a platform is in the alert', () => {
  const note = '1 of 2 accounts merged (111); failed: 222: no permission';
  const [{ json }] = spend(rows('google_ads', 100, 100), { computed_from: { google_ads: note } });
  assert.match(json.alert, /google_ads\*: some accounts could not be read .*222: no permission/);
  assert.deepEqual(spend(rows('google_ads', 100, 100), { computed_from: { google_ads: '2 of 2 accounts merged (1, 2)' } }), []);
});
test('spend alert: a named platform that is not connected is in the alert', () => {
  assert.match(spend([], { skipped_platforms: ['tiktok_ads'] })[0].json.alert, /tiktok_ads\* was not read/);
});
test('spend alert: a platform without a currency shows the amount alone', () => {
  assert.doesNotMatch(spend(rows('kway', 100, 300, null))[0].json.alert, /null/);
});
test('spend alert: a failed call stops the workflow', () => {
  assert.throws(() => runCode(SPEND, 'Find unusual spend', { success: false, error: 'no access' }, { settings }), /no access/);
  assert.throws(() => runCode(SPEND, 'Find unusual spend', 'Bad gateway', { settings }), /Bad gateway/);
});

const TERMS = 'wasted-search-terms.json';
const answer = (reply, runIndex) => runCode(TERMS, 'Read the answer', reply, { runIndex });

test('search terms: a finished answer goes on, a running one waits', () => {
  assert.deepEqual(answer({ success: true, response: 'list', session_id: 's' }),
    [{ json: { working: false, sessionId: 's', report: 'list' } }]);
  assert.equal(answer({ success: true, status: 'working', response: 'busy', session_id: 's' })[0].json.working, true);
});
test('search terms: an error, an empty answer and a run over 20 minutes stop the workflow', () => {
  assert.throws(() => answer({ success: false, error: 'out of credits' }), /out of credits/);
  assert.throws(() => answer({ success: true, response: ' ' }), /empty answer/);
  assert.throws(() => answer({ success: true, response: 'Not run: this prompt repeats' }), /Not run/);
  assert.throws(() => answer('<html>'), /cannot read/);
  assert.throws(() => answer({ success: true, status: 'working', session_id: 's' }, 40), /20 minutes/);
});
