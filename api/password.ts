import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";
import { hash } from "@node-rs/argon2";
import { collections, databaseClient } from "./database.ts";

if (!process.stdin.isTTY) throw new Error("Run this command in an interactive terminal.");

// Only an operator with shell access can initialize or reset the single owner.
const prompt = createInterface({
  input: process.stdin,
  output: new Writable({ write(_chunk, _encoding, done) { done(); } }),
  terminal: true,
});
const client = databaseClient();
try {
  process.stdout.write("New admin password (10-256 characters, hidden): ");
  const password = await prompt.question("");
  process.stdout.write("\nRepeat admin password: ");
  const confirm = await prompt.question("");
  process.stdout.write("\n");
  if (password.length < 10 || password.length > 256 || password !== confirm) {
    console.error("Passwords must match and be 10-256 characters long. Nothing changed.");
    process.exitCode = 1;
  } else {
    const passwordHash = await hash(password, { memoryCost: 65536, timeCost: 3 });
    await collections(client.db()).owner.updateOne(
      { _id: "owner" },
      { $set: { passwordHash, sessions: [] } },
      { upsert: true },
    );
    console.log("Admin password set. All previous sessions have been signed out.");
  }
} catch {
  console.error("Could not set the password. Check the database connection.");
  process.exitCode = 1;
} finally {
  prompt.close();
  await client.close();
}
