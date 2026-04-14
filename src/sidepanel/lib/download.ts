/**
 * Export tailored resume as professionally formatted PDF or DOCX.
 * Matches the user's original resume format exactly.
 */

// ── Line classifiers ─────────────────────────────────────────────────────────

const SECTION_HEADERS = new Set([
  'SUMMARY', 'EDUCATION', 'TECHNICAL SKILLS', 'SKILLS',
  'PROFESSIONAL EXPERIENCE', 'EXPERIENCE', 'WORK EXPERIENCE',
  'TECHNICAL PROJECTS', 'PROJECTS', 'CERTIFICATIONS',
  'ACHIEVEMENTS', 'AWARDS', 'LANGUAGES', 'INTERESTS', 'OBJECTIVE',
]);

function isSectionHeader(line: string): boolean {
  const clean = line.trim().toUpperCase();
  if (SECTION_HEADERS.has(clean)) return true;
  if (clean === clean.toUpperCase() && clean.length > 3 && clean.length < 40
      && !/^\d/.test(clean) && !/[a-z]/.test(line.trim())) return true;
  return false;
}

function isBullet(line: string): boolean {
  return /^[•\-*]\s/.test(line.trim());
}

function isSkillsLine(line: string): boolean {
  const s = line.trim();
  if (!s || isSectionHeader(s) || isBullet(s) || s.length > 300) return false;
  return /^[A-Za-z][A-Za-z0-9\s&/()\-,.]+\s*:\s+\S+/.test(s);
}

