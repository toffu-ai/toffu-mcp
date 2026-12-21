"""Minimal client for Toffu's hosted MCP server (streamable HTTP, JSON-RPC).

Each call opens a session (initialize), sends notifications/initialized, then
tools/call. The server answers with JSON or with a text/event-stream body;
both are read here.
"""
import json
from typing import Any

import requests

MCP_URL = "https://mcp.toffu.ai/mcp"  # fixed: the plugin talks to this host only
PROTOCOL_VERSION = "2025-06-18"
TIMEOUT = 110  # under the plugin's MAX_REQUEST_TIMEOUT of 120 s


class ToffuError(Exception):
    pass


def _parse(resp: requests.Response) -> dict | None:
    if resp.status_code == 202 or not resp.content:
        return None
    ctype = resp.headers.get("content-type", "")
    if "text/event-stream" in ctype:
        message = None
        for line in resp.text.splitlines():
            if line.startswith("data:"):
                data = line[5:].strip()
                if data:
                    parsed = json.loads(data)
                    if isinstance(parsed, dict) and ("result" in parsed or "error" in parsed):
                        message = parsed
        return message
    return resp.json()


class ToffuClient:
    def __init__(self, api_key: str):
        key = (api_key or "").strip()
        if key.lower().startswith("bearer "):
            key = key[7:].strip()
        if not key:
            raise ToffuError("Add your Toffu API key (Toffu > Integrations > API Key).")
        self.headers = {
            "Authorization": f"Bearer {key}",
            "Accept": "application/json, text/event-stream",
            "Content-Type": "application/json",
        }

    @classmethod
    def from_credentials(cls, credentials: dict[str, Any]) -> "ToffuClient":
        return cls(credentials.get("toffu_api_key", ""))

    def _post(self, payload: dict, headers: dict) -> requests.Response:
        resp = requests.post(MCP_URL, json=payload, headers=headers, timeout=TIMEOUT)
        if resp.status_code in (401, 403):
            raise ToffuError("Toffu rejected the API key. Create a new one in Toffu > Integrations > API Key.")
        if resp.status_code >= 400:
            raise ToffuError(f"Toffu MCP server answered HTTP {resp.status_code}.")
        return resp

    def _request(self, method: str, params: dict) -> dict:
        try:
            return self._exchange(method, params)
        except (requests.RequestException, ValueError) as e:
            raise ToffuError("Toffu MCP server is unreachable or sent an answer that could not be read.") from e

    def _exchange(self, method: str, params: dict) -> dict:
        headers = dict(self.headers)
        init = self._post({
            "jsonrpc": "2.0", "id": 1, "method": "initialize",
            "params": {"protocolVersion": PROTOCOL_VERSION, "capabilities": {},
                       "clientInfo": {"name": "toffu-dify-plugin", "version": "0.0.1"}},
        }, headers)
        session_id = init.headers.get("mcp-session-id")
        if session_id:
            headers["Mcp-Session-Id"] = session_id
        version = ((_parse(init) or {}).get("result") or {}).get("protocolVersion")
        if version:
            headers["MCP-Protocol-Version"] = version
        self._post({"jsonrpc": "2.0", "method": "notifications/initialized"}, headers)
        message = _parse(self._post({"jsonrpc": "2.0", "id": 2, "method": method, "params": params}, headers))
        if session_id:
            try:
                requests.delete(MCP_URL, headers=headers, timeout=10)
            except requests.RequestException:
                pass
        if not message:
            raise ToffuError("Toffu MCP server sent no answer.")
        if "error" in message:
            raise ToffuError(str(message["error"].get("message", message["error"])))
        return message["result"]

    def tool_names(self) -> list[str]:
        """Read-only key check: tools/list answers 401 for a bad key and runs nothing."""
        return [t.get("name") for t in self._request("tools/list", {}).get("tools", [])]

    def call_tool(self, name: str, arguments: dict[str, Any]) -> Any:
        args = {k: v for k, v in arguments.items() if v not in (None, "")}
        return _result(self._request("tools/call", {"name": name, "arguments": args}))


def _result(result: dict) -> Any:
    text = "".join(part.get("text", "") for part in result.get("content", []) if part.get("type") == "text")
    if result.get("isError"):
        raise ToffuError(text or "Toffu tool failed.")
    try:
        data = json.loads(text)
    except (TypeError, ValueError):
        return {"text": text}
    if isinstance(data, dict) and data.get("success") is False:
        reason = data.get("error") or data.get("result") or data.get("results")
        raise ToffuError(str(reason or "Toffu tool failed."))
    return data
