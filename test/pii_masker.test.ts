import { describe, it, expect } from 'vitest';
import { maskPII, unmaskPII } from '../src/sidepanel/lib/pii_masker';

describe('PII Masker', () => {
  it('masks emails', () => { const { masked } = maskPII('Contact john@test.com'); expect(masked).toBe('Contact [EMAIL]'); });
  it('masks phones', () => { const { masked } = maskPII('Call (555) 123-4567'); expect(masked).toBe('Call [PHONE]'); });
  it('masks SSN', () => { const { masked } = maskPII('SSN: 123-45-6789'); expect(masked).toBe('SSN: [SSN]'); });
  it('masks names', () => { const { masked } = maskPII('John Doe is here', 'John Doe'); expect(masked).toBe('[NAME] is here'); });
  it('round-trips', () => { const o = 'Jane Doe at jane@test.com managed 5 engineers'; const { masked, replacements } = maskPII(o, 'Jane Doe'); expect(masked).not.toContain('jane@test.com'); expect(unmaskPII(masked, replacements)).toBe(o); });
  it('handles no PII', () => { const { masked, replacements } = maskPII('Engineer with 5 years exp'); expect(masked).toBe('Engineer with 5 years exp'); expect(replacements).toHaveLength(0); });
});
