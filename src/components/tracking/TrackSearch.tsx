"use client";

import { useState, type FormEvent } from "react";
import { ArrowUpRight, LockKey, Ticket } from "@phosphor-icons/react";
import { useLocale } from "@/lib/i18n/context";
import { usePageTransition } from "@/components/transitions/context";

export function TrackSearch() {
  const { dict } = useLocale();
  const copy = dict.tracking;
  const { navigate } = usePageTransition();
  const [code, setCode] = useState("");
  const [submitting, setSubmitting] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const normalized = code.trim().toUpperCase();
    if (!normalized || submitting) return;
    setSubmitting(true);
    try { await navigate(`/track/${encodeURIComponent(normalized)}`); } finally { setSubmitting(false); }
  }
  return <section className="tracking-search">
    <div className="tracking-intro" data-track-enter><p className="tracking-eyebrow">{copy.eyebrow}</p><h1>{copy.heading}</h1><p className="tracking-lead">{copy.lead}</p><span className="tracking-intro-rule" aria-hidden="true" /></div>
    <div className="tracking-paper tracking-search-card" data-track-enter>
      <div className="tracking-card-top"><Ticket size={24} weight="light" aria-hidden="true" /><span className="tracking-micro">NICHA / 01</span></div>
      <h2>{copy.searchTitle}</h2><p className="tracking-muted">{copy.searchLead}</p>
      <form onSubmit={submit} className="tracking-search-form"><label htmlFor="guest-track-code" className="tracking-field-label">{copy.codeLabel}</label><input id="guest-track-code" name="code" required maxLength={80} autoComplete="off" autoCapitalize="characters" spellCheck={false} value={code} onChange={event => setCode(event.target.value)} placeholder={copy.placeholder} /><button disabled={submitting} type="submit" className="tracking-primary">{copy.find}<ArrowUpRight size={20} aria-hidden="true" /></button></form>
      <div className="tracking-perforation" aria-hidden="true" />
      <div className="tracking-privacy"><LockKey size={19} weight="light" aria-hidden="true" /><div><p>{copy.privacyTitle}</p><p className="tracking-muted">{copy.privacy}</p></div></div>
    </div>
  </section>;
}
