/**
 * Local ATS scorer — runs entirely in the browser, no AI call needed.
 * Uses keyword matching between resume and JD.
 */

export function computeATSScore(resume: string, jd: string): { score: number; grade: string; missingKeywords: string[]; matchedKeywords: string[] } {
  const resumeLower = resume.toLowerCase();
  const jdLower = jd.toLowerCase();

  // Extract meaningful keywords from JD (3+ char words, skip common stopwords)
  const stopwords = new Set(['the','and','for','are','but','not','you','all','can','had','her','was','one','our','out','has','with','will','that','this','from','they','been','have','many','some','them','than','its','over','such','more','into','also','most','must','just','about','would','should','could','which','their','what','when','make','like','time','very','your','know','take','come','made','after','only','other','year','back','work','well','even','want','give','best','each','team','role','data','help','join','part','able','using','used','use','including','include','includes','based','such','within','across','ensure','strong','years','least','plus','etc','per','via','new','may','two','three','must','need','needs','required','preferred','desired','experience','ability','knowledge','skills','working','work','job','position','company','apply','applicant','candidate','equal','opportunity','employer']);

  const jdWords = jdLower.replace(/[^a-z0-9+#\s-]/g, ' ').split(/\s+/).filter(w => w.length >= 3 && !stopwords.has(w));

  // Count frequency — more frequent = more important
  const freq: Record<string, number> = {};
  for (const w of jdWords) {
    freq[w] = (freq[w] || 0) + 1;
  }

  // Get unique keywords sorted by frequency (most important first)
  const keywords = Object.entries(freq)
    .filter(([, count]) => count >= 1)
    .sort((a, b) => b[1] - a[1])
    .map(([word]) => word);

  // Check which keywords appear in the resume
  const matched: string[] = [];
  const missing: string[] = [];

  for (const kw of keywords) {
    if (resumeLower.includes(kw)) {
      matched.push(kw);
    } else {
      missing.push(kw);
    }
  }

  // Score = percentage of JD keywords found in resume (weighted by frequency)
  const totalWeight = Object.values(freq).reduce((a, b) => a + b, 0);
  const matchedWeight = matched.reduce((sum, kw) => sum + (freq[kw] || 0), 0);

  const score = totalWeight > 0 ? Math.round((matchedWeight / totalWeight) * 100 * 10) / 10 : 0;
  const grade = score >= 85 ? 'A' : score >= 70 ? 'B' : score >= 55 ? 'C' : 'D';

  return { score: Math.min(score, 100), grade, missingKeywords: missing.slice(0, 15), matchedKeywords: matched };
}
