import express, { type ErrorRequestHandler } from "express";
import { rateLimit } from "express-rate-limit";
import { z } from "zod";
import { defaultPortfolio, portfolioSchema } from "../content/portfolio.ts";
import { adminRouter } from "./admin.ts";
import { loadPortfolio, type Store } from "./database.ts";

const messageSchema = z.object({
  name: z.string().trim().min(1).max(100),
  email: z.email().max(254),
  message: z.string().trim().min(1).max(2500),
});

export function createApp(store: Store, origin: string, notify?: () => void) {
  const app = express();
  app.disable("x-powered-by");
  app.set("trust proxy", "loopback");
  app.use("/api/admin", adminRouter(store, origin, !!notify));

  app.get("/api/portfolio", async (_req, res) => {
    try {
      const content = portfolioSchema.parse(await loadPortfolio(store));
      res.set("X-Content-Source", "mongodb").json(content);
    } catch {
      console.warn("Portfolio data unavailable or invalid. Using the local content.");
      res.set("X-Content-Source", "local").json(defaultPortfolio);
    }
  });

  const contactLimit = rateLimit({
    windowMs: 10 * 60 * 1000,
    limit: 5,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: { error: "Too many messages. Please try again later or email me directly." },
  });

  app.post("/api/contact", contactLimit, express.json({ limit: "20kb" }), async (req, res) => {
    const result = messageSchema.safeParse(req.body);
    if (!result.success) {
      return res.status(400).json({ error: "Please check your name, email address and message." });
    }
    const createdAt = new Date();
    try {
      await store.messages.insertOne({
        ...result.data, createdAt, read: false, notification: { attempts: 0, nextAttemptAt: createdAt },
      });
    } catch {
      return res.status(503).json({ error: "I couldn't save your message. Please email me directly." });
    }
    res.status(201).json({ saved: true });
    notify?.();
  });

  const handleError: ErrorRequestHandler = (error, _req, res, _next) => {
    if (error.status === 413 || error.status === 400) {
      return res.status(error.status).json({ error: "Please check the format and length of your message." });
    }
    res.status(503).json({ error: "The service is unavailable. Please try again shortly." });
  };
  app.use(handleError);
  return app;
}
