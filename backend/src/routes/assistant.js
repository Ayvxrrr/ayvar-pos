import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { z } from "zod";
import { askAssistant } from "../services/geminiAssistant.js";
import { asyncRoute, validate } from "../utils/api.js";

const router = Router();

const historyItemSchema = z.object({
  role: z.enum(["user", "assistant"]),
  text: z.string().trim().min(1).max(4000),
}).strict();

const chatSchema = z.object({
  message: z.string().trim().min(2).max(1000),
  history: z.array(historyItemSchema).max(8).optional().default([]),
  page: z.string().trim().max(80).optional().default(""),
}).strict();

router.use(rateLimit({
  windowMs: 5 * 60_000,
  limit: 25,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: { error: "Demasiadas consultas al asistente. Espera unos minutos." },
}));

router.post("/", asyncRoute(async (req, res) => {
  const { message, history, page } = validate(chatSchema, req.body);
  const { reply, model } = await askAssistant({
    message,
    history,
    page,
    role: req.account.role,
  });
  res.json({ reply, model });
}));

export default router;
