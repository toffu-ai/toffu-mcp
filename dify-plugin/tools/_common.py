import json
from collections.abc import Generator
from typing import Any

from dify_plugin import Tool
from dify_plugin.entities.tool import ToolInvokeMessage

from toffu_client import ToffuClient, ToffuError


def csv(value: Any) -> list[str] | None:
    if not value:
        return None
    items = [part.strip() for part in str(value).split(",") if part.strip()]
    return items or None


def json_object(value: Any, name: str) -> dict | None:
    if value in (None, ""):
        return None
    if isinstance(value, dict):
        return value
    try:
        parsed = json.loads(value)
    except (TypeError, ValueError):
        raise ToffuError(f"{name} must be a JSON object, for example {{\"status\": \"PAUSED\"}}.") from None
    if not isinstance(parsed, dict):
        raise ToffuError(f"{name} must be a JSON object.")
    return parsed


def run(tool: Tool, mcp_tool: str, arguments: dict[str, Any]) -> Generator[ToolInvokeMessage]:
    """Runs one tool on Toffu's MCP server and returns its JSON.

    A plain function, not a Tool base class: Dify loads each tool file by its
    single Tool subclass, and a shared base imported there would be a second one.
    """
    data = ToffuClient.from_credentials(tool.runtime.credentials).call_tool(mcp_tool, arguments)
    yield tool.create_json_message(data if isinstance(data, dict) else {"result": data})
    yield tool.create_text_message(json.dumps(data, ensure_ascii=False, default=str))
