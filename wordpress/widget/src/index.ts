import { ChatWidget } from "./ui.js";
import type { ChatWtpConfig } from "./types.js";

declare global {
  interface Window {
    ChatWtp: {
      init: (config: ChatWtpConfig, mount?: HTMLElement) => void;
    };
    chatWtpConfig?: ChatWtpConfig;
  }
}

function init(config: ChatWtpConfig, mount?: HTMLElement): void {
  new ChatWidget(config, mount);
}

window.ChatWtp = { init };

if (typeof document !== "undefined") {
  document.addEventListener("DOMContentLoaded", () => {
    if (window.chatWtpConfig?.apiUrl) {
      init(window.chatWtpConfig);
    }
  });
}

export { init };
