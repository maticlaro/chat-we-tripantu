import { ApiClient } from "./api-client.js";
import type { ChatMessage, ChatWtpConfig } from "./types.js";

type Tab = "faq" | "assistant";

const CSS = `
.chat-wtp-root{font-family:system-ui,-apple-system,sans-serif;font-size:14px;line-height:1.5;z-index:99999}
.chat-wtp-toggle{position:fixed;bottom:24px;right:24px;width:56px;height:56px;border-radius:50%;border:none;background:#2563eb;color:#fff;font-size:24px;cursor:pointer;box-shadow:0 4px 12px rgba(0,0,0,.2)}
.chat-wtp-toggle:hover{background:#1d4ed8}
.chat-wtp-panel{position:fixed;bottom:92px;right:24px;width:360px;max-width:calc(100vw - 48px);height:520px;max-height:calc(100vh - 120px);background:#fff;border-radius:12px;box-shadow:0 8px 32px rgba(0,0,0,.15);display:flex;flex-direction:column;overflow:hidden}
.chat-wtp-panel[hidden]{display:none}
.chat-wtp-header{padding:16px;background:#2563eb;color:#fff;font-weight:600;display:flex;justify-content:space-between;align-items:center}
.chat-wtp-close{background:none;border:none;color:#fff;font-size:20px;cursor:pointer;line-height:1;padding:0 4px}
.chat-wtp-tabs{display:flex;border-bottom:1px solid #e5e7eb}
.chat-wtp-tab{flex:1;padding:10px;border:none;background:#f9fafb;cursor:pointer;font-size:13px;font-weight:500;color:#6b7280}
.chat-wtp-tab.active{background:#fff;color:#2563eb;border-bottom:2px solid #2563eb}
.chat-wtp-body{flex:1;overflow-y:auto;padding:16px;display:flex;flex-direction:column;gap:12px}
.chat-wtp-chips{display:flex;flex-wrap:wrap;gap:8px}
.chat-wtp-chip{padding:8px 12px;border:1px solid #d1d5db;border-radius:20px;background:#f9fafb;cursor:pointer;font-size:13px;text-align:left}
.chat-wtp-chip:hover{border-color:#2563eb;color:#2563eb;background:#eff6ff}
.chat-wtp-msg{padding:10px 14px;border-radius:12px;max-width:85%;word-wrap:break-word;white-space:pre-wrap}
.chat-wtp-msg.user{align-self:flex-end;background:#2563eb;color:#fff}
.chat-wtp-msg.bot{align-self:flex-start;background:#f3f4f6;color:#111827}
.chat-wtp-msg.error{align-self:flex-start;background:#fef2f2;color:#991b1b;border:1px solid #fecaca}
.chat-wtp-input-row{display:flex;gap:8px;padding:12px;border-top:1px solid #e5e7eb}
.chat-wtp-input{flex:1;padding:10px 12px;border:1px solid #d1d5db;border-radius:8px;font-size:14px;outline:none}
.chat-wtp-input:focus{border-color:#2563eb}
.chat-wtp-send{padding:10px 16px;border:none;border-radius:8px;background:#2563eb;color:#fff;cursor:pointer;font-size:14px}
.chat-wtp-send:disabled{background:#93c5fd;cursor:not-allowed}
.chat-wtp-loading{color:#6b7280;font-size:13px;font-style:italic}
.chat-wtp-empty{color:#9ca3af;font-size:13px;text-align:center;margin-top:24px}
`;

export class ChatWidget {
  private readonly api: ApiClient;
  private readonly root: HTMLElement;
  private readonly panel: HTMLElement;
  private readonly body: HTMLElement;
  private readonly inputRow: HTMLElement;
  private readonly input: HTMLInputElement;
  private readonly sendBtn: HTMLButtonElement;
  private readonly chipsContainer: HTMLElement;
  private readonly messagesContainer: HTMLElement;
  private activeTab: Tab = "faq";
  private messages: ChatMessage[] = [];
  private streaming = false;

