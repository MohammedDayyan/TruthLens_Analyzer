export type AnalysisResult = {
  verdict: "likely true" | "partly misleading" | "unclear" | "likely false" | "unsupported";
  confidence: number;
  summary: string;
  claims: Array<{
    text: string;
    status: "supported" | "mixed" | "unsupported" | "needs context";
    reasoning: string;
  }>;
  biasIndicators: string[];
  propagandaPatterns: string[];
  manipulationTechniques: Array<{
    name: string;
    evidence: string;
    severity: "low" | "medium" | "high";
  }>;
  missingContext: string[];
  evidenceTimeline: Array<{
    date: string;
    event: string;
    relevance: string;
  }>;
  toneAnalysis: {
    overallTone: string;
    emotionalIntensity: number;
    loadedTerms: string[];
    notes: string;
  };
  credibilityChecklist: Array<{
    label: string;
    status: "passed" | "warning" | "missing";
    note: string;
  }>;
  sourceCrossChecks: Array<{
    label: string;
    url: string;
  }>;
  sourceReliability: {
    score: number;
    notes: string;
  };
  perspectiveFrames: {
    neutral: string;
    governmentOrInstitutional: string;
    oppositionOrCritical: string;
    international: string;
  };
  shareableTakeaway: string;
  safetyNote: string;
};

export type SavedAnalysis = {
  id: string;
  created_at: string;
  user_id: string | null;
  input_text: string;
  source_label: string | null;
  result: AnalysisResult;
};
