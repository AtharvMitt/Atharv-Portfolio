import { createApp } from "./app.ts";
import { apiOrigin, apiPort } from "./config.ts";
import { collections, databaseClient } from "./database.ts";
import { startNotifications } from "./notifications.ts";

const origin = new URL(process.env.SITE_ORIGIN || "http://localhost:3000").origin;
const client = databaseClient();
const store = collections(client.db());
const notifications = startNotifications(store, origin);
const app = createApp(store, origin, notifications?.run);

const server = app.listen(apiPort, "127.0.0.1", () => {
  console.log(`Portfolio API listening at ${apiOrigin}`);
});

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.once(signal, () => {
    notifications?.stop();
    server.close(() => void client.close());
  });
}
