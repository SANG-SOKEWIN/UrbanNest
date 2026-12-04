"use client";

import { ArrowUp, RotateCcw, SlidersHorizontal, X } from "lucide-react";
import { Noto_Sans_Khmer } from "next/font/google";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Blocks } from "@/components/concierge/Blocks";
import { GuidedSearch } from "@/components/concierge/GuidedSearch";
import { askConcierge, conciergeStatus, guidedSearch } from "@/lib/concierge/actions";
import { summarise } from "@/lib/concierge/reply";
import { emptyCriteria, MAX_HISTORY, MAX_MESSAGE, type Block, type Criteria, type Lang, type Turn } from "@/lib/concierge/types";
import { UI } from "@/lib/concierge/ui-text";

const khmer = Noto_Sans_Khmer({ subsets: ["khmer"], weight: ["400", "600"], variable: "--font-khmer", preload: false });

export type Message = { from: "visitor"; text: string } | { from: "concierge"; blocks: Block[]; lang: Lang };

const hasKhmer = (text: string) => /[ក-៿]/.test(text);

/** Conversation state lives only in memory: closing the tab discards it. */
export function Panel({ open, onClose }: { open: boolean; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const end = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLTextAreaElement>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [criteria, setCriteria] = useState<Criteria>(emptyCriteria);
  const [chosen, setChosen] = useState<Lang | null>(null);
  const [detected, setDetected] = useState<Lang>("en");
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState<string | null>(null);
  const [ai, setAi] = useState<Turn["ai"] | null>(null);
  const [guided, setGuided] = useState(false);
  const [offer, setOffer] = useState<Awaited<ReturnType<typeof conciergeStatus>> | null>(null);
  /** Null until the visitor chooses. Held in memory only. */
  const [consent, setConsent] = useState<boolean | null>(null);
  const [testerCode, setTesterCode] = useState("");
  const history = useRef<string[]>([]);
  const lang = chosen ?? detected;
  const text = UI[lang];

  // Full-screen and modal on phones; a corner panel that leaves the page usable on larger screens.
  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (!open) {
      if (element.open) element.close();
      return;
    }
    if (!element.open) {
      if (window.matchMedia("(max-width: 639px)").matches) element.showModal();
      else element.show();
      field.current?.focus();
    }
  }, [open]);

  useEffect(() => {
    end.current?.scrollIntoView({ block: "end" });
  }, [messages, busy, failed, guided]);

  const runGuided = async (wanted: Criteria) => {
    setGuided(false);
    setFailed(null);
    setBusy(true);
    setMessages((m) => [...m, { from: "visitor", text: summarise(wanted, lang) }]);
    try {
      const turn = await guidedSearch(wanted, lang);
      setCriteria(turn.criteria);
      setMessages((m) => [...m, { from: "concierge", blocks: turn.blocks, lang }]);
    } catch {
      setMessages((m) => [...m, { from: "concierge", blocks: [{ kind: "text", text: text.failed }], lang }]);
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    // If the check fails the concierge simply stays in basic mode.
    conciergeStatus().then(setOffer).catch(() => setOffer({ offered: false, testerOnly: false, testerCode: false, region: true }));
  }, []);

  // A phone panel covers the page, so it closes when a link leads elsewhere.
  const leave = () => {
    if (dialog.current?.matches(":modal")) dialog.current.close();
  };

  const send = async (value: string, repeat = false) => {
    const message = value.trim().slice(0, MAX_MESSAGE);
    if (!message || busy) return;
    if (!chosen) setDetected(hasKhmer(message) ? "km" : "en");
    if (!repeat) setMessages((m) => [...m, { from: "visitor", text: message }]);
    setDraft("");
    setFailed(null);
    setBusy(true);
    try {
      const turn = await askConcierge({ message, criteria, lang: chosen, history: history.current, consent: consent === true, testerCode });
      history.current = [...history.current, message].slice(-MAX_HISTORY);
      setCriteria(turn.criteria);
      setDetected(turn.lang);
      setAi(turn.ai);
      setMessages((m) => [...m, { from: "concierge", blocks: turn.blocks, lang: turn.lang }]);
    } catch {
      setFailed(message);
    } finally {
      setBusy(false);
    }
  };

  const reset = () => {
    history.current = [];
    setMessages([]);
    setCriteria(emptyCriteria);
    setFailed(null);
    setAi(null);
    setGuided(false);
    field.current?.focus();
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    send(draft);
  };

  const testerField = (
    <label className="mb-2 block font-bold">{text.tester}
      <input type="password" autoComplete="off" value={testerCode} onChange={(e) => setTesterCode(e.target.value)} className="mt-1 block min-h-11 w-full border border-line bg-white px-3 text-base font-normal" />
    </label>
  );

  const iconButton = "flex size-11 shrink-0 items-center justify-center text-ivory hover:bg-ivory/10";

  return (
    <dialog
      ref={dialog}
      lang={lang}
      aria-label={text.title}
      onClose={(e) => e.target === e.currentTarget && onClose()}
      onKeyDown={(e) => e.key === "Escape" && !e.defaultPrevented && (e.target as HTMLElement).closest("dialog") === dialog.current && dialog.current?.close()}
      className={`${khmer.variable} fixed inset-0 z-40 m-0 h-dvh max-h-none w-full max-w-none flex-col bg-ivory p-0 text-charcoal shadow-2xl shadow-black/30 open:flex sm:inset-auto sm:right-6 sm:bottom-6 sm:h-[min(42rem,calc(100dvh-3rem))] sm:w-[25rem] sm:border sm:border-line`}
      style={{ fontFamily: "var(--font-manrope), var(--font-khmer), system-ui, sans-serif" }}
    >
      {/* Not <header>: beside the page that would announce a second page banner. */}
      <div className="flex items-center gap-1 bg-forest-deep py-2 pr-2 pl-4 text-ivory">
        <div className="min-w-0 flex-1">
          <h2 className="truncate font-sans text-[0.9375rem] font-bold">{text.title}</h2>
          <p className="truncate text-xs text-ivory/80">{text.subtitle}</p>
        </div>
        <button type="button" className="min-h-11 px-2 text-sm font-semibold text-ivory hover:bg-ivory/10" lang={lang === "en" ? "km" : "en"} onClick={() => setChosen(lang === "en" ? "km" : "en")}>
          {lang === "en" ? "ខ្មែរ" : "English"}
        </button>
        <button type="button" aria-label={text.reset} title={text.reset} className={iconButton} onClick={reset}><RotateCcw aria-hidden size={18} /></button>
        <button type="button" aria-label={text.close} className={iconButton} onClick={() => dialog.current?.close()}><X aria-hidden size={20} /></button>
      </div>

      <p role="status" aria-live="polite" className="border-b border-line bg-sand px-4 py-1.5 text-xs leading-5">
        {ai ? text.status[ai.mode === "on" ? "on" : ai.reason] : offer && !offer.offered ? text.status[offer.region ? "off" : "region"] : text.demo}
        {offer?.offered && consent !== null && (
          <button type="button" className="-my-1.5 ml-2 inline-flex min-h-11 items-center font-bold text-forest underline" onClick={() => { setConsent(null); setAi(null); }}>{text.settings}</button>
        )}
      </p>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4" role="log" aria-label={text.chat} tabIndex={0}>
        <p className="max-w-[90%] border border-line bg-white p-3 text-sm leading-6">{text.welcome}</p>
        {offer?.offered && consent === null && (
          <section aria-label={text.consentTitle} className="mt-3 border border-forest bg-sand/60 p-3 text-sm leading-6">
            <h3 className="font-sans font-bold">{text.consentTitle}</h3>
            <p className="mt-1">{text.consentText}</p>
            <a href="/privacy" target="_blank" className="inline-flex min-h-11 items-center font-bold text-forest underline">{text.privacy}</a>
            {offer.testerOnly ? testerField : offer.testerCode && (
              <details className="mb-2">
                <summary className="min-h-11 cursor-pointer py-2.5 font-bold text-forest">{text.tester}</summary>
                {testerField}
              </details>
            )}
            <div className="grid gap-2">
              <button type="button" onClick={() => setConsent(true)} className="min-h-11 bg-forest px-3 font-bold text-ivory hover:bg-forest-deep">{text.consentAccept}</button>
              <button type="button" onClick={() => setConsent(false)} className="min-h-11 border border-forest px-3 font-bold text-forest">{text.consentDecline}</button>
            </div>
          </section>
        )}
        {messages.length === 0 && (
          <ul className="mt-3 space-y-2">
            {text.starters.map((starter) => (
              <li key={starter}>
                <button type="button" onClick={() => send(starter)} className="min-h-11 w-full border border-line px-3 py-2 text-left text-sm text-forest hover:border-forest hover:bg-white">{starter}</button>
              </li>
            ))}
          </ul>
        )}
        {messages.map((message, i) =>
          message.from === "visitor" ? (
            <p key={i} className="mt-3 ml-auto w-fit max-w-[85%] bg-forest p-3 text-sm leading-6 break-words whitespace-pre-wrap text-ivory">{message.text}</p>
          ) : (
            <Blocks key={i} blocks={message.blocks} criteria={criteria} lang={message.lang} onSend={send} onNavigate={leave} />
          ),
        )}
        {busy && <p role="status" className="mt-3 w-fit border border-line bg-white px-3 py-2 text-sm text-stone"><span className="motion-safe:animate-pulse">{text.thinking}…</span></p>}
        {failed && (
          <div role="alert" className="mt-3 border border-red-800 p-3 text-sm">
            <p>{text.failed}</p>
            <button type="button" className="mt-1 min-h-11 font-semibold text-forest underline" onClick={() => send(failed, true)}>{text.retry}</button>
          </div>
        )}
        {guided && <GuidedSearch lang={lang} onSearch={runGuided} />}
        <div ref={end} />
      </div>

      <form onSubmit={submit} className="border-t border-line bg-white p-2 pb-[max(0.5rem,env(safe-area-inset-bottom))]">
        <div className="flex items-end gap-2">
          <textarea
            ref={field}
            rows={2}
            value={draft}
            maxLength={MAX_MESSAGE}
            aria-label={text.placeholder}
            placeholder={text.placeholder}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              // Enter sends; Shift+Enter adds a line. Khmer and other input methods are left to finish composing.
              if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                send(draft);
              }
            }}
            className="min-h-11 flex-1 resize-none border border-line px-3 py-2 text-base leading-6 sm:text-sm"
          />
          <button type="submit" aria-label={text.send} disabled={busy || !draft.trim()} className="flex size-11 shrink-0 items-center justify-center bg-forest text-ivory disabled:opacity-40">
            <ArrowUp aria-hidden size={20} />
          </button>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-x-3 px-1">
          <button type="button" aria-expanded={guided} onClick={() => setGuided(!guided)} className="flex min-h-11 items-center gap-1.5 text-sm font-bold text-forest">
            <SlidersHorizontal aria-hidden size={15} />{text.guided}
          </button>
          <p className="min-w-0 flex-1 text-right text-xs leading-4 text-stone">{text.warning}</p>
        </div>
      </form>
    </dialog>
  );
}
