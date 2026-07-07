import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { config } from "../config.js";
import { checkOllamaHealth, streamChat } from "../services/ollama.js";

const messageSchema = z.object({
  role: z.enum(["user", "assistant"]),
  content: z.string().min(1).max(4000),
});

const chatBodySchema = z.object({
  messages: z.array(messageSchema).min(1).max(config.maxMessages),
});

export const chatRoutes: FastifyPluginAsync = async (app) => {
  app.post("/chat", async (request, reply) => {
    const parsed = chatBodySchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: "Invalid request body", details: parsed.error.flatten() });
    }

    const ollamaOk = await checkOllamaHealth();
    if (!ollamaOk) {
      return reply.status(503).send({
        error: "Ollama is not available. Make sure it is running and the model is pulled.",
      });
    }

    const result = streamChat(parsed.data.messages);

    reply.hijack();
    reply.raw.writeHead(200, {
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      Connection: "keep-alive",
    });

    try {
      for await (const chunk of result.textStream) {
        reply.raw.write(`data: ${JSON.stringify({ token: chunk })}\n\n`);
      }
      reply.raw.write(`data: ${JSON.stringify({ done: true })}\n\n`);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Stream error";
      reply.raw.write(`data: ${JSON.stringify({ error: message })}\n\n`);
    } finally {
      reply.raw.end();
    }

    return reply;
  });
};
