import Link from "next/link";
import { ExternalLink, SearchCheck } from "lucide-react";
import type { CSSProperties } from "react";
import { getSupabaseAdmin } from "@/lib/supabase";
import type { AnalysisResult } from "@/lib/types";

type ReportPageProps = {
  params: Promise<{ id: string }>;
};

export default async function ReportPage({ params }: ReportPageProps) {
  const { id } = await params;
  const supabase = getSupabaseAdmin();

  if (!supabase) {
    return <ReportMessage title="Reports are not configured" message="Supabase admin access is needed to load public reports." />;
  }

  const { data, error } = await supabase
    .from("analyses")
    .select("created_at,input_text,source_label,result")
    .eq("id", id)
    .single();

  if (error || !data) {
    return <ReportMessage title="Report not found" message="This report may not exist, or it may not be available anymore." />;
  }

  const result = data.result as AnalysisResult;
  const crossChecks = Array.isArray(result.sourceCrossChecks) ? result.sourceCrossChecks : [];

  return (
    <main className="app-shell report-shell">
      <article className="result-surface report-card">
        <Link className="brand-return" href="/">
          <span className="logo-mark small">
            <SearchCheck size={20} aria-hidden="true" />
          </span>
          TruthLens
        </Link>

        <div className="verdict-row">
          <div>
            <p className="eyebrow">Shared Report</p>
            <h1>{result.verdict}</h1>
            <p className="auth-copy">
              {new Date(data.created_at).toLocaleString()} · {data.source_label || "Unknown source"}
            </p>
          </div>
          <div className="score-ring" style={{ "--score": `${result.confidence}%` } as CSSProperties}>
            <span>{result.confidence}</span>
            <small>confidence</small>
          </div>
        </div>

        <p className="summary">{result.summary}</p>

        <section className="result-block">
          <h3>Decomposed Claims</h3>
          <ul>
            {result.claims.map((claim) => (
              <li key={claim.text}>
                <span>{claim.status}: {claim.text} - {claim.reasoning}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="cross-check-panel">
          <h3>Verification Links</h3>
          <div>
            {crossChecks.map((link) => (
              <a href={link.url} key={link.label} rel="noreferrer" target="_blank">
                <ExternalLink size={15} aria-hidden="true" />
                {link.label}
              </a>
            ))}
            {crossChecks.length === 0 ? <span className="auth-copy">No verification links were saved for this report.</span> : null}
          </div>
        </section>

        <section className="perspective-band">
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
        </section>

        <p className="storage-note">{result.safetyNote}</p>
      </article>
    </main>
  );
}

function ReportMessage({ title, message }: { title: string; message: string }) {
  return (
    <main className="auth-page-shell">
      <section className="auth-card">
        <Link className="brand-return" href="/">
          <span className="logo-mark small">
            <SearchCheck size={20} aria-hidden="true" />
          </span>
          TruthLens
        </Link>
        <div>
          <p className="eyebrow">Shared Report</p>
          <h1>{title}</h1>
        </div>
        <p className="auth-copy">{message}</p>
      </section>
    </main>
  );
}
