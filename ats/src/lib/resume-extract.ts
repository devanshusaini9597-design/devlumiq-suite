/**
 * Multi-engine resume text extraction.
 * Collects candidates from DOCX, PDF libraries, and a PDF literal scraper,
 * then picks the most resume-like text instead of failing closed.
 */

const PDF_JUNK_RE =
  /\b(Type\s*Catalog|endobj|startxref|xref|trailer|obj\b|stream\b|endstream|\/Type|\/Catalog|\/Pages|\/Font|\/Length|\/Filter|FlateDecode)\b/i;

export function cleanExtractedText(raw: string): string {
  let text = raw || '';
  text = text
    .split(/\r?\n/)
    .filter((line) => {
      const t = line.trim();
      if (!t) return false;
      if (PDF_JUNK_RE.test(t) && t.length < 80) return false;
      if (/^[\d\s.]+$/.test(t)) return false;
      if (/^[\/\\<>\[\]()]+/.test(t) && t.length < 40) return false;
      if (/^(obj|endobj|stream|endstream|xref|trailer|startxref)$/i.test(t)) return false;
      return true;
    })
    .join('\n');

  text = text
    .replace(/\bType\s*Catalog\b/gi, ' ')
    .replace(/\/[A-Z][A-Za-z0-9]+\b/g, ' ')
    .replace(/\bendobj\b/gi, ' ')
    .replace(/\bstartxref\b/gi, ' ')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  text = text.replace(
    /([a-zA-Z0-9._%+\-]+)\s*@\s*\n?\s*([a-zA-Z0-9.\-]+\.[a-zA-Z]{2,})/g,
    '$1@$2',
  );
  text = text.replace(
    /([a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]{1,40})\s*\n\s*([a-zA-Z0-9.\-]*\.[a-zA-Z]{2,})/g,
    '$1$2',
  );
  return text;
}

function decodePdfLiteral(s: string): string {
  return s
    .replace(/\\n/g, '\n')
    .replace(/\\r/g, '\n')
    .replace(/\\t/g, ' ')
    .replace(/\\\(/g, '(')
    .replace(/\\\)/g, ')')
    .replace(/\\\\/g, '\\')
    .replace(/\\(\d{3})/g, (_, oct) => String.fromCharCode(parseInt(oct, 8)));
}

/** Pull visible strings from PDF content operators — works when pdf-parse returns empty. */
export function scrapePdfOperators(buffer: Buffer): string {
  const raw = buffer.toString('latin1');
  const parts: string[] = [];

  const tj = /\(((?:\\.|[^\\)]){2,240})\)\s*Tj/g;
  let m: RegExpExecArray | null;
  while ((m = tj.exec(raw)) !== null) {
    const decoded = decodePdfLiteral(m[1]).trim();
    if (decoded.length >= 2 && /[A-Za-z@]/.test(decoded)) parts.push(decoded);
  }

  const tjArr = /\[([\s\S]{0,4000}?)\]\s*TJ/g;
  while ((m = tjArr.exec(raw)) !== null) {
    const inner = m[1];
    const bits = inner.match(/\(((?:\\.|[^\\)])*)\)/g) || [];
    const line = bits
      .map((b) => decodePdfLiteral(b.slice(1, -1)))
      .join('')
      .trim();
    if (line.length >= 2 && /[A-Za-z@]/.test(line)) parts.push(line);
  }

  const title = raw.match(/\/Title\s*\(((?:\\.|[^\\)])+)\)/);
  if (title) parts.unshift(decodePdfLiteral(title[1]));

  const author = raw.match(/\/Author\s*\(((?:\\.|[^\\)])+)\)/);
  if (author) parts.unshift(decodePdfLiteral(author[1]));

  return parts.join('\n');
}

function scoreResumeText(text: string): number {
  if (!text || text.length < 20) return 0;
  let score = Math.min(48, text.length / 25);
  if (/[a-zA-Z0-9._%+\-]+@[a-zA-Z0-9.\-]+\.[a-zA-Z]{2,}/.test(text)) score += 28;
  if (/\+?\d[\d\s().-]{8,}\d/.test(text)) score += 10;
  if (/\b(experience|education|skills|university|engineer|developer|summary|linkedin)\b/i.test(text)) {
    score += 18;
  }
  const junk = (text.match(/\b(catalog|endobj|xref|flatedecode|startxref)\b/gi) || []).length;
  score -= junk * 12;
  const words = text.split(/\s+/).filter((w) => w.length >= 2);
  const readable = words.filter((w) => /[a-zA-Z]/.test(w)).length;
  if (words.length && readable / words.length < 0.25) score -= 20;
  return score;
}

