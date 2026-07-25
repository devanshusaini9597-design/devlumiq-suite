'use client';

import { useEffect, useRef, useState } from 'react';
import { Loader2, Sparkles, FileText, ClipboardCheck, Clock, Bot } from 'lucide-react';
import { useToast } from '@/components/ui/Toast';

export type ScorecardSuggestion = {
  name: string;
  suggestedScore: number;
  rationale: string;
};

type KeyMoment = {
  label: string;
  startMs?: number;
  endMs?: number;
  at?: string;
};

interface Props {
  interviewId: string;
  /** Apply AI suggestions into the scorecard form — does not auto-submit */
  onApplySuggestions?: (suggestions: ScorecardSuggestion[]) => void;
}

function formatMs(ms?: number) {
  if (ms == null || Number.isNaN(ms)) return '';
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${m}:${s.toString().padStart(2, '0')}`;
}

export function InterviewTranscriptPanel({ interviewId, onApplySuggestions }: Props) {
  const toast = useToast();
  const [consent, setConsent] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [aiSummary, setAiSummary] = useState('');
  const [suggestions, setSuggestions] = useState<ScorecardSuggestion[]>([]);
  const [keyMoments, setKeyMoments] = useState<KeyMoment[]>([]);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [highlightLabel, setHighlightLabel] = useState<string | null>(null);
  const [videoLink, setVideoLink] = useState('');
  const [botStatus, setBotStatus] = useState<string | null>(null);
  const [botConfigured, setBotConfigured] = useState(false);
  const transcriptRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    Promise.all([
      fetch(`/api/interviews/${interviewId}/transcript`, { credentials: 'include' }).then((r) =>
        r.ok ? r.json() : null,
      ),
      fetch(`/api/interviews/${interviewId}/meeting-bot`, { credentials: 'include' }).then((r) =>
        r.ok ? r.json() : null,
      ),
    ])
      .then(([d, bot]) => {
        if (d) {
          setConsent(!!d.interview?.recordingConsent);
          setTranscript(d.transcript?.rawTranscript || '');
          setAiSummary(d.transcript?.aiSummary || d.interview?.feedbackSummary || '');
          setSuggestions(
            Array.isArray(d.transcript?.scorecardSuggestions) ? d.transcript.scorecardSuggestions : [],
          );
          const moments = Array.isArray(d.transcript?.timestamps) ? d.transcript.timestamps : [];
          setKeyMoments(moments);
          if (typeof d.interview?.videoLink === 'string') setVideoLink(d.interview.videoLink);
          if (d.interview?.meetingBotStatus) setBotStatus(d.interview.meetingBotStatus);
        }
        if (bot) {
          setBotConfigured(!!bot.configured);
          if (bot.status) setBotStatus(bot.status);
          if (typeof bot.videoLink === 'string' && bot.videoLink) setVideoLink(bot.videoLink);
          if (typeof bot.recordingConsent === 'boolean') setConsent(bot.recordingConsent);
        }
      })
      .finally(() => setLoading(false));
  }, [interviewId]);

  const saveTranscript = async () => {
    setBusy(true);
    try {
      const res = await fetch(`/api/interviews/${interviewId}/transcript`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          rawTranscript: transcript,
          recordingConsent: true,
          source: 'manual',
          timestamps: keyMoments,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Save failed');
      setConsent(true);
      toast.success('Saved', 'Transcript stored with recording consent');
    } catch (e: unknown) {
      toast.error('Error', e instanceof Error ? e.message : 'Failed');
    } finally {
      setBusy(false);
    }
  };

  const sendMeetingBot = async () => {
    setBusy(true);
    try {
      const res = await fetch(`/api/interviews/${interviewId}/meeting-bot`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          videoLink: videoLink.trim() || undefined,
          recordingConsent: consent,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Failed to send bot');
      setConsent(true);
      setBotStatus(data.status || 'joining');
      toast.success('Meeting bot sent', data.botId ? `Bot ${data.botId.slice(0, 8)}… joining` : 'Joining meeting');
    } catch (e: unknown) {
      toast.error('Meeting bot', e instanceof Error ? e.message : 'Failed');
    } finally {
      setBusy(false);
    }
  };

  const runAi = async () => {
    setBusy(true);
    try {
      const res = await fetch(`/api/interviews/${interviewId}/ai-summary`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ applySummary: true }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'AI failed');
      setAiSummary(data.summary?.feedbackSummary || '');
      setSuggestions(data.summary?.scorecardSuggestions || []);
      const moments: KeyMoment[] =
        (Array.isArray(data.summary?.keyMoments) && data.summary.keyMoments.length
          ? data.summary.keyMoments
          : Array.isArray(data.transcript?.timestamps)
            ? data.transcript.timestamps
            : keyMoments) || [];
      setKeyMoments(moments);
      toast.success('AI summary ready', 'Review suggestions before submitting scorecards');
    } catch (e: unknown) {
      toast.error('AI summary', e instanceof Error ? e.message : 'Failed');
    } finally {
      setBusy(false);
    }
  };

  const applyToForm = () => {
    if (!onApplySuggestions || suggestions.length === 0) return;
    onApplySuggestions(suggestions);
    toast.success('Prefill applied', 'Scores and notes filled — review, then Save Scores');
  };

  const jumpToMoment = (m: KeyMoment) => {
    setHighlightLabel(m.label);
    const el = transcriptRef.current;
    if (!el || !m.label) return;
    const idx = transcript.toLowerCase().indexOf(m.label.toLowerCase().slice(0, 40));
    if (idx >= 0) {
      el.focus();
      el.setSelectionRange(idx, Math.min(transcript.length, idx + m.label.length));
      // Approximate scroll
      const ratio = idx / Math.max(1, transcript.length);
      el.scrollTop = ratio * el.scrollHeight;
    }
    setTimeout(() => setHighlightLabel(null), 2500);
  };

  if (loading) {
    return (
      <div className="flex items-center gap-2 text-sm text-stone-500 p-4">
        <Loader2 className="w-4 h-4 animate-spin" /> Loading transcript…
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-stone-200 bg-white shadow-[var(--shadow-card)] overflow-hidden">
      <div className="px-4 py-3.5 border-b border-stone-100 bg-gradient-to-r from-brand-50/60 to-white flex items-center gap-2.5">
        <div className="w-8 h-8 rounded-xl bg-brand-600 text-white flex items-center justify-center shadow-sm shadow-brand-500/25">
          <FileText className="w-4 h-4" />
        </div>
        <div>
          <h3 className="text-sm font-bold text-stone-900">Interview transcript & AI notes</h3>
          <p className="text-[11px] text-stone-500">Consent · meeting bot · summarize · scorecard</p>
        </div>
      </div>

      <div className="p-4 space-y-4">
        <section className="rounded-xl border border-stone-100 bg-stone-50/70 p-3 space-y-2">
          <p className="text-[11px] font-bold uppercase tracking-wider text-stone-400">1 · Consent</p>
          <label className="flex items-center gap-2.5 text-sm text-stone-700 cursor-pointer">
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
              className="accent-brand-600 w-4 h-4"
            />
            Recording / transcript consent captured
          </label>
        </section>

        <section className="space-y-2">
          <p className="text-[11px] font-bold uppercase tracking-wider text-stone-400">2 · Meeting bot</p>
          <label className="text-xs font-medium text-stone-600">Meeting URL (Zoom / Meet / Teams)</label>
          <input
            type="url"
            value={videoLink}
            onChange={(e) => setVideoLink(e.target.value)}
            placeholder="https://meet.google.com/… or Zoom / Teams link"
            className="w-full rounded-xl border border-stone-200 px-3 py-2.5 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/15"
          />
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={busy || !consent || !videoLink.trim()}
              onClick={() => void sendMeetingBot()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-brand-600 text-white text-xs font-semibold disabled:opacity-50 hover:bg-brand-700 shadow-sm shadow-brand-500/20"
            >
              {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Bot className="w-3.5 h-3.5" />}
              Send meeting bot
            </button>
            {botStatus && (
              <span className="text-[11px] font-semibold text-brand-700 bg-brand-50 border border-brand-100 px-2 py-1 rounded-lg capitalize">
                Bot: {botStatus}
              </span>
            )}
          </div>
          <p className="text-[11px] text-stone-400 leading-relaxed">
            {botConfigured
              ? 'Meeting bot is ready — paste a Zoom, Meet, or Teams link and send.'
              : 'To auto-join meetings, add your meeting-bot API key in Settings → API Keys.'}
          </p>
        </section>

        <section className="space-y-2">
          <p className="text-[11px] font-bold uppercase tracking-wider text-stone-400">3 · Transcript</p>
          <textarea
            ref={transcriptRef}
            value={transcript}
            onChange={(e) => setTranscript(e.target.value)}
            rows={6}
            placeholder="Paste Zoom/Meet/Teams transcript or webhook payload text…"
            className={`w-full rounded-xl border px-3 py-2.5 text-sm outline-none focus:border-brand-500 focus:ring-2 focus:ring-brand-500/15 ${
              highlightLabel ? 'border-amber-400 ring-2 ring-amber-200' : 'border-stone-200'
            }`}
          />
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={busy || !transcript.trim() || !consent}
              onClick={() => void saveTranscript()}
              className="px-3.5 py-2 rounded-xl border border-stone-200 text-xs font-semibold text-stone-700 hover:border-brand-300 disabled:opacity-50"
            >
              Save transcript
            </button>
            <button
              type="button"
              disabled={busy || !transcript.trim()}
              onClick={() => void runAi()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-brand-600 text-white text-xs font-semibold disabled:opacity-50 hover:bg-brand-700"
            >
              {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Sparkles className="w-3.5 h-3.5" />}
              AI summarize
            </button>
          </div>
        </section>

        {keyMoments.length > 0 && (
          <section className="space-y-1.5">
            <p className="text-[11px] font-bold text-stone-400 uppercase flex items-center gap-1 tracking-wider">
              <Clock className="w-3.5 h-3.5" /> Key moments
            </p>
            <ul className="space-y-1">
              {keyMoments.map((m, i) => (
                <li key={i}>
                  <button
                    type="button"
                    onClick={() => jumpToMoment(m)}
                    className={`w-full text-left text-xs rounded-xl border px-2.5 py-2 flex items-center gap-2 hover:bg-brand-50 hover:border-brand-200 transition-colors ${
                      highlightLabel === m.label ? 'border-amber-300 bg-amber-50' : 'border-stone-100'
                    }`}
                  >
                    <span className="font-mono text-stone-500 tabular-nums w-12 flex-shrink-0">
                      {formatMs(m.startMs) || m.at || '—'}
                    </span>
                    <span className="text-stone-800 font-medium">{m.label || 'Moment'}</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}

        {aiSummary && (
          <div className="rounded-xl bg-gradient-to-br from-brand-50/80 to-stone-50 border border-brand-100/80 p-3.5 text-sm text-stone-700">
            <p className="text-[11px] font-bold text-brand-700 uppercase tracking-wider mb-1.5">Suggested feedback</p>
            {aiSummary}
          </div>
        )}

        {suggestions.length > 0 && (
          <section className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <p className="text-[11px] font-bold text-stone-400 uppercase tracking-wider">
                Scorecard suggestions
              </p>
              {onApplySuggestions && (
                <button
                  type="button"
                  onClick={applyToForm}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-[11px] font-semibold hover:bg-amber-100"
                >
                  <ClipboardCheck className="w-3.5 h-3.5" />
                  Prefill scorecard
                </button>
              )}
            </div>
            {suggestions.map((s, i) => (
              <div
                key={i}
                className="text-xs rounded-xl border border-stone-100 bg-stone-50/50 px-3 py-2 flex justify-between gap-2"
              >
                <span>
                  <strong className="text-stone-900">{s.name}</strong>
                  <span className="text-stone-500"> — {s.rationale}</span>
                </span>
                <span className="font-bold text-brand-700 tabular-nums flex-shrink-0">{s.suggestedScore}/5</span>
              </div>
            ))}
          </section>
        )}
      </div>
    </div>
  );
}
