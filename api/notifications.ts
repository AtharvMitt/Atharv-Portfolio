import type { WithId } from "mongodb";
import nodemailer from "nodemailer";
import { profile } from "../content/profile.ts";
import type { Message, Store } from "./database.ts";

type Alert = Pick<WithId<Message>, "_id">;
type Send = (message: Alert) => Promise<unknown>;

export function notificationEmail(message: Alert, origin: string, from: string) {
  return {
    from: { name: "Portfolio inbox", address: from },
    to: profile.email,
    subject: "New message on your portfolio",
    text: `Someone sent you a message through your portfolio.\n\nRead it in your private inbox: ${origin}/admin`,
    messageId: `<contact-${message._id.toHexString()}@${new URL(origin).hostname}>`,
  };
}

export async function deliverPending({ messages }: Store, send: Send) {
  for (let i = 0; i < 10; i++) {
    // Claim a saved message for five minutes. A crash leaves it eligible for a later retry.
    const message = await messages.findOneAndUpdate(
      { "notification.nextAttemptAt": { $lte: new Date() } },
      {
        $set: { "notification.nextAttemptAt": new Date(Date.now() + 300_000) },
        $inc: { "notification.attempts": 1 },
      },
      {
        sort: { "notification.nextAttemptAt": 1 },
        projection: { _id: 1, "notification.attempts": 1 },
        returnDocument: "after",
      },
    );
    if (!message) return;
    try {
      await send(message);
    } catch {
      const delay = Math.min(60, 2 ** ((message.notification?.attempts ?? 1) - 1)) * 60_000;
      await messages.updateOne({ _id: message._id }, {
        $set: { "notification.nextAttemptAt": new Date(Date.now() + delay) },
      });
      console.warn("Email notification failed. The saved message is queued for retry.");
      return;
    }
    await messages.updateOne({ _id: message._id }, {
      $set: { "notification.sentAt": new Date() },
      $unset: { "notification.nextAttemptAt": "" },
    });
  }
}

export function startNotifications(store: Store, origin: string) {
  const user = process.env.SMTP_USER;
  const password = process.env.SMTP_PASSWORD;
  if (!user || !password) {
    console.log("Email is not connected. New notifications will stay queued in MongoDB.");
    return;
  }
  const transport = nodemailer.createTransport({
    host: "smtp.gmail.com", port: 465, secure: true,
    auth: { user, pass: password.replaceAll(" ", "") },
    connectionTimeout: 10_000, greetingTimeout: 10_000, socketTimeout: 30_000,
    disableFileAccess: true, disableUrlAccess: true,
  });
  const send: Send = (message) => transport.sendMail(
    notificationEmail(message, origin, user),
  );
  let running = false;
  function run() {
    if (running) return;
    running = true;
    void deliverPending(store, send)
      .catch(() => console.warn("Notification queue unavailable. Will retry."))
      .finally(() => { running = false; });
  }
  const timer = setInterval(run, 30_000);
  run();
  return { run, stop() { clearInterval(timer); transport.close(); } };
}
