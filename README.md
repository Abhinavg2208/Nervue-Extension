# Nervue — AI Resume Tailor (Chrome Extension)

Highlight any job description on any website, get an ATS score, and download a tailored resume as PDF or DOCX — all running locally in your browser.

## Features

- **Works on any website** — LinkedIn, Indeed, Glassdoor, company career pages, ADP, Workday, etc.
- **ATS Scoring** — see your resume's match score before and after tailoring
- **AI Tailoring** — uses Anthropic Claude to optimize your resume for the job
- **Smart Reformatting** — any resume format gets converted to a clean, professional standard layout
- **PDF & DOCX Download** — download your tailored resume in professional format with blue section headers, aligned skill columns, justified text
- **Keyword Highlighting** — see exactly which keywords were added
- **PII Protection** — your name, email, phone are masked before sending to AI
- **Re-tailor with natural language** — tell the AI what to change in your own words
- **100% Local** — no backend server, no account, no login. Only calls Anthropic's API directly

## Requirements

- **Node.js** v18+ — [Download here](https://nodejs.org/)
- **Google Chrome** browser
- **Anthropic Claude API key** — [Get one here](https://console.anthropic.com/settings/keys)

See [REQUIREMENTS.md](REQUIREMENTS.md) for full details.

## Setup

### Step 1: Install Node.js

If you don't have Node.js installed, download the LTS version from [nodejs.org](https://nodejs.org/).

Verify installation:
```bash
node --version    # Should print v18.x.x or higher
npm --version     # Should print 9.x.x or higher
```

### Step 2: Get a Claude API Key

1. Go to [Anthropic Console](https://console.anthropic.com/settings/keys)
2. Create an account if you don't have one
3. Add funds (pay-as-you-go, ~$0.01-0.03 per resume tailoring)
4. Click **Create Key** and copy it

### Step 3: Configure Your API Key

Open `config.ts` in any text editor and paste your key:

```ts
export const ANTHROPIC_API_KEY = 'sk-ant-api03-YOUR-KEY-HERE';  // <-- paste your key
export const ANTHROPIC_MODEL = 'claude-sonnet-4-20250514';       // or 'claude-haiku-4-5-20251001' for cheaper/faster
```

### Step 4: Build the Extension

Open a terminal in the project folder and run:

```bash
npm install
npm run build
```

This installs all dependencies and builds the extension into the `dist/` folder.

### Step 5: Load in Chrome

1. Open `chrome://extensions/` in Chrome
2. Enable **Developer mode** (toggle in top-right corner)
3. Click **Load unpacked**
4. Select the `dist/` folder inside this project
5. Pin the Nervue icon in your toolbar (click the puzzle piece icon)

## How to Use

1. Click the **Nervue icon** in your toolbar — the side panel opens
2. **Upload your resume** (PDF, DOCX, or paste text)
3. Go to any job posting on any website
4. **Highlight the job description** text with your mouse — it auto-captures
5. Click **"Score & Tailor My Resume"**
6. Review the ATS score improvement and tailored resume
7. Accept the result, or type changes like _"add more SQL keywords"_ and re-tailor
8. **Download as PDF or DOCX**, or copy to clipboard

## How It Works

```
Upload resume (PDF/DOCX/TXT)
    |
    v
AI reformats into standard layout (consistent sections, skills format)
    |
    v
Highlight job description on any page
    |
    v
Content script captures selected text --> sends to side panel
    |
    v
Side panel calls Claude API directly (PII masked before sending)
    |
    v
Claude returns tailored resume (keywords added, skills aligned)
    |
    v
ATS score computed locally (keyword matching, no AI needed)
    |
    v
Download as formatted PDF or DOCX
```

No data is sent to any server except Anthropic's Claude API. Your name, email, and phone are replaced with placeholders before sending.

## Project Structure

```
nervue-extension/
├── config.ts                  <-- YOUR API KEY GOES HERE
├── manifest.json              <-- Chrome extension manifest (v3)
├── package.json               <-- Dependencies
├── REQUIREMENTS.md            <-- System requirements
├── vite.config.ts             <-- Build configuration
├── src/
│   ├── background/            <-- Service worker (message routing)
│   │   └── service_worker.ts
│   ├── content/               <-- Content script (text selection capture)
│   │   └── index.ts
│   ├── shared/
│   │   ├── ai.ts              <-- Claude API caller
│   │   ├── scorer.ts          <-- Local ATS scoring
│   │   ├── tailor.ts          <-- Reformat + tailor prompts
│   │   ├── messages.ts        <-- Message types
│   │   └── types.ts           <-- Shared types
│   └── sidepanel/             <-- React UI (side panel)
│       ├── App.tsx             <-- Main app with port connection
│       ├── store.ts            <-- Zustand state management
│       ├── components/
│       │   ├── ResumeUpload.tsx
│       │   ├── JobPreview.tsx
│       │   ├── TailorResults.tsx
│       │   ├── SkeletonLoader.tsx
│       │   └── ResumeViewer.tsx
│       └── lib/
│           ├── file_parser.ts  <-- PDF/DOCX text extraction
│           ├── pii_masker.ts   <-- PII masking/unmasking
│           └── download.ts     <-- PDF/DOCX formatted export
├── public/icons/               <-- Extension icons
├── test/                       <-- Tests
└── dist/                       <-- Built extension (generated by npm run build)
```

## Configuration

Edit `config.ts` before building:

| Setting | Default | Description |
|---------|---------|-------------|
| `ANTHROPIC_API_KEY` | `YOUR_API_KEY_HERE` | Your Anthropic Claude API key (required) |
| `ANTHROPIC_MODEL` | `claude-sonnet-4-20250514` | AI model. Use `claude-haiku-4-5-20251001` for lower cost |

After changing config, rebuild with `npm run build`.

## Cost

- Claude Sonnet: ~$0.01-0.03 per resume tailoring
- Claude Haiku: ~$0.002-0.005 per resume tailoring
- Pay-as-you-go at [console.anthropic.com](https://console.anthropic.com)

## Troubleshooting

| Problem | Solution |
|---------|----------|
| "Anthropic API key not configured" | Edit `config.ts` with your key, run `npm run build` again |
| Text highlighting not detected | Refresh the page. Content script loads on fresh page loads only |
| Side panel doesn't open | Click puzzle piece icon in Chrome toolbar, pin Nervue, then click it |
| "Extension context invalidated" | Close the tab and open a new one |
| PDF download looks wrong | Re-upload your resume (old parsed text may be cached), then re-tailor |
| `npm run build` fails | Make sure Node.js v18+ is installed: `node --version` |

## Rebuilding After Changes

If you change `config.ts` or any source file:

```bash
npm run build
```

Then go to `chrome://extensions/` and click the refresh icon on the Nervue extension.

## License

Private — not for redistribution.
