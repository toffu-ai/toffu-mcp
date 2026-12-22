# Privacy

This plugin sends requests only to Toffu's MCP server at `https://mcp.toffu.ai`.

- What it sends: your Toffu API key (as a Bearer header) and the parameters of
  each tool call (platform, account and campaign ids, dates, the fields of a
  proposed change).
- What comes back: data from your own connected ad accounts (campaign names,
  ids, spend and results) and the account rules you set in Toffu.
- The plugin itself stores nothing and logs nothing. Dify stores the API key as
  an encrypted credential.
- Toffu processes the requests under its privacy policy:
  https://toffu.ai/privacy. Toffu reads and changes ad accounts only through
  the connections you made in Toffu, and a change runs only after Apply Change.

Contact: support@toffu.ai
