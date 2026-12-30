import { type FormEvent, useEffect, useState } from "react";
import { Arrow } from "@/components/Marks";
import type { PortfolioDraft } from "@/content/admin";
import type { Portfolio } from "@/content/portfolio";
import { type AdminRequest, errorText } from "./request";
import s from "./admin.module.css";

const groups = { projects: "Selected work", otherProjects: "More projects", experience: "Experience" };
type Group = keyof Portfolio;

export function Editor({ request, active }: { request: AdminRequest; active: boolean }) {
  const [draft, setDraft] = useState<PortfolioDraft | null>(null);
  const [selected, setSelected] = useState("projects:0");
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const [key, position] = selected.split(":");
  const group = key as Group;
  const index = Number(position);
  const item = draft?.content[group][index];

  useEffect(() => {
    if (!active || draft) return;
    let current = true;
    request<PortfolioDraft>("portfolio").then((data) => {
      if (current) { setDraft(data); setError(""); }
    }).catch((err) => { if (current) setError(errorText(err)); });
    return () => { current = false; };
  }, [active, draft, request]);

  async function publish(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!draft || !item) return;
    const fields = new FormData(event.currentTarget);
    const value = (field: string) => String(fields.get(field) ?? "").trim();
    const content = structuredClone(draft.content);
    const description = value("description");
    if (group === "experience") {
      content.experience[index] = {
        company: value("company"), role: value("role"), dates: value("dates"), description,
      };
    } else {
      const project = { title: value("title"), url: value("url"), description };
      if (group === "otherProjects") content.otherProjects[index] = project;
      else content.projects[index] = {
        ...content.projects[index], ...project, category: value("category"), linkText: value("linkText"),
        demo: value("demo") || undefined,
        stack: [...new Set(value("stack").split(",").map((tech) => tech.trim()).filter(Boolean))],
      };
    }

    setBusy(true);
    setError("");
    setStatus("");
    try {
      const saved = await request<PortfolioDraft>("portfolio", "PUT", { ...draft, content });
      setDraft(saved);
      setDirty(false);
      setStatus("Published to your portfolio.");
    } catch (err) {
      setError(errorText(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <section aria-labelledby="editor-title">
      <div className={s.title}>
        <h1 id="editor-title">Edit portfolio<span className="period" /></h1>
        <a className={s.link} href="/" target="_blank" rel="noreferrer">View site <Arrow /></a>
      </div>
      {!draft && !error && <p role="status">Loading portfolio...</p>}
      {draft && item && (
        <div className={s.editor}>
          <label>Project or role
            <select value={selected} disabled={busy} onChange={(event) => {
              if (dirty && !window.confirm("Discard your unpublished changes?")) return;
              setSelected(event.target.value);
              setDirty(false);
              setStatus("");
              setError("");
            }}>
              {(Object.keys(groups) as Group[]).map((type) => (
                <optgroup label={groups[type]} key={type}>
                  {draft.content[type].map((entry, i) => (
                    <option key={i} value={`${type}:${i}`}>{"company" in entry ? entry.company : entry.title}</option>
                  ))}
                </optgroup>
              ))}
            </select>
          </label>
          <form key={`${selected}:${draft.revision}`} onSubmit={publish} onChange={() => { setDirty(true); setStatus(""); }}>
            <fieldset disabled={busy}>
              {"company" in item ? (
                <>
                  <label>Company<input name="company" defaultValue={item.company} maxLength={120} required /></label>
                  <label>Dates<input name="dates" defaultValue={item.dates} maxLength={100} required /></label>
                  <label className={s.full}>Role<input name="role" defaultValue={item.role} maxLength={160} required /></label>
                </>
              ) : (
                <>
                  <label className={s.full}>Project name<input name="title" defaultValue={item.title} maxLength={120} required /></label>
                  <label className={s.full}>Project URL<input type="url" name="url" defaultValue={item.url} required /></label>
                  {"stack" in item && (
                    <>
                      <label>Category<input name="category" defaultValue={item.category} maxLength={100} required /></label>
                      <label>Link label<input name="linkText" defaultValue={item.linkText} maxLength={60} required /></label>
                      <label className={s.full}>Live demo URL (optional)<input type="url" name="demo" defaultValue={item.demo} /></label>
                      <label className={s.full}>Technologies, separated by commas
                        <input name="stack" defaultValue={item.stack.join(", ")} required />
                      </label>
                    </>
                  )}
                </>
              )}
              <label className={s.full}>Description
                <textarea name="description" defaultValue={item.description} rows={5} maxLength={2500} required />
              </label>
              <div className={`${s.actions} ${s.full}`}>
                <button type="submit" className="button" disabled={!dirty || busy}>{busy ? "Publishing..." : "Publish changes"} <Arrow /></button>
                <span role="status">{status}</span>
              </div>
            </fieldset>
          </form>
        </div>
      )}
      {error && <p role="alert" className={s.error}>{error}</p>}
    </section>
  );
}
