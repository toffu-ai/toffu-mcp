"""Offline checks of the MCP client: SSE and JSON answers, tool errors, bad keys."""
import json
import sys
from pathlib import Path

import pytest
import requests

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import toffu_client  # noqa: E402
from toffu_client import ToffuClient, ToffuError  # noqa: E402


class FakeResp:
    def __init__(self, status=200, body=None, ctype="application/json", headers=None):
        self.status_code = status
        self.headers = {"content-type": ctype, **(headers or {})}
        self.text = body if isinstance(body, str) else json.dumps(body) if body is not None else ""
        self.content = self.text.encode()

    def json(self):
        return json.loads(self.text)


def sse(message):
    return f"event: message\ndata: {json.dumps(message)}\n\n"


def run(monkeypatch, tool_answer, ctype="text/event-stream", init_status=200):
    calls = []

    def post(url, json=None, headers=None, timeout=None):
        calls.append((json, dict(headers)))
        if json["method"] == "initialize":
            return FakeResp(init_status, sse({"jsonrpc": "2.0", "id": 1, "result": {"protocolVersion": "2025-06-18"}}),
                            "text/event-stream", {"mcp-session-id": "s1"})
        if json["method"] == "notifications/initialized":
            return FakeResp(202)
        body = sse(tool_answer) if ctype == "text/event-stream" else tool_answer
        return FakeResp(200, body, ctype)

    monkeypatch.setattr(toffu_client.requests, "post", post)
    monkeypatch.setattr(toffu_client.requests, "delete", lambda *a, **k: FakeResp(200))
    return calls


def tool_result(payload, is_error=False):
    return {"jsonrpc": "2.0", "id": 2,
            "result": {"content": [{"type": "text", "text": json.dumps(payload)}], "isError": is_error}}


def test_call_tool_reads_sse_and_sends_session(monkeypatch):
    calls = run(monkeypatch, tool_result({"rows": [{"spend": 10}]}))
    data = ToffuClient("Bearer toffu_x").call_tool("list_campaigns", {"platform": "google_ads", "account_id": None})
    assert data == {"rows": [{"spend": 10}]}
    body, headers = calls[-1]
    assert body["params"] == {"name": "list_campaigns", "arguments": {"platform": "google_ads"}}
    assert headers["Authorization"] == "Bearer toffu_x"
    assert headers["Mcp-Session-Id"] == "s1"


def test_call_tool_reads_plain_json(monkeypatch):
    run(monkeypatch, tool_result({"ok": 1}), ctype="application/json")
    assert ToffuClient("k").call_tool("get_account_context", {}) == {"ok": 1}


def test_tool_failure_raises(monkeypatch):
    run(monkeypatch, tool_result({"success": False, "error": "writes are off"}))
    with pytest.raises(ToffuError, match="writes are off"):
        ToffuClient("k").call_tool("propose_update_campaign", {})


def test_failed_apply_shows_platform_reason(monkeypatch):
    # A failed apply answers with "result", not "error" (Toffu's raw-write apply path).
    run(monkeypatch, tool_result({"success": False, "status": "failed", "result": "Budget below minimum"}))
    with pytest.raises(ToffuError, match="Budget below minimum"):
        ToffuClient("k").call_tool("apply_change", {"proposal_id": "p1"})


def test_unreadable_answer_raises_toffu_error(monkeypatch):
    run(monkeypatch, "{not json}", ctype="application/json")
    with pytest.raises(ToffuError, match="could not be read"):
        ToffuClient("k").call_tool("get_account_context", {})


def test_network_error_raises_toffu_error(monkeypatch):
    def post(*a, **k):
        raise requests.ConnectionError("down")
    monkeypatch.setattr(toffu_client.requests, "post", post)
    with pytest.raises(ToffuError, match="unreachable"):
        ToffuClient("k").tool_names()


def test_bad_key_raises(monkeypatch):
    run(monkeypatch, tool_result({}), init_status=401)
    with pytest.raises(ToffuError, match="rejected the API key"):
        ToffuClient("k").tool_names()


def test_empty_key_refused():
    with pytest.raises(ToffuError):
        ToffuClient("  ")


def test_each_tool_file_has_one_tool_subclass():
    """Dify loads a tool file by its single Tool subclass; two in one file fail to load."""
    from dify_plugin import Tool
    from dify_plugin.core.utils.class_loader import load_single_subclass_from_source

    root = Path(__file__).resolve().parents[1]
    for path in sorted((root / "tools").glob("[!_]*.py")):
        cls = load_single_subclass_from_source(module_name=f"tools.{path.stem}", script_path=str(path),
                                               parent_type=Tool)
        assert cls.__name__.endswith("Tool")
