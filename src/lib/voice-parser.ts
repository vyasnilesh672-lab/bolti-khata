import type { EntryType } from "./khata-types";
import { getDemoTodayIso } from "./khata-format";

export interface SampleVoicePhrase {
  id: string;
  label: string;
  language: "Gujarati" | "Hindi" | "Hinglish";
  phrase: string;
  gloss: string;
}

export const SAMPLE_VOICE_PHRASES: SampleVoicePhrase[] = [
  {
    id: "ramesh-tel",
    label: "Gujarati · Udhaar",
    language: "Gujarati",
    phrase: "Rameshbhai ne 2 peti tel 1800 udhaar",
    gloss: "2 tins cooking oil on credit for Rameshbhai",
  },
  {
    id: "sita-jama",
    label: "Gujarati · Jama",
    language: "Gujarati",
    phrase: "Sita ben e 500 jama karya",
    gloss: "Sitaben paid ₹500 toward her khata",
  },
  {
    id: "mahesh-gehu",
    label: "Hindi · Udhaar",
    language: "Hindi",
    phrase: "Maheshbhai ko 3 bori gehu 2400 udhar diya",
    gloss: "3 sacks of wheat on credit for Maheshbhai",
  },
  {
    id: "kiran-cash",
    label: "Hinglish · Jama",
    language: "Hinglish",
    phrase: "Kiranben paid 1200 cash for chana dal",
    gloss: "₹1,200 cash received from Kiranben",
  },
  {
    id: "prakash-lasan",
    label: "Gujarati · Baki",
    language: "Gujarati",
    phrase: "Prakashbhai ne 15 kg lasan 1200 baki",
    gloss: "15 kg raw garlic on credit for Prakashbhai",
  },
];

export interface ParsedVoiceDraft {
  customerName: string;
  amount: number;
  type: EntryType;
  item: string;
  date: string;
  detectedLanguage: string;
  matchedSignals: string[];
  rawPhrase: string;
}

export interface VoiceParseResult {
  ok: boolean;
  draft?: ParsedVoiceDraft;
  error?: string;
}

const JAMA_KEYWORDS = [
  "jama",
  "karya",
  "paid",
  "received",
  "vasul",
  "cash mila",
  "diye",
  "aapya",
  "mila",
  "credit received",
  "settlement",
  "payment",
  "જમા",
  "जमा",
];

const UDHAAR_KEYWORDS = [
  "udhaar",
  "udhar",
  "baki",
  "baaki",
  "credit",
  "khata",
  "likh",
  "lakh",
  "diya",
  "didha",
  "due",
  "ઉધાર",
  "બાકી",
  "उधार",
  "बाकी",
];

const UNIT_WORDS = new Set([
  "peti",
  "bori",
  "kg",
  "kilo",
  "gm",
  "gram",
  "litre",
  "liter",
  "ltr",
  "packet",
  "dabba",
  "box",
  "bag",
  "tin",
  "katta",
  "dozen",
  "piece",
  "pcs",
]);

const CONNECTOR_WORDS = new Set([
  "ne",
  "e",
  "ko",
  "se",
  "ka",
  "ke",
  "ki",
  "no",
  "ni",
  "na",
  "for",
  "from",
  "to",
  "rupees",
  "rupiya",
  "rs",
  "inr",
]);

const ACTION_STOP_WORDS = new Set([
  "udhaar",
  "udhar",
  "baki",
  "baaki",
  "jama",
  "karya",
  "kari",
  "karo",
  "paid",
  "cash",
  "received",
  "diya",
  "didha",
  "aapya",
  "mila",
  "khata",
  "credit",
  "debit",
  "likh",
  "lakh",
  "payment",
  "today",
  "aaje",
  "aaj",
  "kal",
  "yesterday",
]);

const ITEM_GLOSS: Record<string, string> = {
  tel: "Cooking oil (tel)",
  lasan: "Garlic (lasan)",
  gehu: "Wheat (gehu)",
  chokha: "Rice (chokha)",
  khand: "Sugar (khand)",
  dal: "Dal",
  "chana dal": "Chana dal",
  "toor dal": "Toor dal",
  masala: "Spices (masala)",
  cha: "Tea (cha)",
  besan: "Besan",
};

