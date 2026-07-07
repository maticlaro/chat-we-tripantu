import type { FastifyPluginAsync } from "fastify";
import { z } from "zod";
import { findFaqById, loadFaqItems } from "../services/faq.js";

const answerBodySchema = z.object({
  id: z.string().min(1),
});

export const faqRoutes: FastifyPluginAsync = async (app) => {
  app.get("/faq", async () => {
    const items = loadFaqItems();
    return {
      items: items.map(({ id, question }) => ({ id, question })),
    };
  });

  app.post("/faq/answer", async (request, reply) => {
    const parsed = answerBodySchema.safeParse(request.body);
    if (!parsed.success) {
      return reply.status(400).send({ error: "Invalid request body", details: parsed.error.flatten() });
    }

    const item = findFaqById(parsed.data.id);
    if (!item) {
      return reply.status(404).send({ error: "FAQ not found" });
    }

    return {
      id: item.id,
      question: item.question,
      answer: item.answer,
    };
  });
};
