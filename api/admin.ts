import { createHash, randomBytes } from "node:crypto";
import { verify } from "@node-rs/argon2";
import { parseCookie } from "cookie";
import express, { type Request } from "express";
import { rateLimit } from "express-rate-limit";
import { ObjectId } from "mongodb";
import { z } from "zod";
import type { InboxPage, PortfolioDraft } from "../content/admin.ts";
import { portfolioSchema } from "../content/portfolio.ts";
import { loadPortfolio, type Store } from "./database.ts";

const lifetime = 12 * 60 * 60 * 1000;
const pageSize = 20;
const login = z.object({ password: z.string().min(1).max(256) });
const listing = z.object({
  before: z.string().regex(/^[0-9a-f]{24}$/).optional(),
  filter: z.enum(["all", "unread"]).default("all"),
});
const update = z.object({ revision: z.number().int().nonnegative(), content: portfolioSchema });
const digest = (token: string) => createHash("sha256").update(token).digest("hex");

export function adminRouter(store: Store, origin: string, mailEnabled: boolean) {
  const router = express.Router();
  const { owner, messages, portfolio } = store;
  const secure = origin.startsWith("https://");
  const cookieName = secure ? "__Host-portfolio-admin" : "portfolio-admin";
  const cookie = { httpOnly: true, sameSite: "strict", secure, path: "/" } as const;
  const session = (req: Request) => parseCookie(req.headers.cookie ?? "")[cookieName];

  router.use((req, res, next) => {
    res.set({ "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex" });
    if (req.method !== "GET" && (req.get("origin") !== origin || !req.is("application/json"))) {
      return res.status(403).json({ error: "Open the admin page on this site to make changes." });
    }
    next();
  });

  const limit = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 8,
    skipSuccessfulRequests: true,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: { error: "Too many sign-in attempts. Try again in 15 minutes." },
  });
  router.post("/login", limit, express.json({ limit: "2kb" }), async (req, res) => {
    const input = login.safeParse(req.body);
    const account = await owner.findOne({ _id: "owner" }, { projection: { passwordHash: 1 } });
    if (!input.success || !account || !await verify(account.passwordHash, input.data.password)) {
      return res.status(401).json({ error: "Could not sign in. Check your password." });
    }

    const token = randomBytes(32).toString("base64url");
    const record = { digest: digest(token), expiresAt: new Date(Date.now() + lifetime) };
    const saved = await owner.updateOne(
      { _id: "owner", passwordHash: account.passwordHash },
      { $push: { sessions: { $each: [record], $slice: -8 } } },
    );
    if (!saved.matchedCount) return res.status(401).json({ error: "Please sign in again." });
    res.cookie(cookieName, token, { ...cookie, maxAge: lifetime }).json({ signedIn: true });
  });

  router.use(async (req, res, next) => {
    const token = session(req);
    const signedIn = token && await owner.findOne({
      _id: "owner",
      sessions: { $elemMatch: { digest: digest(token), expiresAt: { $gt: new Date() } } },
    }, { projection: { _id: 1 } });
    if (req.method === "GET" && req.path === "/session") return res.json({ signedIn: !!signedIn });
    if (!signedIn) return res.status(401).json({ error: "Please sign in again." });
    next();
  });

  router.post("/logout", async (req, res) => {
    await owner.updateOne({ _id: "owner" }, { $pull: { sessions: { digest: digest(session(req)!) } } });
    res.clearCookie(cookieName, cookie).json({ signedIn: false });
  });

  router.get("/messages", async (req, res) => {
    const parsed = listing.safeParse(req.query);
    if (!parsed.success) return res.status(400).json({ error: "Invalid page or filter." });
    const { before, filter } = parsed.data;
    const unreadOnly = { read: { $ne: true } };
    // Reading a message changes the unread list, so offsets would skip older mail.
    const match = {
      ...(filter === "unread" ? unreadOnly : {}),
      ...(before ? { _id: { $lt: new ObjectId(before) } } : {}),
    };
    const [items, total, unread] = await Promise.all([
      messages.find(match).sort({ _id: -1 }).limit(pageSize + 1).toArray(),
      messages.countDocuments(),
      messages.countDocuments(unreadOnly),
    ]);
    res.json({
      total, unread, mailEnabled, hasMore: items.length > pageSize,
      messages: items.slice(0, pageSize).map(({ _id, name, email, message, createdAt, read, notification }) => ({
        id: _id.toHexString(), name, email, message, createdAt: createdAt.toISOString(), read: !!read,
        notification: !notification ? null : notification.sentAt ? "sent" : notification.attempts ? "retrying" : "queued",
      })),
    } satisfies InboxPage);
  });

  router.use(express.json({ limit: "96kb" }));
  router.patch("/messages/:id", async (req, res) => {
    const input = z.object({ read: z.boolean() }).safeParse(req.body);
    if (!input.success || !ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ error: "Invalid message update." });
    }
    const saved = await messages.updateOne({ _id: new ObjectId(req.params.id) }, { $set: input.data });
    if (!saved.matchedCount) return res.status(404).json({ error: "Message not found." });
    res.json(input.data);
  });

  router.get("/portfolio", async (_req, res) => {
    const current = await loadPortfolio(store);
    res.json({ revision: current.revision ?? 0, content: portfolioSchema.parse(current) } satisfies PortfolioDraft);
  });

  router.put("/portfolio", async (req, res) => {
    const parsed = update.safeParse(req.body);
    if (!parsed.success) {
      const field = String(parsed.error.issues[0].path.at(-1) ?? "content");
      return res.status(400).json({ error: `Check ${field}. Use complete HTTPS links and fill in all required fields.` });
    }
    const { revision, content } = parsed.data;
    // Documents created before the editor was introduced have no revision yet.
    const saved = await portfolio.updateOne(
      { _id: "main", ...(revision ? { revision } : { $or: [{ revision: 0 }, { revision: { $exists: false } }] }) },
      { $set: content, $inc: { revision: 1 } },
    );
    if (!saved.matchedCount) {
      return res.status(409).json({ error: "Another edit was published. Reload the latest version before saving." });
    }
    res.json({ revision: revision + 1, content } satisfies PortfolioDraft);
  });
  return router;
}
