from collections.abc import Generator
from typing import Any

from dify_plugin import Tool
from dify_plugin.entities.tool import ToolInvokeMessage

from tools._common import run


class ListCampaignsTool(Tool):
    def _invoke(self, tool_parameters: dict[str, Any]) -> Generator[ToolInvokeMessage]:
        status = tool_parameters.get("status")
        yield from run(self, "list_campaigns", {
            "platform": tool_parameters.get("platform"),
            "account_id": tool_parameters.get("account_id"),
            "filters": {"status": status} if status else None,
        })
