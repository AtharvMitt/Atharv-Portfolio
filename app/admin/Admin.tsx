"use client";

import { type FormEvent, useEffect, useMemo, useState } from "react";
import { ThemeButton } from "@/components/Header";
import { Arrow, Brand } from "@/components/Marks";
import { Editor } from "./Editor";
import { Inbox } from "./Inbox";
import { Letter } from "./Letter";
import { errorText, makeRequest } from "./request";
import s from "./admin.module.css";

export function Admin() {
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  const [tab, setTab] = useState<"inbox" | "editor">("inbox");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [show, setShow] = useState(false);
  const request = useMemo(() => makeRequest(() => {
    setSignedIn(false);
    setError("Your session has ended. Sign in again.");
  }), []);

  useEffect(() => {
    let active = true;
    async function check() {
      if (document.hidden) return;
      try {
        const session = await request<{ signedIn: boolean }>("session");
        if (active) setSignedIn(session.signedIn);
      } catch (err) {
        if (active) {
          setError(errorText(err));
          setSignedIn(false);
        }
      }
    }
    void check();
    document.addEventListener("visibilitychange", check);
    window.addEventListener("pageshow", check);
    return () => {
      active = false;
      document.removeEventListener("visibilitychange", check);
      window.removeEventListener("pageshow", check);
    };
  }, [request]);

  async function authenticate(event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault();
    const input = event && { password: new FormData(event.currentTarget).get("password") };
    setBusy(true);
    setError("");
    try {
      await request(input ? "login" : "logout", "POST", input);
      setTab("inbox");
      setShow(false);
      setSignedIn(!!input);
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className={`${s.desk} wrap`}>
      <header className={s.bar}>
        <Brand home />
        {signedIn && (
          <nav aria-label="Admin">
            <button aria-pressed={tab === "inbox"} onClick={() => setTab("inbox")}>Inbox</button>
            <button aria-pressed={tab === "editor"} onClick={() => setTab("editor")}>Edit portfolio</button>
          </nav>
        )}
        <div className={s.actions}>
          {signedIn
            ? <button onClick={() => authenticate()} disabled={busy}>Sign out</button>
            : <a href="/">View portfolio <Arrow /></a>}
          <ThemeButton />
        </div>
      </header>
      {signedIn === null ? <p className={s.loading} role="status">Checking access...</p> : !signedIn ? (
        <main className={s.gate}>
          <div>
            <Letter />
            <h1>Inbox<span className="period" /></h1>
          </div>
          <form onSubmit={authenticate}>
            <h2>Sign in</h2>
            <p>Read messages and edit your portfolio.</p>
            <input type="text" name="username" autoComplete="username" value="admin" readOnly hidden />
            <label htmlFor="password">Admin password</label>
            <div className={s.password}>
              <input type={show ? "text" : "password"} name="password" id="password" required
                maxLength={256} autoComplete="current-password" />
              <button type="button" aria-controls="password" onClick={() => setShow(!show)}>
                {show ? "Hide" : "Show"}
              </button>
            </div>
            {error && <p className={s.error} role="alert">{error}</p>}
            <button type="submit" className="button" disabled={busy}>{busy ? "Signing in..." : "Sign in"} <Arrow /></button>
          </form>
        </main>
      ) : (
        <main>
          {error && <p className={s.error} role="alert">{error}</p>}
          {tab === "inbox" && <Inbox request={request} />}
          <div hidden={tab !== "editor"}>
            <Editor request={request} active={tab === "editor"} />
          </div>
        </main>
      )}
    </div>
  );
}
