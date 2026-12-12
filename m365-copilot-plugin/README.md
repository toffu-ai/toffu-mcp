# Toffu for Microsoft 365 Copilot

The Toffu remote MCP server as a Microsoft 365 Copilot plugin (Teams app
manifest 1.31, one `agentConnectors` entry). It targets the Microsoft 365 and
Copilot program in Partner Center (Microsoft Marketplace).

```
appPackage/
  manifest.json   # app manifest with the remote MCP connector
  color.png       # 192x192
  outline.png     # 32x32, white on transparent
```

## Auth

`https://mcp.toffu.ai/mcp` answers an unauthenticated call with `401` and
`WWW-Authenticate: Bearer resource_metadata=...` (RFC 9728). The authorization
server (`/.well-known/oauth-authorization-server`) publishes an RFC 7591
`registration_endpoint`, `authorization_code` + `refresh_token`, PKCE `S256`,
and public clients (`token_endpoint_auth_method: none`).

Microsoft's MCP rules for plugins (learn.microsoft.com/plugins/configure-plugin-mcp-servers):

| Rule | Toffu |
| --- | --- |
| HTTPS endpoint, TLS 1.2+ | yes |
| Answers MCP `initialize` and `tools/list` | yes, after sign-in |
| Dynamic Client Registration needs an RFC 7591 endpoint that returns the registration and supports refresh | yes (`/oauth/register`, refresh tokens) |
| OAuth redirect `https://teams.microsoft.com/api/platform/v1.0/oAuthRedirect` | accepted: any `https` redirect is allowed at registration |
| No secret in the manifest | none: the manifest holds no `authorization` block |

The connector has no `authorization` node, so Copilot discovers OAuth and
registers itself with DCR (WIQD's guidance: `--auth-type dcr` writes no
authorization node). If certification asks for an explicit block, register a
DCR configuration in the Teams Developer Portal (Tools > OAuth client
registration) and add
`"authorization": {"type": "DynamicClientRegistration", "referenceId": "<id>"}`.
Static OAuth (`OAuthPluginVault`) would need a client secret, which this server
does not issue.

## Build and validate

WIQD (`@microsoft/wiqd`, 1.4.0) runs only after a person accepts its EULA
(`wiqd eula accept wiqd`). Then:

```bash
wiqd plugin validate --mode source --path . --env local
wiqd plugin package --offline --path . --output ./toffu-copilot-plugin.zip
wiqd plugin validate --mode package --package-file ./toffu-copilot-plugin.zip
```

The manifest passes the published v1.31 JSON schema. Package-mode validation
uploads the ZIP and needs a Microsoft 365 sign-in.

## Listing text

- Offer name: Toffu
- Short description (80 max): `Read and manage Google, Meta, LinkedIn and Microsoft Ads in Copilot.`
- Description: the `description.full` text in `manifest.json`.
- Categories: Marketing, Analytics
- Privacy: https://toffu.ai/privacy
- Terms: https://toffu.ai/terms
- Support: https://toffu.ai/support
- Website: https://toffu.ai/agents
- Separate purchase: yes, Toffu plans are bought on toffu.ai. No purchase inside Copilot.

## Certification notes (notes to reviewer)

```
Toffu is a remote MCP server for ad accounts. Sign in with this review account,
which is already connected to a test ad account. No ad account of your own is
needed, and no integration needs to be connected.

Email: or+chatgpt-review@toffu.ai
Password: 

After sign-in, try:
1. "List my campaigns"
2. "How did my campaigns do in the last 7 days?"
3. "Propose a 10% budget increase for my top campaign"
   (a change is only a preview until you confirm it)
```

## Release notes

`First release: the Toffu MCP server for ad account performance, health and confirmed changes.`
