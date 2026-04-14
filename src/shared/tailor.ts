/**
 * Resume tailoring pipeline:
 *   1. Reformat any resume into standard format
 *   2. Tailor for the job description
 *   3. Score before/after
 */
import { callClaude } from './ai';
import { computeATSScore } from './scorer';

export interface TailorResult {
  tailoredText: string;
  changesMade: string[];
  keywordsAdded: string[];
  originalScore: number;
  newScore: number;
}

// ── Step 1: Reformat into standard structure ─────────────────────────────────

const REFORMAT_PROMPT = `You are a professional resume formatter. Convert the uploaded resume into our EXACT standard format below.

STANDARD FORMAT RULES:
1. LINE 1: Full name only
2. LINE 2: Phone  |  Email  |  LinkedIn  |  Location  (all on one line separated by |)
3. SECTION HEADERS: All caps, no symbols — exactly: SUMMARY, TECHNICAL SKILLS, PROFESSIONAL EXPERIENCE, EDUCATION, TECHNICAL PROJECTS, CERTIFICATIONS
4. SKILLS FORMAT: Each skill line MUST follow this EXACT pattern:
   Category Name : skill1, skill2, skill3
   - Analyse ALL skills in the resume and group into logical named categories
   - Common categories: Data Analysis & Profiling, Data Visualization Tools, Programming Languages, Database Management, Cloud Platforms & Services, Machine Learning, Big Data Technologies, Version Control & CI/CD, Business Intelligence & Reporting, Scripting & Automation, Testing & QA, Requirements & Documentation, Container Technologies, Analytics & Visualization, AI & Machine Learning, Operating Systems
   - If the resume has skills in tables, columns, comma lists, or any other format — reorganise all of them into "Category : skills" format
   - One category per line, no sub-bullets
5. EXPERIENCE FORMAT:
   Job Title
   Company Name  Month Year - Month Year
   - bullet point
   - bullet point
6. EDUCATION FORMAT:
   University Name, Location
   Degree Name  Month Year - Month Year
7. Keep ALL content — do not remove any experience, projects, certifications, or achievements
8. Do NOT add anything not in the original resume
9. Plain text only — no markdown, no **, no ##, no []
10. Output the COMPLETE reformatted resume

===REFORMATTED_START===
[Full reformatted resume here]
===REFORMATTED_END===

ORIGINAL RESUME:
{resume}`;

async function reformatResume(resumeText: string): Promise<string> {
  const prompt = REFORMAT_PROMPT.replace('{resume}', resumeText.slice(0, 10000));
  const raw = await callClaude(prompt, 4000);

  const match = raw.match(/===REFORMATTED_START===([\s\S]*?)===REFORMATTED_END===/);
  let result = match?.[1]?.trim() || raw.trim();

  // Clean any markdown the AI may have added
  result = result
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/\*(.*?)\*/g, '$1')
    .replace(/\[.*?original.*?resume.*?\]/gi, '')
    .replace(/\[Full reformatted resume here\]/gi, '')
    .replace(/\[Complete.*?here.*?\]/gi, '')
    .trim();

  // Sanity check — if output is too short, return original
  if (result.length < 200) return resumeText;
  return result;
}


// ── Step 2: Tailor for job description ───────────────────────────────────────

const TAILOR_PROMPT = `You are a professional resume writer tailoring a resume for a specific job.

CRITICAL — PRESERVE ALL EXISTING CONTENT:
- Every bullet/skill/section from original MUST appear
- ADD only, NEVER delete or rewrite from scratch
- Output must be LONGER or EQUAL — never shorter

WHAT YOU MUST DO:
1. Keep existing SUMMARY, add 1-2 phrases for target role. Never replace — short, human sentences, no buzzwords
2. SKILLS: Keep ALL existing skills. Analyze the job description for required technical skills, tools, and technologies.
   - If the job requires a skill NOT listed in the resume, ADD it to the appropriate TECHNICAL SKILLS category
   - If no existing category fits, create a new category line
   - Only add skills mentioned in the job description
3. EXPERIENCE: Keep every bullet EXACTLY. Only append words. NEVER rewrite
4. Skills format: "Category : skill1, skill2, skill3" — one per line
5. Experience titles / companies / dates: Copy EXACTLY — zero changes
6. Education: Copy EXACTLY — zero changes
7. Output COMPLETE resume — all pages, all sections, nothing skipped
8. No markdown — no ##, no **, no *, no []
9. Plain text only

MISSING KEYWORDS TO WEAVE IN NATURALLY:
{missing_keywords}

===TAILORED_RESUME_START===
[Complete tailored resume here in plain text]
===TAILORED_RESUME_END===

===CHANGES_START===
- Change 1
===CHANGES_END===

===KEYWORDS_ADDED_START===
keyword1, keyword2
===KEYWORDS_ADDED_END===

RESUME TO TAILOR:
{resume}

TARGET JOB:
Title: {job_title}

Job Description:
{job_description}`;


