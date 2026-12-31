from collections.abc import Generator
from typing import Any

from dify_plugin import Tool
from dify_plugin.entities.tool import ToolInvokeMessage

from tools._common import json_object, run


class ProposeCampaignUpdateTool(Tool):
    def _invoke(self, tool_parameters: dict[str, Any]) -> Generator[ToolInvokeMessage]:
        yield from run(self, "propose_update_campaign", {
            "platform": tool_parameters.get("platform"),
            "entity_id": tool_parameters.get("campaign_id"),
            "fields": json_object(tool_parameters.get("fields"), "fields") or {},
            "account_id": tool_parameters.get("account_id"),
        })
