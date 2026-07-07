import { createOllama } from "ollama-ai-provider";
import { streamText, type CoreMessage } from "ai";
import { config } from "../config.js";

const ollama = createOllama({
  baseURL: `${config.ollamaBaseUrl}/api`,
});

export async function checkOllamaHealth(): Promise<boolean> {
  try {
    const res = await fetch(`${config.ollamaBaseUrl}/api/tags`);
    return res.ok;
  } catch {
    return false;
  }
}

export function streamChat(messages: CoreMessage[]) {
  return streamText({
    model: ollama(config.ollamaModel),
    system: config.systemPrompt,
    messages,
  });
}
