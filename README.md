# Atharv Mittal

Next.js serves the portfolio and proxies `/api/*` to Express on the same host.
MongoDB stores the work, experience and private contact inbox. The fonts,
illustrations and public resume are local assets.

## Run locally

Use Node.js 24 or newer and `npm ci`. Run `npm run db:local` in one terminal
and `npm run dev` in another. Open http://localhost:3000.

The local database command requires `mongod`, binds to `127.0.0.1:27027`
and persists data in `.data/`. Keep that directory private. To use another
MongoDB instance, set `MONGODB_URI` (including a database name) in `.env.local`
instead of starting the local database. See `.env.example`.

## Content and messages

- The first portfolio request creates the `portfolio` document with `_id: "main"`
  from `content/portfolio.ts`. Use the editor at `/admin` to publish updates.
  Existing MongoDB content is never overwritten on startup.
- Keep `content/portfolio.ts` up to date as the offline fallback. Personal links
  live in `content/profile.ts`. The file served to visitors is `public/Atharv_Mittal.pdf`.
- `POST /api/contact` saves messages in `messages`. Only authenticated admin
  requests can read them. If the database is offline the form keeps the
  visitor's draft and offers direct email instead.

### Private inbox

Run `npm run admin:password` in the API's interactive terminal, locally or
inside the deployed web container. It prompts for a password without echoing
it, stores only its Argon2id hash and revokes old sessions. There is no web
registration or default password. Open `/admin` on the exact `SITE_ORIGIN`
used by Express. Sessions expire after 12 hours.

To enable email alerts, configure `SMTP_USER` and `SMTP_PASSWORD` at runtime
with a Gmail sender and a dedicated [Google app password](https://myaccount.google.com/apppasswords),
not the account password. Keep both out of source control. Restart or redeploy.
Alerts contain only a link to the inbox and go to `profile.email`. Without
credentials, messages still save normally and alerts stay queued. The API
retries failed sends with backoff, including after restarts.

For integration checks, run `npm run test:integration` against a disposable
local `mongod` (`TEST_MONGO_PORT`, default `27027`). Each run uses a new test
database, simulated delivery failures and an in-memory mail transport.

## Production

Run `npm run check`, `npm run build`, then `npm start`. Use a Node host that
can run both processes and connect to a persistent MongoDB instance. Only the
Next.js port should be public. The Express port defaults to `4000`; if you
override `API_PORT`, use the same value at build and runtime.

### Dokploy

Deploy the `main` branch as a Docker Compose service using `./compose.yaml`.
Set the domain in Dokploy for `atharv-web` on port `3000` with HTTPS and
Let's Encrypt. Dokploy attaches the web service to the proxy network.
MongoDB has no published port and stays on the private network.

The external volume `atharv-portfolio_portfolio-data` must exist before
deployment. Preserve it across releases and keep backups. Set independent
hex strings for `MONGO_ROOT_PASSWORD` and `MONGO_APP_PASSWORD` in the service
environment. For an existing database, use its existing credentials. MongoDB
only initializes users on an empty volume; changing the environment alone
does not rotate passwords. Never commit `.env` files or `.data/`.