const DATE_RE = /((?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s*\d{4}\s*[-–]\s*(?:(?:Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|Jun(?:e)?|Jul(?:y)?|Aug(?:ust)?|Sep(?:tember)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?)\s*\d{4}|Present)|\d{4}\s*[-–]\s*(?:\d{4}|Present))/i;

function getDateMatch(line: string) {
  return DATE_RE.exec(line);
}

function isCompanyDateLine(line: string): boolean {
  return !!getDateMatch(line);
}

function isJobTitleLine(line: string, nextLine: string): boolean {
  if (isSectionHeader(line) || isBullet(line) || isSkillsLine(line)) return false;
  if (line.trim().length > 80 || line.trim().length < 3) return false;
  return isCompanyDateLine(nextLine);
}

// Project title: not a bullet, not a header, not a skill, before bullets
function isProjectTitle(line: string, nextLine: string, section: string): boolean {
  if (section !== 'TECHNICAL PROJECTS' && section !== 'PROJECTS') return false;
  if (isSectionHeader(line) || isBullet(line) || isSkillsLine(line)) return false;
  if (line.trim().length < 5 || line.trim().length > 120) return false;
  return isBullet(nextLine);
}


// ── Text normalizer ──────────────────────────────────────────────────────────
// The AI may return text without proper newlines. This ensures structure.

function normalizeResumeText(text: string): string {
  // If text already has reasonable line structure (many lines), return as-is
  const existingLines = text.split('\n').filter(l => l.trim());
  if (existingLines.length > 15) return text;

  // Otherwise, inject newlines before known patterns
  let t = text;

  // Add newlines before section headers
  for (const header of SECTION_HEADERS) {
    // Match the header word when it appears mid-text (not at start of line)
    const re = new RegExp(`([^\\n])\\s*(${header})\\s*(?=[\\n]|[A-Z])`, 'g');
    t = t.replace(re, `$1\n${header}\n`);
    // Also handle case where header is followed by content directly
    const re2 = new RegExp(`(?:^|\\n)?(${header})(?!\\n)`, 'gm');
    t = t.replace(re2, `\n${header}\n`);
  }

  // Add newlines before bullet characters
  t = t.replace(/([^\n])\s*([•\-*]\s)/g, '$1\n$2');

  // Add newlines before skill-like patterns (Category : skills)
  t = t.replace(/([^\n])\s*([A-Z][A-Za-z\s&]+\s*:\s*[A-Z])/g, '$1\n$2');

  // Clean up multiple newlines
  t = t.replace(/\n{3,}/g, '\n\n');

  return t.trim();
}


// ── Name/Contact extraction ──────────────────────────────────────────────────

function extractNameContact(lines: string[]): { name: string; contact: string; startIdx: number } {
  let name = '', contact = '', startIdx = 0;

  // Phone: handles +1 (832)-712-6314, +1 (832) - 712 - 6314, etc.
  const phoneRe = /\+?1?\s*\(?\d{3}\)?[\s.\-]+\d{3}[\s.\-]+\d{4}/;
  const emailRe = /[A-Za-z0-9._%+\-]+@[A-Za-z0-9.\-]+\.[A-Za-z]{2,}/;

  for (let idx = 0; idx < Math.min(6, lines.length); idx++) {
    const l = lines[idx].trim();
    if (!l) continue;

    if (!name) {
      const phoneMatch = phoneRe.exec(l);
      const emailMatch = emailRe.exec(l);

      if (phoneMatch || emailMatch) {
        const splitPos = Math.min(
          phoneMatch ? phoneMatch.index : Infinity,
          emailMatch ? emailMatch.index : Infinity,
        );
        if (splitPos > 2) {
          name = l.substring(0, splitPos).replace(/[\s|,\-–—]+$/, '').trim();
          contact = l.substring(splitPos).trim();
          startIdx = idx + 1;
          break;
        }
      }
      name = l;
      continue;
    }
    if (!contact) { contact = l; startIdx = idx + 1; break; }
  }

  // Normalize separator format
  contact = contact
    .replace(/\s*[–—]\s*/g, '  -  ')
    .replace(/(\s*\|\s*)/g, '  |  ')
    .replace(/^\s*[\-|]\s*/, '')
    .replace(/\s*[\-|]\s*$/, '')
    .trim();

  return { name, contact, startIdx };
}

function cleanLines(lines: string[]): string[] {
  const cleaned: string[] = [];
  let prevBlank = false;
  for (const ln of lines) {
    if (!ln.trim()) {
      if (!prevBlank) cleaned.push(ln);
      prevBlank = true;
    } else {
      cleaned.push(ln);
      prevBlank = false;
    }
  }
  return cleaned;
}

function sanitizeLatin1(text: string): string {
  const map: Record<string, string> = {
    '\u2013': '-', '\u2014': '-', '\u2018': "'", '\u2019': "'",
    '\u201c': '"', '\u201d': '"', '\u2026': '...', '\u00a0': ' ',
    '\u200b': '', '\u2192': '->', '\u2190': '<-', '\u2023': '-',
    '\u25cf': '-', '\u25cb': 'o', '\u2212': '-', '\ufeff': '',
    '\u2022': '-',  // bullet → dash for Helvetica
  };
  for (const [c, r] of Object.entries(map)) text = text.split(c).join(r);
  return text;
}


// ── PDF Export ───────────────────────────────────────────────────────────────

export async function downloadPDF(text: string, filename = 'tailored-resume.pdf') {
  const { jsPDF } = await import('jspdf');

  // Normalize and sanitize
  text = normalizeResumeText(text);
  text = sanitizeLatin1(text);

  const LEFT_M = 15;
  const RIGHT_M = 195;
  const PW = RIGHT_M - LEFT_M; // 180mm usable
  const LINE_H = 4.6;
  const BULLET_X = LEFT_M + 5;
  const BULLET_W = PW - 5;
  const PAGE_H = 297;
  const BOT_M = 15;

  const pdf = new jsPDF({ unit: 'mm', format: 'a4' });
  pdf.setProperties({ title: filename });
  let y = 14;

  function checkPage(needed: number) {
    if (y + needed > PAGE_H - BOT_M) { pdf.addPage(); y = 14; }
  }

  // Draw justified line (distribute word spacing)
  function drawJustified(line: string, x: number, yp: number, w: number) {
    const words = line.split(/\s+/).filter(s => s);
    if (words.length <= 1) { pdf.text(line, x, yp); return; }
    const textW = words.reduce((s, wd) => s + pdf.getTextWidth(wd), 0);
    const gap = (w - textW) / (words.length - 1);
    if (gap > 3.5) { pdf.text(line, x, yp); return; } // don't over-stretch
    let cx = x;
    for (const wd of words) { pdf.text(wd, cx, yp); cx += pdf.getTextWidth(wd) + gap; }
  }

  // Render justified paragraph
  function renderJustified(txt: string, x: number, w: number) {
    const wrp = pdf.splitTextToSize(txt, w) as string[];
    for (let li = 0; li < wrp.length; li++) {
      checkPage(LINE_H + 1);
      if (li < wrp.length - 1) drawJustified(wrp[li], x, y, w);
      else pdf.text(wrp[li], x, y);
      y += LINE_H;
    }
  }

  const rawLines = text.split('\n').map(l => l.trimEnd());
  const lines = cleanLines(rawLines);
  const { name, contact, startIdx } = extractNameContact(lines);

  // ── Pre-scan: max skill label width ────────────────────────────────────
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(9.5);
  let maxLW = 0;
  for (const ln of lines) {
    if (isSkillsLine(ln.trim())) {
      const lbl = ln.trim().split(':', 1)[0].trim() + ' : ';
      const w = pdf.getTextWidth(lbl);
      if (w > maxLW) maxLW = w;
    }
  }
  const LABEL_W = Math.min(maxLW + 2, PW * 0.42);
  const SKILLS_X = LEFT_M + LABEL_W;
  const SKILLS_W = RIGHT_M - SKILLS_X;

  // ══════════════════════════════════════════════════════════════════════
  // ── HEADER ─────────────────────────────────────────────────────────────
  // ══════════════════════════════════════════════════════════════════════

  // Name
  checkPage(10);
  pdf.setFont('helvetica', 'bold');
  pdf.setFontSize(18);
  pdf.setTextColor(0, 0, 0);
  const nameU = name.toUpperCase();
  pdf.text(nameU, LEFT_M + (PW - pdf.getTextWidth(nameU)) / 2, y);
  y += 7;

  // Contact
  pdf.setFont('helvetica', 'normal');
  pdf.setFontSize(9);
  pdf.setTextColor(80, 80, 80);
  pdf.text(contact, LEFT_M + (PW - pdf.getTextWidth(contact)) / 2, y);
  y += 5;
  pdf.setTextColor(0, 0, 0);

  // ══════════════════════════════════════════════════════════════════════
  // ── BODY ───────────────────────────────────────────────────────────────
  // ══════════════════════════════════════════════════════════════════════

  let i = startIdx;
  let currentSection = '';

  while (i < lines.length) {
    const line = lines[i].trim();
    const nxt = i + 1 < lines.length ? lines[i + 1].trim() : '';
    i++;

    if (!line) { y += 1.5; continue; }

    // ── Section Header ─────────────────────────────────────────────────
    if (isSectionHeader(line)) {
      currentSection = line.toUpperCase();
      checkPage(12);
      y += 3;

      // Header text
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(11);
      pdf.setTextColor(30, 80, 130); // dark blue
      pdf.text(line.toUpperCase(), LEFT_M, y);

      // Underline
      y += 1.5;
      pdf.setDrawColor(30, 80, 130);
      pdf.setLineWidth(0.4);
      pdf.line(LEFT_M, y, RIGHT_M, y);
      y += 3.5;
      pdf.setTextColor(0, 0, 0);
      continue;
    }

    // ── Skills Line ────────────────────────────────────────────────────
    if (isSkillsLine(line)) {
      const parts = line.split(':', 2);
      const label = parts[0].trim();
      const skills = parts.length > 1 ? parts[1].trim() : '';

      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(9.5);
      const wrapped = pdf.splitTextToSize(skills, SKILLS_W) as string[];
      if (!wrapped.length) wrapped.push('');

      for (let wi = 0; wi < wrapped.length; wi++) {
        checkPage(LINE_H + 1);
        if (wi === 0) {
          pdf.setFont('helvetica', 'bold');
          pdf.setFontSize(9.5);
          pdf.text(label, LEFT_M, y);
          const colonX = LEFT_M + pdf.getTextWidth(label);
          pdf.setFont('helvetica', 'normal');
          pdf.text(' : ', colonX, y);
        }
        pdf.setFont('helvetica', 'normal');
        pdf.setFontSize(9.5);
        pdf.text(wrapped[wi], SKILLS_X, y);
        y += LINE_H;
      }
      continue;
    }

    // ── Project Title (bold, under TECHNICAL PROJECTS) ─────────────────
    if (isProjectTitle(line, nxt, currentSection)) {
      checkPage(LINE_H + 3);
      y += 2;
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(9.5);
      pdf.setTextColor(0, 0, 0);
      pdf.text(line, LEFT_M, y);
      y += LINE_H;
      continue;
    }

    // ── Job Title (bold) ───────────────────────────────────────────────
    if (isJobTitleLine(line, nxt) && currentSection !== 'EDUCATION') {
      checkPage(LINE_H + 3);
      y += 2.5;
      pdf.setFont('helvetica', 'bold');
      pdf.setFontSize(10);
      pdf.setTextColor(0, 0, 0);
      pdf.text(line, LEFT_M, y);
      y += LINE_H + 0.5;
      continue;
    }

    // ── Education university line ──────────────────────────────────────
    if (currentSection === 'EDUCATION' && !isBullet(line)) {
      const dm = getDateMatch(line);
      if (dm) {
        const dateStr = dm[1].trim();
        const leftStr = line.substring(0, dm.index).trim().replace(/[\s,\-–]+$/, '').trim();

        checkPage(LINE_H + 1);

        // Check if this looks like a degree line (contains "Master", "Bachelor", "GPA", etc.)
        const isDegree = /master|bachelor|associate|doctor|gpa|b\.s\.|m\.s\.|b\.a\.|m\.a\./i.test(leftStr);

        if (isDegree) {
          pdf.setFont('helvetica', 'italic');
          pdf.setFontSize(9.5);
          pdf.setTextColor(0, 0, 0);
          pdf.text(leftStr, LEFT_M, y);
          const dw = pdf.getTextWidth(dateStr);
          pdf.setFont('helvetica', 'italic');
          pdf.text(dateStr, RIGHT_M - dw, y);
        } else {
          // University line: bold left, date right
          pdf.setFont('helvetica', 'bold');
          pdf.setFontSize(9.5);
          pdf.setTextColor(0, 0, 0);
          pdf.text(leftStr, LEFT_M, y);
          const dw = pdf.getTextWidth(dateStr);
          pdf.setFont('helvetica', 'normal');
          pdf.text(dateStr, RIGHT_M - dw, y);
        }
        y += LINE_H;
        continue;
      }
      // Education line without date — check if GPA line
      if (/gpa/i.test(line)) {
        pdf.setFont('helvetica', 'italic');
        pdf.setFontSize(9.5);
        pdf.text(line, LEFT_M, y);
        y += LINE_H;
        continue;
      }
    }

    // ── Company/Date line ──────────────────────────────────────────────
    if (isCompanyDateLine(line) && !isBullet(line) && !isSectionHeader(line)) {
      const dm = getDateMatch(line);
      if (dm) {
        const dateStr = dm[1].trim();
        const leftStr = line.substring(0, dm.index).trim().replace(/[\s,\-–]+$/, '').trim();

        checkPage(LINE_H + 1);
        pdf.setFont('helvetica', 'italic');
        pdf.setFontSize(9.5);
        pdf.setTextColor(0, 0, 0);
        pdf.text(leftStr, LEFT_M, y);
        const dw = pdf.getTextWidth(dateStr);
        pdf.text(dateStr, RIGHT_M - dw, y);
        y += LINE_H;
        continue;
      }
    }

    // ── Bullet ─────────────────────────────────────────────────────────
    if (isBullet(line)) {
      checkPage(LINE_H + 1);
      pdf.setFont('helvetica', 'normal');
      pdf.setFontSize(9.5);
      pdf.setTextColor(0, 0, 0);

      // Draw dash bullet
      pdf.text('-', LEFT_M + 1, y);
      // Render bullet text justified
      const bulletTxt = line.replace(/^[•\-*]\s*/, '');
      renderJustified(bulletTxt, BULLET_X, BULLET_W);
      continue;
    }

    // ── Regular text (justified) ───────────────────────────────────────
    checkPage(LINE_H + 1);
    pdf.setFont('helvetica', 'normal');
    pdf.setFontSize(9.5);
    pdf.setTextColor(0, 0, 0);
    renderJustified(line, LEFT_M, PW);
  }

  pdf.save(filename);
}


// ── DOCX Export ──────────────────────────────────────────────────────────────

export async function downloadDOCX(text: string, filename = 'tailored-resume.docx') {
  const {
    Document, Packer, Paragraph, TextRun, TabStopType,
    AlignmentType, BorderStyle, convertInchesToTwip,
  } = await import('docx');

  text = normalizeResumeText(text);

  const rawLines = text.split('\n').map(l => l.trimEnd());
  const lines = cleanLines(rawLines);
  const { name, contact, startIdx } = extractNameContact(lines);

  // Pre-scan skill label widths
  let maxLC = 0;
  for (const ln of lines) {
    if (isSkillsLine(ln.trim())) {
      const lc = ln.trim().split(':', 1)[0].trim().length;
      if (lc > maxLC) maxLC = lc;
    }
  }
  const LABEL_TAB = Math.min(maxLC * 120 + 200, 5400);
  const DATE_TAB = 9200;
  const BLUE = '1E5082';
  const LINE_COLOR = '1E5082';

  const children: any[] = [];

  // ── NAME ───────────────────────────────────────────────────────────────
  children.push(new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { before: 0, after: 30 },
    children: [new TextRun({ text: name.toUpperCase(), bold: true, size: 36, font: 'Calibri' })],
  }));

  // ── CONTACT ────────────────────────────────────────────────────────────
  children.push(new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { before: 0, after: 80 },
    children: [new TextRun({ text: contact, size: 18, font: 'Calibri', color: '505050' })],
  }));

  // ── BODY ───────────────────────────────────────────────────────────────
  let i = startIdx;
  let currentSection = '';

  while (i < lines.length) {
    const line = lines[i].trim();
    const nxt = i + 1 < lines.length ? lines[i + 1].trim() : '';
    i++;

    if (!line) {
      children.push(new Paragraph({ spacing: { before: 0, after: 30 }, children: [] }));
      continue;
    }

    // ── Section Header ─────────────────────────────────────────────────
    if (isSectionHeader(line)) {
      currentSection = line.toUpperCase();
      children.push(new Paragraph({
        spacing: { before: 120, after: 40 },
        border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: LINE_COLOR, space: 1 } },
        children: [new TextRun({ text: line.toUpperCase(), bold: true, size: 22, font: 'Calibri', color: BLUE })],
      }));
      continue;
    }

    // ── Skills Line ────────────────────────────────────────────────────
    if (isSkillsLine(line)) {
      const parts = line.split(':', 2);
      const label = parts[0].trim();
      const skills = parts.length > 1 ? parts[1].trim() : '';
      children.push(new Paragraph({
        spacing: { before: 0, after: 0 },
        tabStops: [{ type: TabStopType.LEFT, position: LABEL_TAB }],
        children: [
          new TextRun({ text: label + '\t: ', bold: true, size: 19, font: 'Calibri' }),
          new TextRun({ text: skills, size: 19, font: 'Calibri' }),
        ],
      }));
      continue;
    }

    // ── Project Title ──────────────────────────────────────────────────
    if (isProjectTitle(line, nxt, currentSection)) {
      children.push(new Paragraph({
        spacing: { before: 80, after: 20 },
        children: [new TextRun({ text: line, bold: true, size: 19, font: 'Calibri' })],
      }));
      continue;
    }

    // ── Job Title ──────────────────────────────────────────────────────
    if (isJobTitleLine(line, nxt) && currentSection !== 'EDUCATION') {
      children.push(new Paragraph({
        spacing: { before: 80, after: 0 },
        children: [new TextRun({ text: line, bold: true, size: 20, font: 'Calibri' })],
      }));
      continue;
    }

    // ── Education lines ────────────────────────────────────────────────
    if (currentSection === 'EDUCATION' && !isBullet(line)) {
      const dm = getDateMatch(line);
      if (dm) {
        const dateStr = dm[1].trim();
        const leftStr = line.substring(0, dm.index).trim().replace(/[\s,\-–]+$/, '').trim();
        const isDegree = /master|bachelor|associate|doctor|gpa|b\.s\.|m\.s\.|b\.a\.|m\.a\./i.test(leftStr);

        children.push(new Paragraph({
          spacing: { before: isDegree ? 0 : 40, after: 0 },
          tabStops: [{ type: TabStopType.RIGHT, position: DATE_TAB }],
          children: [
            new TextRun({ text: leftStr, bold: !isDegree, italics: isDegree, size: 19, font: 'Calibri' }),
            new TextRun({ text: '\t' + dateStr, italics: isDegree, size: 19, font: 'Calibri' }),
          ],
        }));
        continue;
      }
      if (/gpa/i.test(line)) {
        children.push(new Paragraph({
          spacing: { before: 0, after: 0 },
          children: [new TextRun({ text: line, italics: true, size: 19, font: 'Calibri' })],
        }));
        continue;
      }
    }

    // ── Company/Date line ──────────────────────────────────────────────
    if (isCompanyDateLine(line) && !isBullet(line) && !isSectionHeader(line)) {
      const dm = getDateMatch(line);
      if (dm) {
        const dateStr = dm[1].trim();
        const leftStr = line.substring(0, dm.index).trim().replace(/[\s,\-–]+$/, '').trim();
        children.push(new Paragraph({
          spacing: { before: 0, after: 0 },
          tabStops: [{ type: TabStopType.RIGHT, position: DATE_TAB }],
          children: [
            new TextRun({ text: leftStr, italics: true, size: 19, font: 'Calibri' }),
            new TextRun({ text: '\t' + dateStr, italics: true, size: 19, font: 'Calibri' }),
          ],
        }));
        continue;
      }
    }

    // ── Bullet ─────────────────────────────────────────────────────────
    if (isBullet(line)) {
      const txt = line.replace(/^[•\-*]\s*/, '');
      children.push(new Paragraph({
        alignment: AlignmentType.JUSTIFIED,
        spacing: { before: 0, after: 20 },
        bullet: { level: 0 },
        children: [new TextRun({ text: txt, size: 19, font: 'Calibri' })],
      }));
      continue;
    }

    // ── Regular text (justified) ───────────────────────────────────────
    children.push(new Paragraph({
      alignment: AlignmentType.JUSTIFIED,
      spacing: { before: 0, after: 20 },
      children: [new TextRun({ text: line, size: 19, font: 'Calibri' })],
    }));
  }

  const doc = new Document({
    sections: [{
      properties: {
        page: {
          margin: {
            top: convertInchesToTwip(0.5),
            bottom: convertInchesToTwip(0.5),
            left: convertInchesToTwip(0.7),
            right: convertInchesToTwip(0.7),
          },
        },
      },
      children,
    }],
  });

  const blob = await Packer.toBlob(doc);
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
