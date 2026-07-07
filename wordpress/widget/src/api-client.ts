import type { ChatMessage, FaqAnswer, FaqItem, StreamHandlers } from "./types.js";

export class ApiClient {
  constructor(private readonly apiUrl: string) {}

  private url(path: string): string {
    return `${this.apiUrl.replace(/\/$/, "")}${path}`;
  }

  async fetchFaq(): Promise<FaqItem[]> {
    const res = await fetch(this.url("/faq"));
    if (!res.ok) throw new Error("No se pudieron cargar las preguntas frecuentes.");
    const data = (await res.json()) as { items: FaqItem[] };
    return data.items;
  }

  async fetchFaqAnswer(id: string): Promise<FaqAnswer> {
    const res = await fetch(this.url("/faq/answer"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    });
    if (!res.ok) throw new Error("No se encontró la respuesta.");
    return res.json() as Promise<FaqAnswer>;
  }

  async streamChat(messages: ChatMessage[], handlers: StreamHandlers): Promise<void> {
    const res = await fetch(this.url("/chat"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages }),
    });

    if (!res.ok) {
      let message = "Error al conectar con el asistente.";
      try {
        const err = (await res.json()) as { error?: string };
        if (err.error) message = err.error;
      } catch {
        /* ignore */
      }
      handlers.onError(message);
      return;
    }

    if (!res.body) {
      handlers.onError("El servidor no devolvió una respuesta en streaming.");
      return;
    }

    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buffer = "";

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";

      for (const line of lines) {
        if (!line.startsWith("data: ")) continue;
        const payload = line.slice(6).trim();
        if (!payload) continue;

        try {
          const data = JSON.parse(payload) as {
            token?: string;
            done?: boolean;
            error?: string;
          };
          if (data.error) {
            handlers.onError(data.error);
            return;
          }
          if (data.token) handlers.onToken(data.token);
          if (data.done) handlers.onDone();
        } catch {
          /* skip malformed chunks */
        }
      }
    }

    handlers.onDone();
  }
}
