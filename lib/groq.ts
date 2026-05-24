import type { AnalysisResult } from "@/lib/types";

const GROQ_CHAT_COMPLETIONS_URL = "https://api.groq.com/openai/v1/chat/completions";

function buildCrossCheckLinks(input: string, claims?: AnalysisResult["claims"]): AnalysisResult["sourceCrossChecks"] {
  const mainClaim = claims?.[0]?.text || input;
  const query = encodeURIComponent(mainClaim.slice(0, 220));

  return [
    { label: "Google Search", url: `https://www.google.com/search?q=${query}` },
    { label: "Google News", url: `https://news.google.com/search?q=${query}` },
    { label: "Wikipedia", url: `https://en.wikipedia.org/w/index.php?search=${query}` },
    { label: "Fact Check Explorer", url: `https://toolbox.google.com/factcheck/explorer/search/${query}` },
    { label: "Government domains", url: `https://www.google.com/search?q=${query}+site%3Agov` }
  ];
}

const fallbackResult = (input: string): AnalysisResult => ({
  verdict: "unclear",
  confidence: 35,
  summary: "The claim needs external verification before it can be treated as reliable.",
  claims: [
    {
      text: input.slice(0, 220),
      status: "needs context",
      reasoning: "No live source search is configured in this MVP, so the model can only inspect language, framing, and internal consistency."
    }
  ],
  biasIndicators: ["Potentially incomplete context"],
  propagandaPatterns: ["No strong pattern identified from text alone"],
  manipulationTechniques: [
    {
      name: "Missing verification",
      evidence: "The text does not provide primary sources or enough context to validate the claim.",
      severity: "medium"
    }
  ],
  missingContext: ["Primary source documents", "Reporting from multiple independent outlets", "Dates, location, and named institutions"],
  evidenceTimeline: [
    {
      date: "Unknown",
      event: "The claim does not include enough dated evidence to build a reliable timeline.",
      relevance: "Ask for dates, source links, and the original statement before sharing."
    }
  ],
  toneAnalysis: {
    overallTone: "Cautionary",
    emotionalIntensity: 45,
    loadedTerms: [],
    notes: "The text cannot be rated strongly without source context."
  },
  credibilityChecklist: [
    { label: "Named source", status: "missing", note: "No primary source is visible in the submitted text." },
    { label: "Date and location", status: "warning", note: "Timeline details should be checked before trusting the claim." },
    { label: "Independent confirmation", status: "missing", note: "Look for at least two credible sources." },
    { label: "Original quote or document", status: "missing", note: "A screenshot or forwarded message is not enough by itself." }
  ],
  sourceCrossChecks: buildCrossCheckLinks(input),
  sourceReliability: {
    score: 40,
    notes: "Reliability cannot be scored strongly without a known source and corroborating citations."
  },
  perspectiveFrames: {
    neutral: "A claim has been made and should be checked against primary sources.",
    governmentOrInstitutional: "Institutions may frame the issue around procedure, policy, or security considerations.",
    oppositionOrCritical: "Critics may frame the issue around accountability, rights, or political motivation.",
    international: "External observers would likely look for legal context, human impact, and independent verification."
  },
  shareableTakeaway: "Treat this as unverified until primary sources or credible reporting support it.",
  safetyNote: "AI analysis can miss facts. Use this as a critical reading aid, not a final fact-check verdict."
});

function extractJson(content: string) {
  const fenced = content.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const raw = fenced?.[1] ?? content;
  const start = raw.indexOf("{");
  const end = raw.lastIndexOf("}");

  if (start === -1 || end === -1 || end <= start) {
    throw new Error("Groq response did not include JSON.");
  }

  return JSON.parse(raw.slice(start, end + 1));
}

