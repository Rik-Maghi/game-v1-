// PDF Text Extraction (PDF.js) & Quiz Generator (BYOK Gemini API + Offline Fallback)

const PDFJS_CDN = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
const PDFJS_WORKER = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';

let pdfjsLoaded = false;

async function ensurePdfJs() {
  if (pdfjsLoaded && window.pdfjsLib) return window.pdfjsLib;
  await new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = PDFJS_CDN;
    s.onload = resolve;
    s.onerror = () => reject(new Error('Failed to load PDF.js'));
    document.head.appendChild(s);
  });
  window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS_WORKER;
  pdfjsLoaded = true;
  return window.pdfjsLib;
}

export async function extractTextFromPdf(file) {
  const pdfjs = await ensurePdfJs();
  const arrayBuffer = await file.arrayBuffer();
  const pdf = await pdfjs.getDocument({ data: arrayBuffer }).promise;

  const pages = [];
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i);
    const content = await page.getTextContent();
    const text = content.items.map((item) => item.str).join(' ').replace(/\s+/g, ' ').trim();
    if (text.length > 15) {
      pages.push(`[Slide ${i}] ${text}`);
    }
  }
  return pages.join('\n');
}

export async function generateQuizWithGemini(slideText, apiKey, uiLang = 'id', choicesCount = 4, questionCount = 15) {
  const langInstruction = uiLang === 'id'
    ? 'Buat pertanyaan dan pilihan jawaban dalam Bahasa Indonesia yang jelas dan ringkas.'
    : 'Create clear, concise questions and answer choices in English.';

  const prompt = `You are a university lecturer creating a fast-paced quiz game from lecture slides.
${langInstruction}
Generate exactly ${questionCount} multiple-choice questions based ONLY on the slide content below.
Each question MUST have:
- "prompt": short, clear question (max 110 chars)
- "options": array of exactly ${choicesCount} short answer choices (each max 45 chars)
- "answerIdx": integer index (0 to ${choicesCount - 1}) of the correct option

Return ONLY a valid JSON array, no markdown fences, no extra text.

SLIDE CONTENT:
${slideText.slice(0, 14000)}`;

  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey.trim())}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.4,
        responseMimeType: 'application/json',
      },
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Gemini API Error (${res.status}): ${errText.slice(0, 160)}`);
  }

  const data = await res.json();
  const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
  const cleaned = rawText.replace(/```json|```/gi, '').trim();
  const parsed = JSON.parse(cleaned);

  if (!Array.isArray(parsed) || parsed.length === 0) {
    throw new Error('AI returned empty question list.');
  }

  return parsed
    .filter((q) => q && q.prompt && Array.isArray(q.options) && q.options.length >= 2 && Number.isInteger(q.answerIdx))
    .map((q) => ({
      prompt: String(q.prompt).slice(0, 140),
      options: q.options.slice(0, choicesCount).map((o) => String(o).slice(0, 60)),
      answerIdx: Math.min(Math.max(0, q.answerIdx), Math.min(q.options.length, choicesCount) - 1),
    }));
}

// Smart Offline Fallback: builds fill-in-the-blank / concept questions from slide text without any API key
export function generateQuizOffline(slideText, choicesCount = 4) {
  const sentences = slideText
    .replace(/\[Slide \d+\]/g, '.')
    .split(/[.!?\n]+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 35 && s.length <= 160);

  // Extract candidate keywords (capitalized or >=5 letter technical words)
  const stopWords = new Set(['adalah', 'dengan', 'untuk', 'dalam', 'yang', 'pada', 'dari', 'atau', 'akan', 'dapat', 'sebagai', 'merupakan', 'this', 'that', 'with', 'from', 'have', 'which', 'their', 'about', 'there', 'where', 'these', 'those', 'slide']);
  const allKeywords = [];
  const kwSet = new Set();

  sentences.forEach((s) => {
    const words = s.match(/[A-Za-z][A-Za-z0-9_-]{3,}/g) || [];
    words.forEach((w) => {
      const lw = w.toLowerCase();
      if (!stopWords.has(lw) && !kwSet.has(lw) && w.length <= 22) {
        kwSet.add(lw);
        allKeywords.push(w);
      }
    });
  });

  const questions = [];
  for (const s of sentences) {
    if (questions.length >= 20) break;
    const words = s.match(/[A-Za-z][A-Za-z0-9_-]{4,}/g) || [];
    const target = words.find((w) => !stopWords.has(w.toLowerCase()) && w.length <= 22);
    if (!target || allKeywords.length < choicesCount) continue;

    const blanked = s.replace(new RegExp(`\\b${target}\\b`), '_____');
    if (blanked === s) continue;

    const distractors = [];
    const used = new Set([target.toLowerCase()]);
    let tries = 0;
    while (distractors.length < choicesCount - 1 && tries < 60) {
      tries++;
      const cand = allKeywords[Math.floor(Math.random() * allKeywords.length)];
      if (!used.has(cand.toLowerCase())) {
        used.add(cand.toLowerCase());
        distractors.push(cand);
      }
    }
    if (distractors.length < choicesCount - 1) continue;

    const opts = [target, ...distractors];
    // Shuffle
    let answerIdx = 0;
    for (let i = opts.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [opts[i], opts[j]] = [opts[j], opts[i]];
      if (i === answerIdx) answerIdx = j;
      else if (j === answerIdx) answerIdx = i;
    }

    questions.push({
      prompt: blanked.slice(0, 130),
      options: opts,
      answerIdx,
    });
  }

  return questions;
}
