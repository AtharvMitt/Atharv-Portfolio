import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { test } from "node:test";
import { hash } from "@node-rs/argon2";
import { MongoClient } from "mongodb";
import nodemailer from "nodemailer";
import { createApp } from "../api/app.ts";
import { collections } from "../api/database.ts";
import { deliverPending, notificationEmail } from "../api/notifications.ts";
import { profile } from "../content/profile.ts";

const origin = "https://owner.example";

test("Owner inbox and notification delivery", async (t) => {
  const port = Number(process.env.TEST_MONGO_PORT || 27027);
  const client = new MongoClient(`mongodb://127.0.0.1:${port}`, { serverSelectionTimeoutMS: 2000 });
  const store = collections(client.db(`portfolio_test_${randomUUID()}`));
  const server = createApp(store, origin).listen(0, "127.0.0.1");
  t.after(async () => {
    server.close();
    await client.close();
  });
  await once(server, "listening");
  const address = server.address();
  assert.ok(address && typeof address !== "string");
  let cookie = "";
  const api = (path: string, method = "GET", body?: unknown, from = origin) =>
    fetch(`http://127.0.0.1:${address.port}/api/${path}`, {
      method, headers: { cookie, origin: from, "content-type": "application/json" },
      body: JSON.stringify(body),
    });
  const password = randomUUID();
  const visitor = { name: "Local visitor", email: "sample@example.test", message: "This is private." };
  const signIn = () => api("admin/login", "POST", { password });

  await t.test("No public setup, inbox access or cross-origin sign-in", async () => {
    assert.equal((await signIn()).status, 401);
    assert.equal((await api("admin/messages")).status, 401);
    assert.equal((await api("admin/portfolio")).status, 401);
    await store.owner.insertOne({ _id: "owner", passwordHash: await hash(password), sessions: [] });
    assert.equal((await api("admin/login", "POST", { password }, "https://elsewhere.example")).status, 403);
    const response = await signIn();
    assert.equal(response.status, 200);
    const header = response.headers.get("set-cookie")!;
    for (const flag of ["__Host-", "HttpOnly", "SameSite=Strict", "Secure", "Path=/"]) assert.ok(header.includes(flag));
    cookie = header.split(";")[0];
  });

  await t.test("Contact form saves before notification and the owner controls unread status", async () => {
    assert.equal((await api("contact", "POST", { name: "" })).status, 400);
    assert.equal((await api("contact", "POST", { ...visitor, read: true })).status, 201);
    const response = await api("admin/messages");
    assert.match(response.headers.get("cache-control")!, /no-store/);
    const page = await response.json();
    assert.equal(page.total, 1);
    assert.equal(page.unread, 1);
    assert.equal(page.messages[0].notification, "queued");
    const path = `admin/messages/${page.messages[0].id}`;
    assert.equal((await api(path, "PATCH", { read: true }, "https://elsewhere.example")).status, 403);
    assert.equal((await api(path, "PATCH", { read: true })).status, 200);
    const unread = await (await api("admin/messages?filter=unread")).json();
    assert.deepEqual(unread.messages, []);
    assert.equal(unread.unread, 0);
    assert.equal((await api(path, "PATCH", { read: false })).status, 200);
  });

  await t.test("Failed delivery retries without sending visitor data or duplicating concurrent jobs", async () => {
    const transport = nodemailer.createTransport({ jsonTransport: true });
    await deliverPending(store, async () => { throw new Error("Simulated outage"); });
    const saved = await store.messages.findOne({ email: visitor.email });
    assert.ok(saved?.notification?.nextAttemptAt && saved.notification.nextAttemptAt > new Date());
    assert.equal(saved.message, visitor.message);
    await store.messages.updateOne({ _id: saved._id }, { $set: { "notification.nextAttemptAt": new Date(0) } });
    const sent: string[] = [];
    const run = () => deliverPending(store, async (job) => {
      const email = await transport.sendMail(notificationEmail(job, origin, "sender@example.test"));
      sent.push(email.message);
    });
    await Promise.all([run(), run()]);
    await run();
    assert.equal(sent.length, 1);
    const email = JSON.parse(sent[0]);
    assert.equal(email.to[0].address, profile.email);
    assert.ok(email.text.includes(`${origin}/admin`));
    for (const field of Object.values(visitor)) assert.ok(!sent[0].includes(field));
    assert.ok((await store.messages.findOne({ _id: saved._id }))?.notification?.sentAt);
  });

  await t.test("Publishing validates links, avoids lost edits and exposes only public fields", async () => {
    const draft = await (await api("admin/portfolio")).json();
    draft.content.experience[0].role = "Edited role";
    assert.equal((await api("admin/portfolio", "PUT", draft)).status, 200);
    assert.equal((await api("admin/portfolio", "PUT", draft)).status, 409);
    draft.content.projects[0].url = "invalid";
    assert.equal((await api("admin/portfolio", "PUT", draft)).status, 400);
    const published = await (await api("portfolio")).json();
    assert.equal(published.experience[0].role, "Edited role");
    assert.deepEqual(Object.keys(published).sort(), ["experience", "otherProjects", "projects"]);
    assert.ok(!JSON.stringify(published).includes(visitor.email));
  });

  await t.test("Marking an item read does not skip the next unread message across pages", async () => {
    await store.messages.insertMany(Array.from({ length: 20 }, () => ({ ...visitor, createdAt: new Date() })));
    const page = await (await api("admin/messages?filter=unread")).json();
    assert.equal(page.hasMore, true);
    const before = page.messages.at(-1).id;
    await api(`admin/messages/${page.messages[0].id}`, "PATCH", { read: true });
    const older = await (await api(`admin/messages?filter=unread&before=${before}`)).json();
    assert.equal(older.messages.length, 1);
    assert.equal(older.hasMore, false);
  });

  await t.test("Sign-out invalidates server access", async () => {
    assert.equal((await api("admin/logout", "POST", {})).status, 200);
    assert.equal((await api("admin/messages")).status, 401);
  });
});