function normalizeResult(result: Partial<AnalysisResult>, input: string): AnalysisResult {
  const fallback = fallbackResult(input);
  const claims = Array.isArray(result.claims) && result.claims.length > 0 ? result.claims : fallback.claims;

  return {
    verdict: result.verdict ?? fallback.verdict,
    confidence: Math.max(0, Math.min(100, Number(result.confidence ?? fallback.confidence))),
    summary: result.summary ?? fallback.summary,
    claims,
    biasIndicators: Array.isArray(result.biasIndicators) ? result.biasIndicators : fallback.biasIndicators,
    propagandaPatterns: Array.isArray(result.propagandaPatterns) ? result.propagandaPatterns : fallback.propagandaPatterns,
    manipulationTechniques: Array.isArray(result.manipulationTechniques) ? result.manipulationTechniques : fallback.manipulationTechniques,
    missingContext: Array.isArray(result.missingContext) ? result.missingContext : fallback.missingContext,
    evidenceTimeline: Array.isArray(result.evidenceTimeline) ? result.evidenceTimeline : fallback.evidenceTimeline,
    toneAnalysis: result.toneAnalysis ?? fallback.toneAnalysis,
    credibilityChecklist: Array.isArray(result.credibilityChecklist) ? result.credibilityChecklist : fallback.credibilityChecklist,
    sourceCrossChecks: Array.isArray(result.sourceCrossChecks) && result.sourceCrossChecks.length > 0
      ? result.sourceCrossChecks
      : buildCrossCheckLinks(input, claims),
    sourceReliability: result.sourceReliability ?? fallback.sourceReliability,
    perspectiveFrames: result.perspectiveFrames ?? fallback.perspectiveFrames,
    shareableTakeaway: result.shareableTakeaway ?? fallback.shareableTakeaway,
    safetyNote: result.safetyNote ?? fallback.safetyNote
  };
}

export async function analyzeWithGroq(input: string, sourceLabel?: string): Promise<AnalysisResult> {
  const apiKey = process.env.GROQ_API_KEY;

  if (!apiKey) {
    return fallbackResult(input);
  }

  const model = process.env.GROQ_MODEL || "llama-3.3-70b-versatile";

  const response = await fetch(GROQ_CHAT_COMPLETIONS_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json"
    },
    body: JSON.stringify({
      model,
      temperature: 0.2,
      max_tokens: 1800,
      messages: [
        {
          role: "system",
          content:
            "You are TruthLens, a careful civic media literacy analyst. You do not claim certainty without evidence. You identify factual claims, loaded language, missing context, propaganda patterns, source reliability concerns, and multiple plausible narrative frames. Return only valid JSON matching the requested schema. Do not include markdown."
        },
        {
          role: "user",
          content: `Analyze this political/media claim or message.

Source label: ${sourceLabel || "unknown"}

Text:
${input}

Return JSON with this exact shape:
{
  "verdict": "likely true | partly misleading | unclear | likely false | unsupported",
  "confidence": 0-100,
  "summary": "short neutral summary",
  "claims": [{"text":"claim","status":"supported | mixed | unsupported | needs context","reasoning":"why"}],
  "biasIndicators": ["..."],
  "propagandaPatterns": ["..."],
  "manipulationTechniques": [{"name":"fear appeal | cherry-picking | vague authority | false urgency | scapegoating | other","evidence":"specific cue","severity":"low | medium | high"}],
  "missingContext": ["..."],
  "evidenceTimeline": [{"date":"date, year, or unknown","event":"what happened or what must be verified","relevance":"why it matters"}],
  "toneAnalysis": {"overallTone":"neutral | angry | sensational | fearful | polarizing | persuasive | mixed","emotionalIntensity":0-100,"loadedTerms":["..."],"notes":"..."},
  "credibilityChecklist": [{"label":"Named source | Date and location | Independent confirmation | Original quote/document | Numbers have baseline","status":"passed | warning | missing","note":"..."}],
  "sourceCrossChecks": [{"label":"Google Search","url":"https://..."},{"label":"Google News","url":"https://..."},{"label":"Wikipedia","url":"https://..."},{"label":"Fact Check Explorer","url":"https://..."},{"label":"Government domains","url":"https://..."}],
  "sourceReliability": {"score": 0-100, "notes": "..."},
  "perspectiveFrames": {
    "neutral": "...",
    "governmentOrInstitutional": "...",
    "oppositionOrCritical": "...",
    "international": "..."
  },
  "shareableTakeaway": "...",
  "safetyNote": "..."
}`
        }
      ]
    })
  });

  if (!response.ok) {
    const error = await response.text();
    throw new Error(`Groq request failed: ${error}`);
  }

  const data = await response.json();
  const content = data.choices?.[0]?.message?.content;

  if (!content || typeof content !== "string") {
    throw new Error("Groq response was empty.");
  }

  return normalizeResult(extractJson(content), input);
}