  constructor(config: ChatWtpConfig, mount?: HTMLElement) {
    this.api = new ApiClient(config.apiUrl);
    this.root = mount ?? document.body;

    const style = document.createElement("style");
    style.textContent = CSS;
    this.root.appendChild(style);

    const toggle = document.createElement("button");
    toggle.className = "chat-wtp-toggle";
    toggle.type = "button";
    toggle.setAttribute("aria-label", "Abrir chat");
    toggle.textContent = "💬";

    this.panel = document.createElement("div");
    this.panel.className = "chat-wtp-panel";
    this.panel.hidden = true;
    this.panel.innerHTML = `
      <div class="chat-wtp-header">
        <span>Asistente</span>
        <button type="button" class="chat-wtp-close" aria-label="Cerrar">×</button>
      </div>
      <div class="chat-wtp-tabs">
        <button type="button" class="chat-wtp-tab active" data-tab="faq">Preguntas frecuentes</button>
        <button type="button" class="chat-wtp-tab" data-tab="assistant">Asistente IA</button>
      </div>
      <div class="chat-wtp-body"></div>
      <div class="chat-wtp-input-row" hidden>
        <input class="chat-wtp-input" type="text" placeholder="Escribe tu pregunta..." />
        <button type="button" class="chat-wtp-send">Enviar</button>
      </div>
    `;

    this.root.appendChild(toggle);
    this.root.appendChild(this.panel);

    this.body = this.panel.querySelector(".chat-wtp-body")!;
    this.inputRow = this.panel.querySelector(".chat-wtp-input-row")!;
    this.input = this.panel.querySelector(".chat-wtp-input")!;
    this.sendBtn = this.panel.querySelector(".chat-wtp-send")!;

    this.chipsContainer = document.createElement("div");
    this.chipsContainer.className = "chat-wtp-chips";
    this.messagesContainer = document.createElement("div");
    this.messagesContainer.style.display = "flex";
    this.messagesContainer.style.flexDirection = "column";
    this.messagesContainer.style.gap = "12px";
    this.messagesContainer.style.flex = "1";

    toggle.addEventListener("click", () => {
      this.panel.hidden = !this.panel.hidden;
      if (!this.panel.hidden) this.loadFaq();
    });

    this.panel.querySelector(".chat-wtp-close")!.addEventListener("click", () => {
      this.panel.hidden = true;
    });

    this.panel.querySelectorAll(".chat-wtp-tab").forEach((tab) => {
      tab.addEventListener("click", () => {
        const tabName = (tab as HTMLElement).dataset.tab as Tab;
        this.switchTab(tabName);
      });
    });

    this.sendBtn.addEventListener("click", () => void this.sendMessage());
    this.input.addEventListener("keydown", (e) => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        void this.sendMessage();
      }
    });
  }

  private switchTab(tab: Tab): void {
    this.activeTab = tab;
    this.panel.querySelectorAll(".chat-wtp-tab").forEach((el) => {
      el.classList.toggle("active", (el as HTMLElement).dataset.tab === tab);
    });
    this.inputRow.hidden = tab !== "assistant";
    this.renderBody();
  }

  private renderBody(): void {
    this.body.innerHTML = "";
    if (this.activeTab === "faq") {
      this.body.appendChild(this.chipsContainer);
    } else {
      if (this.messages.length === 0) {
        const empty = document.createElement("p");
        empty.className = "chat-wtp-empty";
        empty.textContent = "Pregúntame lo que necesites.";
        this.body.appendChild(empty);
      }
      this.body.appendChild(this.messagesContainer);
    }
  }

  private appendMessage(role: "user" | "assistant", content: string, extraClass = ""): HTMLElement {
    const el = document.createElement("div");
    el.className = `chat-wtp-msg ${role === "user" ? "user" : "bot"} ${extraClass}`.trim();
    el.textContent = content;
    this.messagesContainer.appendChild(el);
    this.body.scrollTop = this.body.scrollHeight;
    return el;
  }

  private async loadFaq(): Promise<void> {
    if (this.chipsContainer.childElementCount > 0) return;
    try {
      const items = await this.api.fetchFaq();
      this.chipsContainer.innerHTML = "";
      for (const item of items) {
        const chip = document.createElement("button");
        chip.type = "button";
        chip.className = "chat-wtp-chip";
        chip.textContent = item.question;
        chip.addEventListener("click", () => void this.selectFaq(item.id, item.question));
        this.chipsContainer.appendChild(chip);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Error al cargar FAQ";
      const error = document.createElement("p");
      error.className = "chat-wtp-loading";
      error.textContent = msg;
      this.chipsContainer.appendChild(error);
    }
  }

  private async selectFaq(id: string, question: string): Promise<void> {
    const loading = document.createElement("p");
    loading.className = "chat-wtp-loading";
    loading.textContent = "Cargando respuesta...";
    this.body.appendChild(loading);

    try {
      const answer = await this.api.fetchFaqAnswer(id);
      loading.remove();
      const q = document.createElement("div");
      q.className = "chat-wtp-msg user";
      q.textContent = question;
      const a = document.createElement("div");
      a.className = "chat-wtp-msg bot";
      a.textContent = answer.answer;
      this.body.appendChild(q);
      this.body.appendChild(a);
      this.body.scrollTop = this.body.scrollHeight;
    } catch (err) {
      loading.textContent = err instanceof Error ? err.message : "Error";
    }
  }

  private async sendMessage(): Promise<void> {
    const text = this.input.value.trim();
    if (!text || this.streaming) return;

    this.input.value = "";
    this.messages.push({ role: "user", content: text });
    this.renderBody();
    this.appendMessage("user", text);

    this.streaming = true;
    this.sendBtn.disabled = true;

    const botEl = this.appendMessage("assistant", "");
    let content = "";

    await this.api.streamChat(this.messages, {
      onToken: (token) => {
        content += token;
        botEl.textContent = content;
        this.body.scrollTop = this.body.scrollHeight;
      },
      onDone: () => {
        this.messages.push({ role: "assistant", content });
        this.streaming = false;
        this.sendBtn.disabled = false;
      },
      onError: (message) => {
        botEl.className = "chat-wtp-msg error";
        botEl.textContent = message;
        this.streaming = false;
        this.sendBtn.disabled = false;
      },
    });
  }
}