function titleCase(str: string): string {
  return str
    .split(/\s+/)
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

export function parseVernacularPhrase(input: string): VoiceParseResult {
  const nativeWords: Record<string, string> = {
    "ને": "ne", "એ": "e", "જમા": "jama", "કર્યા": "karya", "ઉધાર": "udhaar", "બાકી": "baki",
    "પેટી": "peti", "બોરી": "bori", "કિલો": "kg", "તેલ": "tel", "લસણ": "lasan", "રૂપિયા": "rupees",
    "को": "ko", "ने": "ne", "जमा": "jama", "उधार": "udhaar", "बाकी": "baki", "दिया": "diya",
    "बोरी": "bori", "पेटी": "peti", "किलो": "kg", "तेल": "tel", "गेहूं": "gehu", "रुपये": "rupees",
  };
  const cleaned = input.replace(/[૦-૯]/g, d => String(d.charCodeAt(0) - 0x0ae6))
    .replace(/[०-९]/g, d => String(d.charCodeAt(0) - 0x0966))
    .replace(/(\d),(?=\d)/g, "$1").replace(/₹/g, " ")
    .replace(/[!?;:।]/g, " ").replace(/\s+/g, " ").trim();
  const normalized = cleaned.split(" ").map(word => nativeWords[word] ?? word).join(" ");
  if (!cleaned) {
    return { ok: false, error: "Speak or enter a shop phrase first." };
  }

  const lower = normalized.toLowerCase();
  const signals: string[] = [];

  // Detect language flavor heuristically for demo transparency
  let detectedLanguage = "Hinglish";
  if (/\b(ne|karya|didha|aapya|aaje|peti|lasan|chokha|khand)\b/i.test(lower) || /[\u0A80-\u0AFF]/.test(cleaned)) {
    detectedLanguage = "Gujarati / Hinglish";
  } else if (/\b(ko|diya|baaki|bori|gehu|aaj|mila)\b/i.test(lower) || /[\u0900-\u097F]/.test(cleaned)) {
    detectedLanguage = "Hindi / Hinglish";
  }

  // Detect udhaar vs jama
  const hasKeyword = (kw: string) => (` ${lower} `).includes(` ${kw} `);
  const isJama = JAMA_KEYWORDS.some(hasKeyword);
  const isUdhaar = UDHAAR_KEYWORDS.some(hasKeyword);
  let type: EntryType = "udhaar";
  if (isJama && !isUdhaar) {
    type = "jama";
    signals.push("Detected payment received (jama)");
  } else if (isUdhaar) {
    type = "udhaar";
    signals.push("Detected credit entry (udhaar / baki)");
  } else if (/\bcash\b/i.test(lower)) {
    type = "jama";
    signals.push("Detected cash settlement");
  } else {
    signals.push("Defaulted to credit (udhaar) — editable below");
  }

  // Extract numbers with context to distinguish quantity vs rupee amount
  const tokens = normalized.split(" ");
  const numericIndices: { idx: number; val: number; isQty: boolean }[] = [];

  tokens.forEach((tok, idx) => {
    const match = /^(\d+(?:\.\d+)?)$/.exec(tok);
    if (!match) return;
    const val = Number(match[1]);
    const nextTok = (tokens[idx + 1] ?? "").toLowerCase();
    const isQty = UNIT_WORDS.has(nextTok);
    numericIndices.push({ idx, val, isQty });
  });

  // Amount is the non-quantity number (preferring the largest / last rupee figure)
  const amountCandidates = numericIndices.filter((n) => !n.isQty && n.val > 0);
  const chosenAmount = amountCandidates.at(-1);

  if (!chosenAmount || !Number.isFinite(chosenAmount.val) || chosenAmount.val <= 0) {
    return {
      ok: false,
      error: "Could not find a valid rupee amount. Try including a number like '1800' or '500'.",
    };
  }

  signals.push(`Amount ₹${chosenAmount.val}`);

  // Extract customer name: tokens before first connector ('ne', 'e', 'ko', 'paid') or before first number
  const nameTokens: string[] = [];
  for (let i = 0; i < tokens.length; i++) {
    const raw = tokens[i] ?? "";
    const lw = raw.toLowerCase();
    if (/^\d/.test(raw)) break;
    if (i > 0 && (CONNECTOR_WORDS.has(lw) || ACTION_STOP_WORDS.has(lw))) {
      break;
    }
    if (i === 0 && (CONNECTOR_WORDS.has(lw) || ACTION_STOP_WORDS.has(lw))) {
      continue;
    }
    nameTokens.push(raw);
    // Stop right after honorific suffix word like "ben" or "bhai"
    if (lw === "ben" || lw === "bhai" || lw === "ji" || lw === "shri") {
      break;
    }
  }

  const customerName = nameTokens.length > 0 ? titleCase(nameTokens.join(" ")) : "Walk-in Customer";
  if (nameTokens.length > 0) {
    signals.push(`Customer: ${customerName}`);
  }

  // Extract item description from remaining middle tokens
  const usedNameCount = nameTokens.length;
  const itemTokens: string[] = [];
  for (let i = usedNameCount; i < tokens.length; i++) {
    if (i === chosenAmount.idx) continue;
    const raw = tokens[i] ?? "";
    const lw = raw.toLowerCase();
    if (CONNECTOR_WORDS.has(lw) || ACTION_STOP_WORDS.has(lw)) continue;
    itemTokens.push(raw);
  }

  let item = itemTokens.join(" ").trim();
  if (!item) {
    item = type === "jama" ? "Khata payment received" : "General kirana goods";
  } else {
    // Add subtle English clarification if a single local word is recognized
    const lowerItem = item.toLowerCase();
    for (const [slang, gloss] of Object.entries(ITEM_GLOSS)) {
      if (lowerItem === slang) {
        item = gloss;
        break;
      }
    }
    signals.push(`Item: ${item}`);
  }

  // Date detection (defaults to demo today, supports 'kal' / 'yesterday')
  let date = getDemoTodayIso();
  if (/\b(kal|yesterday)\b/i.test(lower)) {
    date = "2026-12-04";
    signals.push("Date: Yesterday (04 Dec 2026)");
  }

  return {
    ok: true,
    draft: {
      customerName,
      amount: Math.round(chosenAmount.val),
      type,
      item,
      date,
      detectedLanguage,
      matchedSignals: signals,
      rawPhrase: input.trim(),
    },
  };
}