# TruthLens

TruthLens is an AI-powered political and media claim analyzer. Users paste a claim, headline, speech excerpt, article snippet, or viral forward, then the app returns a structured analysis of factual support, bias indicators, propaganda patterns, missing context, source reliability, and narrative frames.

## Stack

- Next.js app router
- Groq Chat Completions API
- Supabase Postgres
- TypeScript

## Setup

1. Install dependencies:

```bash
npm install
```

2. Copy `.env.example` to `.env.local` and fill in:

```bash
GROQ_API_KEY=your_groq_api_key
GROQ_MODEL=llama-3.3-70b-versatile
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=your_supabase_publishable_or_anon_key
SUPABASE_SECRET_KEY=your_supabase_secret_or_service_role_key
```

3. In Supabase, enable Email auth under Authentication > Sign In / Providers. If you want instant local testing, disable email confirmations in Authentication settings.

4. In Authentication > URL Configuration, set the local development URLs:

```text
Site URL: http://localhost:3000
Redirect URLs:
http://localhost:3000/**
```

5. In Supabase SQL Editor, run:

```sql
-- See supabase/schema.sql
```

6. Start the app:

```bash
npm run dev
```

## Notes

- If Groq is not configured, the app returns a cautious fallback result so the UI remains usable.
- If Supabase is not configured, analysis still works but runs are not saved.
- This MVP does not do live web search yet. The next useful upgrade is a source retrieval step using a search API before the Groq analysis call.

## Sources Checked

- Groq documents the OpenAI-compatible chat completions endpoint at `https://api.groq.com/openai/v1/chat/completions`.
- Supabase docs recommend Next.js environment variables and server-side database calls, with insert results returned by chaining `.select()`.
