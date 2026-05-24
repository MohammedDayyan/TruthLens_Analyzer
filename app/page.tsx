"use client";

import {
  AlertTriangle,
  BadgeCheck,
  CalendarDays,
  CheckCircle2,
  Clipboard,
  Copy,
  ExternalLink,
  FileDown,
  FileText,
  Gauge,
  History,
  Loader2,
  LogIn,
  LogOut,
  MessageSquareText,
  Newspaper,
  SearchCheck,
  ShieldQuestion,
  Sparkles,
  Upload,
  UserPlus,
  UserRound
} from "lucide-react";
import type { Session, User } from "@supabase/supabase-js";
import type { CSSProperties } from "react";
import { FormEvent, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { getSupabaseBrowser } from "@/lib/supabase";
import type { AnalysisResult } from "@/lib/types";

const examples = [
  {
    label: "Language policy",
    text: "Government secretly banned Punjabi in all schools."
  },
  {
    label: "Viral forward",
    text: "A viral message claims a new law will cancel all old property documents from next month."
  },
  {
    label: "Political headline",
    text: "A headline says the opposition admitted the economy is collapsing."
  }
];

const inputModes = [
  { id: "claim", label: "Claim", icon: FileText, source: "Public claim" },
  { id: "news", label: "News", icon: Newspaper, source: "News article or headline" },
  { id: "forward", label: "Forward", icon: MessageSquareText, source: "WhatsApp forward" },
  { id: "speech", label: "Speech", icon: Clipboard, source: "Speech or statement" }
];

type ApiResponse = {
  result: AnalysisResult;
  savedId: string | null;
  userId: string | null;
  persisted: boolean;
};

function scoreTone(score: number) {
  if (score >= 75) return "strong";
  if (score >= 45) return "medium";
  return "low";
}

function verdictTag(verdict: string) {
  const normalized = verdict.toLowerCase();

  if (normalized.includes("false") || normalized.includes("misleading")) return "High risk";
  if (normalized.includes("context") || normalized.includes("mixed") || normalized.includes("unclear")) return "Needs context";
  if (normalized.includes("true") || normalized.includes("supported")) return "Likely supported";
  return "Needs review";
}

function confidenceExplanation(score: number) {
  if (score >= 75) return "High confidence because the available signals strongly point in one direction.";
  if (score >= 45) return "Medium confidence because the claim has useful signals, but still needs more context.";
  return "Low confidence because the evidence is thin, conflicting, or missing important context.";
}

export default function Home() {
  const [inputText, setInputText] = useState(examples[0].text);
  const [sourceLabel, setSourceLabel] = useState("");
  const [activeMode, setActiveMode] = useState(inputModes[0].id);
  const [analysis, setAnalysis] = useState<ApiResponse | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [ocrLoading, setOcrLoading] = useState(false);
  const [authMessage, setAuthMessage] = useState("");
  const [session, setSession] = useState<Session | null>(null);
  const [user, setUser] = useState<User | null>(null);

  const supabase = useMemo(() => getSupabaseBrowser(), []);

  const characterCount = useMemo(() => inputText.trim().length, [inputText]);
  const activeModeMeta = inputModes.find((mode) => mode.id === activeMode) ?? inputModes[0];
  const readiness = Math.min(100, Math.round((characterCount / 300) * 100));

  useEffect(() => {
    if (!supabase) {
      return;
    }

    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setUser(data.session?.user ?? null);
    });

    const { data } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession);
      setUser(nextSession?.user ?? null);
    });

    return () => {
      data.subscription.unsubscribe();
    };
  }, [supabase]);

  async function submitAnalysis(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(session?.access_token ? { Authorization: `Bearer ${session.access_token}` } : {})
        },
        body: JSON.stringify({ inputText, sourceLabel })
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to analyze this text.");
      }

      setAnalysis(data);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  async function signOut() {
    if (!supabase) {
      return;
    }

    await supabase.auth.signOut();
    setAuthMessage("Signed out.");
  }

  async function extractTextFromImage(file: File | null) {
    if (!file) {
      return;
    }

    setError("");
    setOcrLoading(true);

    try {
      const formData = new FormData();
      formData.append("image", file);

      const response = await fetch("/api/ocr", {
        method: "POST",
        body: formData
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Unable to extract text from that image.");
      }

      setInputText(data.text);
      setSourceLabel(sourceLabel || "OCR image upload");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "OCR failed.");
    } finally {
      setOcrLoading(false);
    }
  }

  return (
    <main className="app-shell">
      <section className="workspace">
        <aside className="sidebar" aria-label="TruthLens overview">
          <div className="brand-lockup">
            <div className="logo-mark">
              <SearchCheck size={24} aria-hidden="true" />
            </div>
            <div>
              <p className="eyebrow1">TruthLens</p>
              <h1>Claim analyzer for messy public information</h1>
            </div>
          </div>

          <div className="pulse-panel">
            <span className="pulse-dot" />
            <div>
              <strong>{user ? "Account connected" : "Public mode"}</strong>
              <p>{user ? "New reports can be saved to your history." : "Sign in to attach reports to your account."}</p>
            </div>
          </div>

          <div className="signal-grid" aria-label="Analysis modules">
            <div>
              <Gauge size={18} aria-hidden="true" />
              <span>Bias score</span>
            </div>
            <div>
              <ShieldQuestion size={18} aria-hidden="true" />
              <span>Missing context</span>
            </div>
            <div>
              <AlertTriangle size={18} aria-hidden="true" />
              <span>Propaganda cues</span>
            </div>
            <div>
              <History size={18} aria-hidden="true" />
              <span>Saved runs</span>
            </div>
          </div>

          <div className="example-stack">
            <p>Try a sample</p>
            {examples.map((example) => (
              <button key={example.text} type="button" onClick={() => setInputText(example.text)}>
                <span>{example.label}</span>
                {example.text}
              </button>
            ))}
          </div>

          <section className="auth-panel" aria-label="Account">
            <div className="auth-heading">
              <UserRound size={18} aria-hidden="true" />
              <div>
                <p className="eyebrow">Account</p>
                <h2>{user ? "Signed in" : "Save your analysis history"}</h2>
              </div>
            </div>

            {user ? (
              <div className="signed-in-box">
                <span>{user.email}</span>
                <button type="button" onClick={signOut}>
                  <LogOut size={16} aria-hidden="true" />
                  Sign out
                </button>
              </div>
            ) : (
              <div className="auth-link-stack">
                <Link className="secondary-action" href="/signin">
                  <LogIn size={16} aria-hidden="true" />
                  Sign in
                </Link>
                <Link className="outline-action" href="/signup">
                  <UserPlus size={16} aria-hidden="true" />
                  Create account
                </Link>
              </div>
            )}

            {authMessage ? <p className="auth-message">{authMessage}</p> : null}
          </section>
        </aside>

        <section className="analysis-panel">
          <form className="input-console" onSubmit={submitAnalysis}>
            <div className="console-header">
              <div>
                <p className="eyebrow">Analyzer</p>
                <h2>Paste a claim, article excerpt, speech line, or WhatsApp forward</h2>
              </div>
              <span className="count-pill">{characterCount}/8000</span>
            </div>

            <div className="mode-switcher" aria-label="Content type">
              {inputModes.map((mode) => {
                const Icon = mode.icon;

                return (
                  <button
                    className={activeMode === mode.id ? "active" : ""}
                    key={mode.id}
                    type="button"
                    onClick={() => {
                      setActiveMode(mode.id);
                      if (!sourceLabel) {
                        setSourceLabel(mode.source);
                      }
                    }}
                  >
                    <Icon size={17} aria-hidden="true" />
                    {mode.label}
                  </button>
                );
              })}
            </div>

            <label className="field-label" htmlFor="sourceLabel">
              Source or platform
            </label>
            <input
              id="sourceLabel"
              value={sourceLabel}
              onChange={(event) => setSourceLabel(event.target.value)}
              placeholder="Example: WhatsApp forward, X post, news headline"
            />

            <label className="field-label" htmlFor="inputText">
              Text to analyze
            </label>
            <textarea
              id="inputText"
              value={inputText}
              onChange={(event) => setInputText(event.target.value)}
              placeholder="Paste public claim here..."
            />

            <label className="upload-dropzone" htmlFor="imageUpload">
              <Upload size={18} aria-hidden="true" />
              <span>{ocrLoading ? "Extracting text from image..." : "Upload screenshot for OCR"}</span>
              <input
                accept="image/*"
                disabled={ocrLoading}
                id="imageUpload"
                type="file"
                onChange={(event) => {
                  extractTextFromImage(event.target.files?.[0] ?? null);
                  event.currentTarget.value = "";
                }}
              />
            </label>

            <div className="readiness-strip">
              <div>
                <strong>{readiness < 35 ? "Add more context" : readiness < 80 ? "Ready for a quick read" : "Strong analysis input"}</strong>
                <span>{activeModeMeta.source}</span>
              </div>
              <div className="readiness-track" aria-hidden="true">
                <span style={{ width: `${readiness}%` }} />
              </div>
            </div>

            <button className="primary-action" disabled={loading || characterCount < 12} type="submit">
              {loading ? <Loader2 className="spin" size={18} aria-hidden="true" /> : <Sparkles size={18} aria-hidden="true" />}
              Analyze
            </button>

            {error ? <p className="error-message">{error}</p> : null}
          </form>

          <section className="result-surface" aria-live="polite">
            {analysis ? (
              <AnalysisView response={analysis} />
            ) : (
              <div className="empty-state">
                <BadgeCheck size={42} aria-hidden="true" />
                <h2>Results appear here</h2>
                <p>
                  TruthLens returns a structured read on factual support, manipulative framing, missing context,
                  reliability, and narrative perspectives.
                </p>
              </div>
            )}
          </section>
        </section>
      </section>
    </main>
  );
}