async function tryMammoth(buffer: Buffer): Promise<string> {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mammoth = require('mammoth');
    const result = await mammoth.extractRawText({ buffer });
    return String(result?.value || '');
  } catch {
    return '';
  }
}

async function tryPdfParseV2(buffer: Buffer): Promise<string> {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require('pdf-parse');
    const PDFParse = mod.PDFParse || mod.PDFParse?.PDFParse;
    if (typeof mod.PDFParse === 'function') {
      const parser = new mod.PDFParse({ data: buffer });
      try {
        const result = await parser.getText();
        return String(result?.text || result?.pages?.map((p: { text?: string }) => p.text).join('\n') || '');
      } finally {
        try {
          await parser.destroy();
        } catch { /* ignore */ }
      }
    }
  } catch {
    /* ignore */
  }
  return '';
}

async function tryPdfParseFn(buffer: Buffer): Promise<string> {
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const pdfParse = require('pdf-parse');
    const fn = typeof pdfParse === 'function' ? pdfParse : pdfParse?.default;
    if (typeof fn === 'function') {
      const result = await fn(buffer);
      return String(result?.text || '');
    }
  } catch {
    /* ignore */
  }
  return '';
}

async function tryUnpdf(buffer: Buffer): Promise<string> {
  try {
    const unpdf = await import('unpdf');
    const getDocumentProxy = unpdf.getDocumentProxy || (unpdf as { getDocumentProxy?: unknown }).getDocumentProxy;
    const extractText = unpdf.extractText || (unpdf as { extractText?: unknown }).extractText;
    if (typeof getDocumentProxy !== 'function' || typeof extractText !== 'function') return '';
    const pdf = await getDocumentProxy(new Uint8Array(buffer));
    const { text } = await extractText(pdf, { mergePages: true });
    const raw: unknown = text;
    if (typeof raw === 'string') return raw;
    if (Array.isArray(raw)) return raw.map((p) => String(p ?? '')).join('\n');
    return '';
  } catch {
    return '';
  }
}

export type ExtractedResumeText = {
  text: string;
  method: string;
  score: number;
  tried: string[];
};

export async function extractResumeText(
  buffer: Buffer,
  mimeType: string,
  fileName: string,
): Promise<ExtractedResumeText> {
  const ext = fileName.slice(fileName.lastIndexOf('.')).toLowerCase();
  const tried: { method: string; text: string }[] = [];

  if (ext === '.txt' || mimeType === 'text/plain') {
    tried.push({ method: 'plain-text', text: buffer.toString('utf-8') });
  }

  if (
    ext === '.docx' ||
    ext === '.doc' ||
    mimeType.includes('wordprocessingml') ||
    mimeType.includes('msword')
  ) {
    tried.push({ method: 'mammoth-docx', text: await tryMammoth(buffer) });
  }

  const looksPdf =
    ext === '.pdf' ||
    mimeType === 'application/pdf' ||
    mimeType === 'application/octet-stream' ||
    buffer.slice(0, 5).toString() === '%PDF-';

  if (looksPdf) {
    tried.push({ method: 'pdf-parse-v2', text: await tryPdfParseV2(buffer) });
    tried.push({ method: 'pdf-parse-fn', text: await tryPdfParseFn(buffer) });
    tried.push({ method: 'unpdf', text: await tryUnpdf(buffer) });
    tried.push({ method: 'pdf-operators', text: scrapePdfOperators(buffer) });
  }

  const utf8 = buffer.toString('utf8');
  if (!utf8.includes('%PDF') && !PDF_JUNK_RE.test(utf8.slice(0, 1500))) {
    const runs = (utf8.match(/[A-Za-z0-9@._+\-/#,&()'’ ]{4,}/g) || []).filter((s) => /[a-zA-Z]{3,}/.test(s));
    tried.push({ method: 'ascii-runs', text: runs.join('\n') });
  }

  let best: ExtractedResumeText = { text: '', method: 'none', score: 0, tried: tried.map((t) => t.method) };
  for (const c of tried) {
    const cleaned = cleanExtractedText(c.text);
    const score = scoreResumeText(cleaned);
    if (score > best.score) {
      best = { text: cleaned, method: c.method, score, tried: best.tried };
    }
  }

  // Accept modest extracts (email-only headers still beat empty)
  if (best.score < 8 && best.text.length < 30) {
    return { text: '', method: 'none', score: 0, tried: best.tried };
  }
  return best;
}
