import Fastify from "fastify";
import cors from "@fastify/cors";
import rateLimit from "@fastify/rate-limit";
import { config } from "./config.js";
import { faqRoutes } from "./routes/faq.js";
import { chatRoutes } from "./routes/chat.js";
import { checkOllamaHealth } from "./services/ollama.js";

const app = Fastify({ logger: true });

await app.register(cors, {
  origin: config.allowedOrigins,
  methods: ["GET", "POST", "OPTIONS"],
});

await app.register(rateLimit, {
  max: config.rateLimitMax,
  timeWindow: config.rateLimitTimeWindow,
});

app.get("/health", async () => {
  const ollama = await checkOllamaHealth();
  return {
    status: "ok",
    ollama,
    model: config.ollamaModel,
  };
});

await app.register(faqRoutes);
await app.register(chatRoutes);

try {
  await app.listen({ port: config.port, host: "0.0.0.0" });
  app.log.info(`Chat WTP API listening on http://localhost:${config.port}`);
} catch (err) {
  app.log.error(err);
  process.exit(1);
}
