import type { PIIReplacement } from '../../shared/types';

const PII_PATTERNS: Array<{ type: PIIReplacement['type']; regex: RegExp; mask: string }> = [
  { type: 'ssn', regex: /\b\d{3}-\d{2}-\d{4}\b/g, mask: '[SSN]' },
  { type: 'email', regex: /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, mask: '[EMAIL]' },
  { type: 'phone', regex: /(\+?1[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}/g, mask: '[PHONE]' },
  { type: 'address', regex: /\d{1,5}\s[\w\s]+(?:St|Ave|Blvd|Dr|Ln|Rd|Way|Ct|Pl|Cir)\b/gi, mask: '[ADDRESS]' },
];

export function maskPII(text: string, knownName?: string) {
  const replacements: PIIReplacement[] = [];
  let masked = text;

  if (knownName && knownName.length > 2) {
    const re = new RegExp(knownName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'gi');
    masked = masked.replace(re, (m) => { replacements.push({ type: 'name', original: m, mask: '[NAME]' }); return '[NAME]'; });
  }

  for (const { type, regex, mask } of PII_PATTERNS) {
    regex.lastIndex = 0;
    masked = masked.replace(regex, (m) => { replacements.push({ type, original: m, mask }); return mask; });
  }

  return { masked, replacements };
}

export function unmaskPII(text: string, replacements: PIIReplacement[]) {
  let out = text;
  for (const { original, mask } of [...replacements].reverse()) {
    const i = out.indexOf(mask);
    if (i !== -1) out = out.substring(0, i) + original + out.substring(i + mask.length);
  }
  return out;
}
