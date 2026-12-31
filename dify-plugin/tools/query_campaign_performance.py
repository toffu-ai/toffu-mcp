from collections.abc import Generator
from typing import Any

from dify_plugin import Tool
from dify_plugin.entities.tool import ToolInvokeMessage

from tools._common import csv, run


class QueryCampaignPerformanceTool(Tool):
    def _invoke(self, tool_parameters: dict[str, Any]) -> Generator[ToolInvokeMessage]:
        yield from run(self, "query_campaign_performance", {
            "start_date": tool_parameters.get("start_date"),
            "end_date": tool_parameters.get("end_date"),
            "platforms": csv(tool_parameters.get("platforms")),
            "conversion_events": csv(tool_parameters.get("conversion_events")),
            "level": tool_parameters.get("level") or "campaign",
            "time_increment": tool_parameters.get("time_increment") or "all_days",
        })