function cleanMarkdown(text: string): string {
  return text
    .replace(/^#{1,6}\s+/gm, '')
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/\*(.*?)\*/g, '$1')
    .replace(/\[Complete.*?here.*?\]/gi, '')
    .replace(/\[Insert.*?\]/gi, '')
    .trim();
}

function parseTailorResponse(raw: string, fallback: string) {
  const tailoredMatch = raw.match(/===TAILORED_RESUME_START===([\s\S]*?)===TAILORED_RESUME_END===/);
  const changesMatch = raw.match(/===CHANGES_START===([\s\S]*?)===CHANGES_END===/);
  const keywordsMatch = raw.match(/===KEYWORDS_ADDED_START===([\s\S]*?)===KEYWORDS_ADDED_END===/);

  let tailoredText = tailoredMatch?.[1]?.trim() || raw.split('===CHANGES')[0].replace('===TAILORED_RESUME_START===', '').trim();
  tailoredText = cleanMarkdown(tailoredText);
  if (!tailoredText || tailoredText.length < 200) tailoredText = fallback;

  const changesMade = changesMatch?.[1]?.trim().split('\n').map(l => l.trim().replace(/^-\s*/, '')).filter(Boolean) || [];
  const keywordsAdded = keywordsMatch?.[1]?.trim().split(',').map(k => k.trim()).filter(k => k.length > 1) || [];

  return { tailoredText, changesMade, keywordsAdded };
}


// ── Main entry: reformat → tailor → score ────────────────────────────────────

export async function tailorResume(resumeText: string, jdText: string, jobTitle: string): Promise<TailorResult> {
  // Step 1: Reformat into standard structure
  const formatted = await reformatResume(resumeText);

  // Score before
  const before = computeATSScore(formatted, jdText);

  // Step 2: Tailor
  const prompt = TAILOR_PROMPT
    .replace('{resume}', formatted.slice(0, 8000))
    .replace('{job_title}', jobTitle)
    .replace('{job_description}', jdText.slice(0, 3000))
    .replace('{missing_keywords}', before.missingKeywords.join(', ') || 'Focus on overall job alignment');

  const raw = await callClaude(prompt, 4000);
  const { tailoredText, changesMade, keywordsAdded } = parseTailorResponse(raw, formatted);

  // Score after
  const after = computeATSScore(tailoredText, jdText);

  return {
    tailoredText,
    changesMade,
    keywordsAdded,
    originalScore: before.score,
    newScore: after.score,
  };
}


// ── Re-tailor with user instructions ─────────────────────────────────────────

const RETRY_PROMPT = `You are a helpful AI resume assistant. The user wants changes to their tailored resume.

UNDERSTAND THEIR INTENT — they may write casually:
- "make it shorter" → condense wording, keep all JD keywords
- "add python" → add Python to skills naturally
- "focus on data" → emphasize data in summary and bullets

CRITICAL RULES:
1. Every JD keyword in the current resume MUST REMAIN
2. Rephrase, reorganize, condense — but NEVER delete JD-matched content
3. Output must be COMPLETE — every section, every page
4. Plain text only — no markdown, no **, no ##
5. Skills format: "Category : skill1, skill2, skill3"
6. Experience titles / companies / dates: Copy EXACTLY — zero changes
7. Education: Copy EXACTLY — zero changes

MISSING KEYWORDS TO ADD: {missing_keywords}

CURRENT RESUME (ATS: {current_score}%):
{resume}

JOB DESCRIPTION:
{job_description}

USER SAYS: "{instructions}"

===TAILORED_RESUME_START===
[Complete updated resume in plain text]
===TAILORED_RESUME_END===

===CHANGES_START===
- Change 1
===CHANGES_END===

===KEYWORDS_ADDED_START===
keyword1, keyword2
===KEYWORDS_ADDED_END===`;

export async function retailorResume(
  currentResume: string,
  jdText: string,
  targetRole: string,
  instructions: string,
): Promise<TailorResult> {
  const before = computeATSScore(currentResume, jdText);

  const prompt = RETRY_PROMPT
    .replace('{resume}', currentResume.slice(0, 8000))
    .replace('{job_description}', jdText.slice(0, 2500))
    .replace('{instructions}', instructions)
    .replace('{missing_keywords}', before.missingKeywords.join(', ') || 'none')
    .replace('{current_score}', String(Math.round(before.score)));

  const raw = await callClaude(prompt, 4000);
  const { tailoredText, changesMade, keywordsAdded } = parseTailorResponse(raw, currentResume);

  const after = computeATSScore(tailoredText, jdText);

  return {
    tailoredText,
    changesMade,
    keywordsAdded,
    originalScore: before.score,
    newScore: after.score,
  };
}
