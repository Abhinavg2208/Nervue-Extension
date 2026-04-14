/**
 * Client-side file parsing — PDF and DOCX to plain text.
 * Runs entirely in the browser, no backend needed.
 */

export async function parseFile(file: File): Promise<string> {
  const name = file.name.toLowerCase();

  if (name.endsWith('.txt') || file.type === 'text/plain') {
    return file.text();
  }

  if (name.endsWith('.pdf') || file.type === 'application/pdf') {
    return parsePDF(file);
  }

  if (name.endsWith('.docx') || file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
    return parseDOCX(file);
  }

  throw new Error('Unsupported file type. Please upload a PDF, DOCX, or TXT file.');
}

async function parsePDF(file: File): Promise<string> {
  const pdfjsLib = await import('pdfjs-dist');
  const workerUrl = await import('pdfjs-dist/build/pdf.worker.min.js?url');

  pdfjsLib.GlobalWorkerOptions.workerSrc = workerUrl.default;

  const arrayBuffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(arrayBuffer) });
  const pdf = await loadingTask.promise;

  const pages: string[] = [];
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();

    // Preserve line breaks using hasEOL and transform properties
    let pageText = '';
    let lastY: number | null = null;

    for (const item of content.items as any[]) {
      const str = item.str ?? '';
      if (!str && !item.hasEOL) continue;

      // Detect line break: either hasEOL flag or Y-coordinate changed
      const itemY = item.transform ? item.transform[5] : null;
      if (lastY !== null && itemY !== null && Math.abs(itemY - lastY) > 2) {
        pageText += '\n';
      } else if (item.hasEOL) {
        pageText += '\n';
      } else if (pageText && !pageText.endsWith('\n') && !pageText.endsWith(' ') && str) {
        pageText += ' ';
      }

      pageText += str;
      if (itemY !== null) lastY = itemY;
    }

    pages.push(pageText.trim());
  }

  return pages.join('\n\n');
}

async function parseDOCX(file: File): Promise<string> {
  const mammoth = await import('mammoth');
  const arrayBuffer = await file.arrayBuffer();
  const result = await mammoth.extractRawText({ arrayBuffer });
  return result.value;
}
