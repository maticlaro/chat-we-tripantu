import { config as loadEnv } from "dotenv";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = dirname(fileURLToPath(import.meta.url));

loadEnv({ path: resolve(__dirname, "../../.env") });

function parseOrigins(value: string | undefined): string[] {
  if (!value) return ["http://localhost", "http://127.0.0.1"];
  return value.split(",").map((o) => o.trim()).filter(Boolean);
}

export const config = {
  port: Number(process.env.PORT ?? 3001),
  ollamaBaseUrl: process.env.OLLAMA_BASE_URL ?? "http://127.0.0.1:11434",
  ollamaModel: process.env.OLLAMA_MODEL ?? "llama3.1",
  allowedOrigins: parseOrigins(process.env.ALLOWED_ORIGINS),
  systemPrompt:
    process.env.SYSTEM_PROMPT ??
    "Eres un asistente amable y conciso. Responde siempre en español. Si no sabes algo, dilo honestamente.",
  faqPath: resolve(__dirname, "../data/faq.json"),
  maxMessages: 20,
  rateLimitMax: 30,
  rateLimitTimeWindow: "1 minute" as const,
};
