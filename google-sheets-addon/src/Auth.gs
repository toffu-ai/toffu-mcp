/**
 * Sign-in to Toffu: OAuth authorization code with PKCE, as a public client.
 * The person signs in on toffu.ai. The add-on never sees a password or a key.
 */
var TOFFU_HOST = 'https://mcp.toffu.ai';
var TOKENS_PROPERTY = 'TOFFU_TOKENS';     // user property: {access, refresh, expiresAt}
var CLIENT_PROPERTY = 'TOFFU_CLIENT_ID';  // script property: the same for every user, not a secret
var SIGN_IN_SECONDS = 3600; // the longest that a state token can live
var RENEW_BEFORE_MS = 5 * 60 * 1000;

/** A new sign-in link. Called from the sidebar, which shows it as a button. */
function getSignInUrl() {
  var attempt = Utilities.getUuid();
  var verifier = Utilities.getUuid() + Utilities.getUuid();
  // Per user, and gone when the link expires. Two open links do not break each other.
  CacheService.getUserCache().put('sign_in_' + attempt, verifier, SIGN_IN_SECONDS);
  // Apps Script checks that the person who returns is the one who started.
  var state = ScriptApp.newStateToken()
    .withMethod('authCallback')
    .withArgument('attempt', attempt)
    .withTimeout(SIGN_IN_SECONDS)
    .createToken();
  return TOFFU_HOST + '/oauth/authorize?' + form_({
    response_type: 'code',
    client_id: clientId_(),
    redirect_uri: redirectUri_(),
    scope: 'mcp',
    state: state,
    code_challenge: challenge_(verifier),
    code_challenge_method: 'S256',
    resource: TOFFU_HOST
  });
}

function isSignedIn() {
  return Boolean(tokens_());
}

function signOut() {
  withUserLock_(forgetSignIn_); // or a renewal in another panel saves the tokens again
  return getState();
}

/** Google opens this after the sign-in page. */
function authCallback(request) {
  var params = request.parameter || {};
  var cache = CacheService.getUserCache();
  var verifier = params.attempt ? cache.get('sign_in_' + params.attempt) : null;
  var message;
  if (params.error || !params.code) {
    message = 'Toffu is not connected. Close this tab and try again from the side panel.';
  } else if (!verifier || (params.iss && params.iss !== TOFFU_HOST)) {
    message = 'This sign-in link has expired. Close this tab and start again from the side panel.';
  } else {
    cache.remove('sign_in_' + params.attempt);
    try {
      var reply = tokenRequest_({
        grant_type: 'authorization_code',
        code: params.code,
        code_verifier: verifier,
        redirect_uri: redirectUri_(),
        client_id: clientId_()
      });
      withUserLock_(function () { saveTokens_(reply); }); // a renewal in a panel must not overwrite it
      message = 'Toffu is connected. Close this tab and go back to your spreadsheet.';
    } catch (e) {
      message = 'Toffu could not finish the sign-in. Close this tab and try again from the side panel.';
    }
  }
  return HtmlService.createHtmlOutput('<p style="font:15px Arial,sans-serif;margin:3em">' + message + '</p>').setTitle('Toffu');
}

/** A token that works now. Renews it first when it is about to end. */
function accessToken_() {
  var tokens = tokens_();
  if (!tokens) throw new Error('Sign in to Toffu first.');
  return works_(tokens) ? tokens.access : renewedToken_();
}

/** A new token. `refused` is one that Toffu did not accept, whatever its date says. */
function renewedToken_(refused) {
  // A refresh token works once: two panels must not use the same one.
  return withUserLock_(function () {
    var tokens = tokens_();
    if (!tokens) throw new Error('Sign in to Toffu first.');
    if (works_(tokens) && tokens.access !== refused) return tokens.access; // another panel renewed it
    var reply;
    try {
      reply = tokenRequest_({ grant_type: 'refresh_token', refresh_token: tokens.refresh, client_id: clientId_() });
    } catch (e) {
      if (e.temporary) throw e;
      forgetSignIn_(); // the panel then offers a new sign-in
      throw new Error('Your Toffu sign-in has ended. Sign in again.');
    }
    return saveTokens_(reply).access;
  });
}

function works_(tokens) {
  return tokens.expiresAt - Date.now() > RENEW_BEFORE_MS;
}

function withUserLock_(work) {
  var lock = LockService.getUserLock();
  if (!lock.tryLock(20000)) throw temporaryError_('Toffu is busy. Try again in a minute.');
  try {
    return work();
  } finally {
    lock.releaseLock();
  }
}

function forgetSignIn_() {
  PropertiesService.getUserProperties().deleteProperty(TOKENS_PROPERTY);
}

function tokens_() {
  var saved = PropertiesService.getUserProperties().getProperty(TOKENS_PROPERTY);
  return saved ? JSON.parse(saved) : null;
}

function saveTokens_(reply) {
  var tokens = {
    access: reply.access_token,
    refresh: reply.refresh_token,
    expiresAt: Date.now() + Number(reply.expires_in) * 1000
  };
  // User properties: only this user, only in this add-on.
  PropertiesService.getUserProperties().setProperty(TOKENS_PROPERTY, JSON.stringify(tokens));
  return tokens;
}

function tokenRequest_(fields) {
  var response;
  try {
    response = UrlFetchApp.fetch(TOFFU_HOST + '/oauth/token', {
      method: 'post', payload: fields, muteHttpExceptions: true, followRedirects: false
    });
  } catch (e) {
    throw temporaryError_('Could not reach Toffu. Try again in a minute.');
  }
  var status = response.getResponseCode();
  if (status === 200) return JSON.parse(response.getContentText());
  // Toffu refuses with 400 or 401. Anything else is the network or a proxy.
  if (status !== 400 && status !== 401) throw temporaryError_('Toffu could not answer (HTTP ' + status + '). Try again in a minute.');
  throw new Error('Toffu refused the sign-in (HTTP ' + status + ').');
}

/** The add-on's public client ID. Registered once, at the first sign-in. */
function clientId_() {
  var properties = PropertiesService.getScriptProperties();
  var id = properties.getProperty(CLIENT_PROPERTY);
  if (id) return id;
  // One client for all: a token renews only with the client that got it.
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) throw temporaryError_('Toffu is busy. Try again in a minute.');
  try {
    return properties.getProperty(CLIENT_PROPERTY) || register_(properties);
  } finally {
    lock.releaseLock();
  }
}

function register_(properties) {
  var response = UrlFetchApp.fetch(TOFFU_HOST + '/oauth/register', {
    method: 'post',
    contentType: 'application/json',
    payload: JSON.stringify({ client_name: 'Toffu spreadsheet add-on', redirect_uris: [redirectUri_()] }),
    muteHttpExceptions: true
  });
  if (response.getResponseCode() !== 201) throw new Error('Could not reach Toffu. Try again in a minute.');
  var id = JSON.parse(response.getContentText()).client_id;
  properties.setProperty(CLIENT_PROPERTY, id);
  return id;
}

function redirectUri_() {
  return 'https://script.google.com/macros/d/' + ScriptApp.getScriptId() + '/usercallback';
}

function challenge_(verifier) {
  var hash = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, verifier, Utilities.Charset.US_ASCII);
  return Utilities.base64EncodeWebSafe(hash).replace(/=+$/, '');
}

function form_(fields) {
  return Object.keys(fields).map(function (name) {
    return name + '=' + encodeURIComponent(fields[name]);
  }).join('&');
}
