# Student Job Assistant

Premium AI-powered job search for international students in Australia.

## Stack

- Next.js (App Router)
- TypeScript
- Tailwind CSS
- Lucide React
- ESLint
- npm

## Getting started

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Scripts

| Command         | Description              |
| --------------- | ------------------------ |
| `npm run dev`   | Start development server |
| `npm run build` | Production build         |
| `npm start`     | Run production server    |
| `npm run lint`  | Run ESLint               |

## Project structure

```
src/
  app/                 # App Router pages & global styles
    dashboard/         # Authenticated-style product shell (demo)
  components/
    dashboard/         # Dashboard sections & job UI
    landing/           # Marketing landing sections
    layout/            # Marketing header/footer
    ui/                # Reusable UI primitives
  context/             # Client state (saved jobs)
  hooks/               # Shared React hooks
  lib/                 # Mock data, filters, utilities
  types/               # Shared TypeScript types
```

## Demo dashboard

Open [http://localhost:3000/dashboard](http://localhost:3000/dashboard).

All job listings, employers, match scores, and applications are fictional demo data.

## Resume Assistant

Open [http://localhost:3000/dashboard/resume](http://localhost:3000/dashboard/resume).

- Upload PDF or DOCX (processed in memory; original files are not stored publicly)
- Extract text, select a demo job, compare skills (including short acronyms like RSA/SQL/AWS/POS)
- Review matched / partial / missing skills in the analysis report
- Edit drafts and export as **PDF**, **DOCX**, or TXT
- Optional AI (server-side only via Groq OpenAI-compatible API):
  - copy `.env.example` to `.env.local`
  - set `OPENAI_API_KEY`, `OPENAI_BASE_URL=https://api.groq.com/openai/v1`, `OPENAI_MODEL=openai/gpt-oss-20b`
  - restart the Next.js server after env changes
- Without an API key, local rule-based analysis still runs and is clearly labelled as non-AI
- Local mock AI for tests: `npm run mock:openai` then point `OPENAI_BASE_URL` at `http://127.0.0.1:4010/v1`
