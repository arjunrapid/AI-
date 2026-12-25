"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { startTransition, useActionState, useEffect, useId, useRef, useState, type ReactNode } from "react";
import { Icon } from "./icons";
import type { Result } from "@/app/actions";

type Action = (prev: Result, f: FormData) => Promise<Result>;
/** A form that shows errors, blocks double submits, and keeps what was typed when something fails. */
export function Form({ action, children, className, confirm }: { action: Action; children: ReactNode; className?: string; confirm?: string }) {
  const [state, run, pending] = useActionState(action, null);
  const [clicked, setClicked] = useState("");
  return (
    <form className={className} aria-busy={pending} data-clicked={clicked} onSubmit={(e) => {
      e.preventDefault();
      if (pending) return;
      const b = (e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
      const ask = b?.dataset.confirm ?? confirm;
      if (ask && !window.confirm(ask)) return;
      setClicked(b?.value ?? "");
      const data = new FormData(e.currentTarget, b);
      startTransition(() => run(data));
    }}>
      <fieldset disabled={pending}>{children}</fieldset>
      <p className="form-note" role="status">{pending ? "Working…" : state?.ok ?? ""}</p>
      {state?.error && !pending && <p className="form-error" role="alert">{state.error}</p>}
    </form>
  );
}

export function CityInput({ defaultValue = "", id, placeholder = "New York City" }: { defaultValue?: string; id: string; placeholder?: string }) {
  const [text, setText] = useState(defaultValue);
  const [options, setOptions] = useState<string[]>([]);
  const list = useId();
  useEffect(() => {
    if (text.trim().length < 2 || options.includes(text)) return;
    const stop = new AbortController();
    const t = setTimeout(() => {
      fetch("/api/cities?q=" + encodeURIComponent(text), { signal: stop.signal }).then((r) => r.json()).then(setOptions).catch(() => {});
    }, 150);
    return () => { clearTimeout(t); stop.abort(); };
  }, [text]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <>
      <input id={id} name="city" value={text} onChange={(e) => setText(e.target.value)} list={list} autoComplete="off" placeholder={placeholder} />
      <datalist id={list}>{options.map((o) => <option key={o} value={o} />)}</datalist>
    </>
  );
}

type Progress = { status: string; stage: string; candidates: number; checked: number; kept: number };
export function SearchProgress({ id, initial }: { id: string; initial: Progress }) {
  const [p, setP] = useState(initial);
  const router = useRouter();
  useEffect(() => {
    const t = setInterval(async () => {
      const r = await fetch(`/api/search/${id}`).catch(() => null);
      if (!r?.ok) return;
      const next: Progress = await r.json();
      setP(next);
      if (next.status !== "running") { clearInterval(t); router.refresh(); }
    }, 1500);
    return () => clearInterval(t);
  }, [id, router]);
  const checking = p.stage !== "searching";
  return (
    <section className="progress" aria-live="polite">
      <h2>{checking ? `Reading each page: ${p.checked} of ${p.candidates}` : "Searching the web for judging roles"}</h2>
      <progress max={checking ? Math.max(p.candidates, 1) : undefined} value={checking ? p.checked : undefined} aria-label="Search progress" />
      <p>{checking ? `${p.kept} ${p.kept === 1 ? "has" : "have"} passed so far. We drop closed calls, pay-to-judge offers and anything we can't confirm.`
        : "Awards, competitions, journals, conferences, grants and more, wherever your field is judged. This can take a few minutes, and you can leave this page."}</p>
    </section>
  );
}

export function Editor({ to, gmail, demo, subject, body }: { to: string | null; gmail: string | null; demo: boolean; subject: string; body: string }) {
  const [s, setS] = useState(subject);
  const [b, setB] = useState(body);
  const [copied, setCopied] = useState(false);
  const area = useRef<HTMLTextAreaElement>(null);
  useEffect(() => { setS(subject); setB(body); }, [subject, body]);
  const compose = "https://mail.google.com/mail/?" + new URLSearchParams({ view: "cm", fs: "1", to: to ?? "", su: s, body: b });
  return (
    <>
      <div className="mail-row"><span>To</span><p>{to ?? "No address published. Paste this into their form."}</p></div>
      <div className="mail-row"><label htmlFor="subject">Subject</label>
      <input id="subject" name="subject" value={s} onChange={(e) => setS(e.target.value)} maxLength={200} required /></div>
      <label className="hide" htmlFor="body">Message</label>
      <textarea id="body" name="body" ref={area} value={b} onChange={(e) => setB(e.target.value)} rows={16} maxLength={8000} required />
      <div className="actions">
        {gmail && to && !demo && <button className="primary" name="act" value="send" data-confirm={`Send this to ${to} from ${gmail}?`}>Send from my Gmail</button>}
        {!gmail && to && !demo && <a className="button primary" href={compose} target="_blank" rel="noreferrer">Open in Gmail</a>}
        <button className={!to && !demo ? "primary" : ""} type="button" onClick={async () => {
          try { await navigator.clipboard.writeText(`${s}\n\n${b}`); setCopied(true); setTimeout(() => setCopied(false), 2000); } catch { area.current?.select(); }
        }}>{copied ? "Copied" : "Copy email"}</button>
        <button name="act" value="save">Save draft</button>
        {!demo && <button name="act" value="self">I sent it myself</button>}
      </div>
    </>
  );
}

/** Resume or LinkedIn. LinkedIn doesn't let apps read a profile from its address, so both routes end in a PDF. */
export function SourcePicker() {
  const [from, setFrom] = useState<"resume" | "linkedin">("resume");
  const [file, setFile] = useState("");
  return (
    <>
      <div className="switch" role="radiogroup" aria-label="Start with">
        {([["resume", "Resume"], ["linkedin", "LinkedIn"]] as const).map(([k, label]) => (
          <label key={k}><input type="radio" name="from" value={k} checked={from === k} onChange={() => setFrom(k)} /><span>{label}</span></label>
        ))}
      </div>
      {from === "linkedin" && <>
        <label htmlFor="link">LinkedIn address</label><input id="link" name="link" type="url" placeholder="https://www.linkedin.com/in/you" maxLength={300} />
        <p className="small">LinkedIn doesn&apos;t let apps read your profile from its address. On your profile, choose <b>More</b> or <b>Resources</b>, then <b>Save to PDF</b>, and add that file here.</p>
      </>}
      <label className="drop"><input type="file" name="cv" accept="application/pdf" onChange={(e) => setFile(e.target.files?.[0]?.name ?? "")} />
        <b>{file || (from === "resume" ? "Choose your resume" : "Choose your LinkedIn PDF")}</b><span>{file ? "Choose a different file" : "PDF, up to 4 MB. We read it once and don't keep the file."}</span></label>
    </>
  );
}

/** One line of the profile: value with Edit, or the inputs with Save. */
export function Row({ title, hint, value, action, children }: { title: string; hint?: string; value: ReactNode; action?: Action; children?: ReactNode }) {
  const [open, setOpen] = useState(false);
  const run: Action = async (prev, f) => {
    const r = await action!(prev, f);
    if (!r?.error) setOpen(false);
    return r;
  };
  return (
    <div className="row">
      <div><h3>{title}</h3>{hint && <p>{hint}</p>}</div>
      <div className="value">{open && action ? <Form action={run}>{children}<div className="actions"><button className="primary">Save</button><button type="button" onClick={() => setOpen(false)}>Cancel</button></div></Form> : value}</div>
      {action && !open && <button className="edit" onClick={() => setOpen(true)} aria-label={`Edit ${title.toLowerCase()}`}>Edit</button>}
    </div>
  );
}
export function NavLinks({ items }: { items: [string, string, string][] }) {
  const path = usePathname();
  return items.map(([href, label, icon]) => {
    const on = href === "/app" ? path === "/app" || path.startsWith("/app/o/") : path.startsWith(href);
    return <Link key={href} href={href} aria-current={on ? "page" : undefined}><Icon name={icon} />{label}</Link>;
  });
}