function AnalysisView({ response }: { response: ApiResponse }) {
  const { result } = response;
  const [copied, setCopied] = useState(false);
  const reportUrl = response.savedId ? `/report/${response.savedId}` : "";

  async function copyTakeaway() {
    await navigator.clipboard.writeText(result.shareableTakeaway);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  }

  function exportPdf() {
    window.print();
  }

  return (
    <div className="analysis-output">
      <div className="verdict-row">
        <div>
          <p className="eyebrow">Verdict</p>
          <h2>{result.verdict}</h2>
          <div className="status-strip" aria-label="Result status tags">
            <span className={`status-chip ${scoreTone(result.confidence)}`}>{verdictTag(result.verdict)}</span>
            <span className="status-chip neutral">{result.claims.length} claims checked</span>
            <span className="status-chip neutral">{result.missingContext.length} context gaps</span>
          </div>
        </div>
        <div className={`score-ring ${scoreTone(result.confidence)}`} style={{ "--score": `${result.confidence}%` } as CSSProperties}>
          <span>{result.confidence}</span>
          <small>confidence</small>
        </div>
      </div>

      <p className="summary">{result.summary}</p>

      <div className="confidence-note">
        <Gauge size={18} aria-hidden="true" />
        <span>{confidenceExplanation(result.confidence)}</span>
      </div>

      <div className="meter-row">
        <ScoreMeter label="Confidence" value={result.confidence} />
        <ScoreMeter label="Source reliability" value={result.sourceReliability.score} />
        <ScoreMeter label="Context gap" value={Math.max(10, Math.min(100, result.missingContext.length * 22))} inverted />
      </div>

      <div className="section-grid">
        <ResultBlock title="Extracted Claims" icon="check" items={result.claims.map((claim) => `${claim.status}: ${claim.text} - ${claim.reasoning}`)} />
        <ResultBlock title="Missing Context" icon="alert" items={result.missingContext} />
        <ResultBlock title="Bias Indicators" icon="gauge" items={result.biasIndicators} />
        <ResultBlock title="Propaganda Patterns" icon="alert" items={result.propagandaPatterns} />
      </div>

      <div className="advanced-grid">
        <TechniqueBlock items={result.manipulationTechniques} />
        <TimelineBlock items={result.evidenceTimeline} />
        <ToneBlock tone={result.toneAnalysis} />
        <ChecklistBlock items={result.credibilityChecklist} />
      </div>

      <div className="cross-check-panel">
        <h3>Source Cross-Checks</h3>
        <div>
          {result.sourceCrossChecks.map((link) => (
            <a href={link.url} key={link.label} rel="noreferrer" target="_blank">
              <ExternalLink size={15} aria-hidden="true" />
              {link.label}
            </a>
          ))}
        </div>
      </div>

      <div className="perspective-band">
        <h3>Community Notes Style Frames</h3>
        <dl>
          <div>
            <dt>Neutral</dt>
            <dd>{result.perspectiveFrames.neutral}</dd>
          </div>
          <div>
            <dt>Institutional</dt>
            <dd>{result.perspectiveFrames.governmentOrInstitutional}</dd>
          </div>
          <div>
            <dt>Critical</dt>
            <dd>{result.perspectiveFrames.oppositionOrCritical}</dd>
          </div>
          <div>
            <dt>International</dt>
            <dd>{result.perspectiveFrames.international}</dd>
          </div>
        </dl>
      </div>

      <div className="takeaway-row">
        <div>
          <p className="eyebrow">Reliability</p>
          <strong>{result.sourceReliability.score}/100</strong>
          <span>{result.sourceReliability.notes}</span>
        </div>
        <div>
          <p className="eyebrow">Shareable Takeaway</p>
          <strong>{result.shareableTakeaway}</strong>
          <span>{result.safetyNote}</span>
          <button className="copy-action" type="button" onClick={copyTakeaway}>
            <Copy size={15} aria-hidden="true" />
            {copied ? "Copied" : "Copy"}
          </button>
          <button className="copy-action" type="button" onClick={exportPdf}>
            <FileDown size={15} aria-hidden="true" />
            Export PDF
          </button>
          {reportUrl ? (
            <Link className="copy-action" href={reportUrl} target="_blank">
              <ExternalLink size={15} aria-hidden="true" />
              Share report
            </Link>
          ) : null}
        </div>
      </div>

      <p className="storage-note">
        {response.persisted
          ? response.userId
            ? `Saved to your Supabase account with id ${response.savedId}.`
            : `Saved anonymously in Supabase with id ${response.savedId}.`
          : "Supabase saving is not configured yet, so this run was not saved."}
      </p>
    </div>
  );
}

