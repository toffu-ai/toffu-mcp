/**
 * Calls to Toffu's hosted MCP server (streamable HTTP, stateless).
 * The user's access token goes only to this host, and never to the sidebar.
 */
var MCP_URL = 'https://mcp.toffu.ai/mcp';
var NO_HELP_KEY = 'renewal_did_not_help';

/** An error that can go away by itself: the network, a restart, too many requests. */
function temporaryError_(text) {
  var error = new Error(text);
  error.temporary = true;
  return error;
}

/**
 * Runs one MCP method and returns its `result`. Throws an Error the user can read.
 * Toffu also answers 401 when it cannot check a good token for a moment. So a 401
 * renews the token and asks again, and only a refused renewal ends the sign-in.
 * It answers 401 for a user whose admin blocks AI apps too: there a renewal works
 * but does not help, so the next one waits.
 */
function mcpRequest_(method, params, renewed) {
  var token = renewed || accessToken_();
  var id = Utilities.getUuid();
  var response;
  try {
    response = UrlFetchApp.fetch(MCP_URL, {
      method: 'post',
      contentType: 'application/json',
      headers: {
        Authorization: 'Bearer ' + token,
        Accept: 'application/json, text/event-stream',
        // Cells can hold text that other people wrote. With this header the
        // server refuses every change for the whole run, whatever the text says.
        'X-Toffu-Read-Only': '1'
      },
      payload: JSON.stringify({ jsonrpc: '2.0', id: id, method: method, params: params }),
      muteHttpExceptions: true,
      followRedirects: false
    });
  } catch (e) {
    throw temporaryError_('Could not reach Toffu. Try again in a minute.');
  }
  var status = response.getResponseCode();
  if (status === 401) {
    var cache = CacheService.getUserCache();
    if (!renewed && !cache.get(NO_HELP_KEY)) return mcpRequest_(method, params, renewedToken_(token));
    if (renewed) cache.put(NO_HELP_KEY, '1', 300);
    throw temporaryError_('Toffu did not accept your sign-in. Try again in a few minutes. '
      + 'If it still fails, ask your Toffu admin whether AI apps are blocked for you.');
  }
  if (status !== 200) {
    var text = 'Toffu could not answer (HTTP ' + status + '). Try again in a minute.';
    throw status === 429 || status >= 500 ? temporaryError_(text) : new Error(text);
  }
  var message = findMcpReply_(response.getContentText(), id);
  if (!message) throw temporaryError_('Toffu sent an answer that this add-on cannot read. Try again.');
  if (message.error) throw new Error(message.error.message || 'Toffu refused the request.');
  return message.result;
}

/** The JSON-RPC reply to request `id`, from a plain JSON body or an event stream. */
function findMcpReply_(body, id) {
  var candidates = [body];
  body.split(/\r?\n\r?\n/).forEach(function (event) {
    var data = event.split(/\r?\n/)
      .filter(function (line) { return line.indexOf('data:') === 0; })
      .map(function (line) { return line.slice(5).replace(/^ /, ''); })
      .join('\n');
    if (data) candidates.push(data);
  });
  for (var i = 0; i < candidates.length; i++) {
    try {
      var message = JSON.parse(candidates[i]);
      if (message && message.id === id && (message.result || message.error)) return message;
    } catch (e) { /* not JSON: the next candidate */ }
  }
  return null;
}

/** Calls a Toffu tool and returns the object in its text result. */
function callToffuTool_(name, args) {
  var result = mcpRequest_('tools/call', { name: name, arguments: args });
  var text = (result.content || [])
    .filter(function (block) { return block.type === 'text'; })
    .map(function (block) { return block.text; })
    .join('\n');
  if (result.isError) throw new Error(text || 'Toffu could not run this request.');
  var data;
  try { data = JSON.parse(text); } catch (e) { data = null; }
  if (!data || typeof data !== 'object') return { success: true, response: text };
  if (data.success === false) throw new Error(data.error || 'Toffu could not answer this question.');
  return data;
}
