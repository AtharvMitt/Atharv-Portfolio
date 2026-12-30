import { useEffect, useState } from "react";
import { Arrow } from "@/components/Marks";
import type { InboxMessage, InboxPage } from "@/content/admin";
import { profile } from "@/content/profile";
import { Letter } from "./Letter";
import { type AdminRequest, errorText } from "./request";
import s from "./admin.module.css";

const dates = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short" });
const shortDate = new Intl.DateTimeFormat("en-IN", { month: "short", day: "numeric" });
const delivery = { sent: "Email alert sent", queued: "Email alert queued", retrying: "Email failed, retry scheduled" };

export function Inbox({ request }: { request: AdminRequest }) {
  const [query, setQuery] = useState<{ cursors: string[]; filter: string }>({ cursors: [], filter: "all" });
  const [data, setData] = useState<InboxPage | null>(null);
  const [selected, setSelected] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const current = data?.messages.find((item) => item.id === selected);
  const unreadOnly = query.filter === "unread";
  const items = data?.messages.filter((item) => !unreadOnly || !item.read);

  useEffect(() => {
    let active = true;
    setSelected("");
    setBusy(true);
    setError("");
    const before = query.cursors.at(-1);
    request<InboxPage>(`messages?filter=${query.filter}${before ? `&before=${before}` : ""}`)
      .then((result) => {
        if (!active) return;
        if (!result.messages.length && before) setQuery({ ...query, cursors: [] });
        else setData(result);
      })
      .catch((err) => { if (active) setError(errorText(err)); })
      .finally(() => { if (active) setBusy(false); });
    return () => { active = false; };
  }, [request, query]);

  async function mark(item: InboxMessage, read: boolean) {
    if (item.read === read) return;
    setBusy(true);
    setError("");
    try {
      await request(`messages/${item.id}`, "PATCH", { read });
      setData((page) => page && ({
        ...page,
        unread: page.unread + (read ? -1 : 1),
        messages: page.messages.map((msg) => msg.id === item.id ? { ...msg, read } : msg),
      }));
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  const firstPage = (filter: string) => setQuery({ filter, cursors: [] });
  const cursors = query.cursors;
  return (
    <section aria-labelledby="inbox-title">
      <div className={s.title}>
        <h1 id="inbox-title">Inbox<span className="period" /></h1>
        <button className={s.link} disabled={busy} onClick={() => firstPage(query.filter)}>Refresh</button>
      </div>
      <div className={s.filters}>
        <button disabled={busy} aria-pressed={!unreadOnly} onClick={() => firstPage("all")}>
          All messages {data && <span>{data.total}</span>}
        </button>
        <button disabled={busy} aria-pressed={unreadOnly} onClick={() => firstPage("unread")}>
          Unread {data && <span>{data.unread}</span>}
        </button>
      </div>
      {error && <p className={s.error} role="alert">{error}</p>}
      {!data && !error && <p className={s.loading} role="status">Loading messages...</p>}
      {data && !data.messages.length && (
        <div className={s.empty}>
          <Letter />
          <h2>{unreadOnly ? "All caught up" : "No messages yet"}</h2>
          <p>{unreadOnly ? "You have no unread messages." : "Messages from your contact form will appear here."}</p>
        </div>
      )}
      {data && data.messages.length > 0 && (
        <div className={s.mailbox} data-open={!!current}>
          <div className={s.list}>
            {items?.map((item) => (
              <button key={item.id} className={s.row} aria-current={item.id === selected} disabled={busy}
                onClick={() => { setSelected(item.id); void mark(item, true); }}>
                <span className={s.sender}>
                  {!item.read && <i aria-label="Unread" role="img" />}
                  {item.name}
                </span>
                <time dateTime={item.createdAt}>{shortDate.format(new Date(item.createdAt))}</time>
                <span>{item.message}</span>
              </button>
            ))}
            {!items?.length && <p className={s.loading}>No more unread messages on this page.</p>}
            {(cursors.length > 0 || data.hasMore) && (
              <div className={s.pager}>
                <button disabled={busy || !cursors.length}
                  onClick={() => setQuery({ ...query, cursors: cursors.slice(0, -1) })}>Previous</button>
                <span>Page {cursors.length + 1}</span>
                <button disabled={busy || !data.hasMore}
                  onClick={() => setQuery({ ...query, cursors: [...cursors, data.messages.at(-1)!.id] })}>Next</button>
              </div>
            )}
          </div>
          {current ? (
            <article className={s.mail} aria-live="polite">
              <button className={`${s.link} ${s.back}`} onClick={() => setSelected("")}>Back to messages</button>
              <time dateTime={current.createdAt}>{dates.format(new Date(current.createdAt))}</time>
              <h2>{current.name}</h2>
              <a href={`mailto:${current.email}`}>{current.email}</a>
              <p>{current.message}</p>
              <div className={s.actions}>
                <a className="button" href={`mailto:${current.email}?subject=Re%3A%20Portfolio%20message`}>Reply <Arrow /></a>
                <button disabled={busy} className={s.link} onClick={() => mark(current, !current.read)}>
                  {current.read ? "Mark unread" : "Mark read"}
                </button>
              </div>
              {current.notification && <small>{delivery[current.notification]}</small>}
            </article>
          ) : (
            <div className={s.placeholder}>
              <Letter />
              <p>Choose a message to read it.</p>
            </div>
          )}
        </div>
      )}
      {data && (
        <details className={s.alerts}>
          <summary>{data.mailEnabled ? `Email alerts to ${profile.email}` : "Email alerts are off"}</summary>
          {data.mailEnabled
            ? <p>Alerts link here without including the message. Failed alerts retry automatically.</p>
            : <p>Messages are saved here. To send alerts, add a Gmail <a href="https://myaccount.google.com/apppasswords"
                target="_blank" rel="noreferrer">app password</a> as <code>SMTP_PASSWORD</code> in Dokploy&rsquo;s
                Environment tab and redeploy. Queued alerts will then be sent to {profile.email}.</p>}
        </details>
      )}
    </section>
  );
}
