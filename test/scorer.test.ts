import { describe, it, expect } from 'vitest';
import { computeATSScore } from '../src/shared/scorer';

describe('ATS Scorer', () => {
  it('scores matching resume higher', () => {
    const jd = 'Looking for Python SQL Tableau data analyst with dashboard experience';
    const good = 'Experienced data analyst with Python SQL Tableau dashboard skills';
    const bad = 'Marketing manager with social media experience';
    const { score: s1 } = computeATSScore(good, jd);
    const { score: s2 } = computeATSScore(bad, jd);
    expect(s1).toBeGreaterThan(s2);
  });

  it('returns missing keywords', () => {
    const jd = 'Need Python SQL Tableau PowerBI experience';
    const resume = 'I know Python and SQL';
    const { missingKeywords } = computeATSScore(resume, jd);
    expect(missingKeywords).toContain('tableau');
    expect(missingKeywords).toContain('powerbi');
  });

  it('returns grade', () => {
    const { grade } = computeATSScore('python sql tableau data analyst dashboard', 'python sql tableau data analyst dashboard experience');
    expect(['A', 'B', 'C', 'D']).toContain(grade);
  });
});