function TechniqueBlock({ items }: { items: AnalysisResult["manipulationTechniques"] }) {
  return (
    <div className="advanced-block">
      <h3>Manipulation Techniques</h3>
      {items.map((item, index) => (
        <div className="technique-row" key={`${item.name}-${index}`}>
          <span className={`severity-pill ${item.severity}`}>{item.severity}</span>
          <strong>{item.name}</strong>
          <p>{item.evidence}</p>
        </div>
      ))}
    </div>
  );
}

function TimelineBlock({ items }: { items: AnalysisResult["evidenceTimeline"] }) {
  return (
    <div className="advanced-block">
      <h3>Evidence Timeline</h3>
      {items.map((item, index) => (
        <div className="timeline-row" key={`${item.date}-${index}`}>
          <CalendarDays size={16} aria-hidden="true" />
          <div>
            <strong>{item.date}</strong>
            <span>{item.event}</span>
            <p>{item.relevance}</p>
          </div>
        </div>
      ))}
    </div>
  );
}

function ToneBlock({ tone }: { tone: AnalysisResult["toneAnalysis"] }) {
  return (
    <div className="advanced-block">
      <h3>Tone Analysis</h3>
      <div className="tone-meter">
        <div>
          <strong>{tone.overallTone}</strong>
          <span>{tone.emotionalIntensity}/100 intensity</span>
        </div>
        <div className="meter-track medium" aria-hidden="true">
          <span style={{ width: `${Math.max(4, Math.min(100, tone.emotionalIntensity))}%` }} />
        </div>
      </div>
      <p>{tone.notes}</p>
      {tone.loadedTerms.length > 0 ? (
        <div className="term-cloud">
          {tone.loadedTerms.map((term) => (
            <span key={term}>{term}</span>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function ChecklistBlock({ items }: { items: AnalysisResult["credibilityChecklist"] }) {
  return (
    <div className="advanced-block">
      <h3>Credibility Checklist</h3>
      {items.map((item) => (
        <div className={`checklist-row ${item.status}`} key={item.label}>
          <CheckCircle2 size={16} aria-hidden="true" />
          <div>
            <strong>{item.label}</strong>
            <p>{item.note}</p>
          </div>
        </div>
      ))}
    </div>
  );
}

function ScoreMeter({ label, value, inverted = false }: { label: string; value: number; inverted?: boolean }) {
  const tone = inverted ? scoreTone(100 - value) : scoreTone(value);

  return (
    <div className="score-meter">
      <div>
        <span>{label}</span>
        <strong>{value}</strong>
      </div>
      <div className={`meter-track ${tone}`} aria-hidden="true">
        <span style={{ width: `${Math.max(4, Math.min(100, value))}%` }} />
      </div>
    </div>
  );
}

function ResultBlock({ title, items, icon }: { title: string; items: string[]; icon: "check" | "alert" | "gauge" }) {
  const Icon = icon === "check" ? CheckCircle2 : icon === "gauge" ? Gauge : AlertTriangle;

  return (
    <div className="result-block">
      <h3>{title}</h3>
      <ul>
        {items.map((item, index) => (
          <li key={`${title}-${index}`}>
            <Icon size={15} aria-hidden="true" />
            <span>{item}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
