import { isSdkCallAllowed } from "@/core/events/sdk-calls";
import { sendMessage } from "@/helper";
import { Any } from "@/types/any.type";
import { SdkMessageEvent } from "@/types/handler/sdk.type";
import { getExtensionURL } from "@/utils/browser.util";

function isSwashOrigin(origin: string): boolean {
  try {
    const { protocol, hostname } = new URL(origin);
    return (
      protocol === "https:" &&
      (hostname === "swashapp.io" || hostname.endsWith(".swashapp.io"))
    );
  } catch {
    return false;
  }
}

const SdkScript = (function () {
  const init = () => {
    if (!isSwashOrigin(window.location.origin)) return;
    embed("core/scripts/inpage/sdk.script.js");
    addMessageHandler();
  };

  const sendResponse = (event: SdkMessageEvent, data: Any) => {
    (event.source as Window)?.postMessage(
      { __fromCS: true, func: `${event.data.func}Resp`, response: data },
      event.origin,
    );
  };

  const embed = (path: string) => {
    const url = getExtensionURL(path);
    const script = document.createElement("script");
    script.setAttribute("type", "text/javascript");
    script.setAttribute("src", url);
    document.documentElement.appendChild(script);
  };

  const addMessageHandler = () => {
    window.addEventListener("message", async (event: Any) => {
      if (event.source !== window || !isSwashOrigin(event.origin)) return;
      if (!event.data || event.data.__fromCS) return;
      if (
        typeof event.data.obj !== "string" ||
        typeof event.data.func !== "string" ||
        !Array.isArray(event.data.params)
      ) {
        return;
      }
      // Any script on the page can post here; forward only SDK calls.
      if (!isSdkCallAllowed(event.data)) {
        sendResponse(event, { error: "Not allowed" });
        return;
      }

      try {
        const data = await sendMessage(event.data);
        sendResponse(event, data);
      } catch (error: Any) {
        sendResponse(event, {
          error: error.message || "Something unexpected happened",
        });
      }
    });
  };

  return {
    init,
  };
})();

if (!(window as Any).SwashSDKScript) {
  (window as Any).SwashSDKScript = true;

  SdkScript.init();
}
