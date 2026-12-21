from typing import Any

from dify_plugin import ToolProvider
from dify_plugin.errors.tool import ToolProviderCredentialValidationError

from toffu_client import ToffuClient, ToffuError


class ToffuProvider(ToolProvider):
    def _validate_credentials(self, credentials: dict[str, Any]) -> None:
        """One read-only call: tools/list. A bad key gets 401; no tool runs and nothing is billed."""
        try:
            ToffuClient.from_credentials(credentials).tool_names()
        except ToffuError as err:
            raise ToolProviderCredentialValidationError(str(err)) from None
        except Exception as err:  # noqa: BLE001
            raise ToolProviderCredentialValidationError(
                f"Could not validate the Toffu API key ({type(err).__name__})."
            ) from None
