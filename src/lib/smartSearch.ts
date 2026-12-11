/**
 * Intelligent fuzzy + synonym + multi-token search scorer for Hello Ghana
 * Handles typos (e.g. "passprt", "drvier"), multi-word unordered queries,
 * and everyday Ghanaian synonyms (e.g. "dumsor" -> ECG, "momo" -> Invoice).
 */

const SYNONYM_GROUPS: string[][] = [
  ["passport", "travel", "mfa", "biometric", "embassy", "visa", "gis", "immigration"],
  ["ghana card", "nia", "national id", "identification", "identity", "ecowas", "card"],
  ["license", "licence", "dvla", "driving", "driver", "vehicle", "car", "roadworthy"],
  ["tax", "tin", "gra", "revenue", "tcc", "vat", "clearance", "paye"],
  ["health", "nhis", "nhia", "hospital", "clinic", "medical", "insurance", "929", "fda", "ambulance"],
  ["light", "dumsor", "ecg", "nedco", "electricity", "power", "prepaid", "meter", "energy"],
  ["water", "gwcl", "pipe", "utility", "purc"],
  ["telecom", "sim", "nca", "network", "mtn", "telecel", "airteltigo", "spam", "cyber"],
  ["birth", "bdr", "death", "certificate", "registry"],
  ["school", "waec", "wassce", "bece", "ges", "sltf", "loan", "nss", "university", "gpa", "cwa", "exam", "test", "quiz", "mark", "grade", "script", "lesson"],
  ["business", "company", "orc", "rgd", "register", "invoice", "momo", "receipt", "excel", "spreadsheet", "form"],
  ["pdf", "document", "docx", "word", "merge", "split", "compress", "sign", "convert", "scan", "ocr"],
  ["image", "photo", "picture", "poster", "design", "graphix", "crop", "resize", "background"],
  ["land", "lands", "title", "property", "police", "fire", "court", "legal", "justice", "chraj"],
  ["pension", "ssnit", "npra", "retire", "salary", "payslip", "cagd"],
];

function levenshtein(a: string, b: string): number {
  if (a === b) return 0;
  const al = a.length;
  const bl = b.length;
  if (al === 0) return bl;
  if (bl === 0) return al;
  const dp = new Array<number>(bl + 1);
  for (let j = 0; j <= bl; j++) dp[j] = j;
  for (let i = 1; i <= al; i++) {
    let prev = i - 1;
    dp[0] = i;
    for (let j = 1; j <= bl; j++) {
      const temp = dp[j];
      if (a[i - 1] === b[j - 1]) {
        dp[j] = prev;
      } else {
        dp[j] = Math.min(prev, dp[j], dp[j - 1]) + 1;
      }
      prev = temp;
    }
  }
  return dp[bl];
}

function expandToken(token: string): string[] {
  const expanded = new Set<string>([token]);
  for (const group of SYNONYM_GROUPS) {
    const hitsGroup = group.some(
      (term) =>
        term === token ||
        term.includes(token) ||
        (token.length >= 4 && levenshtein(token, term) <= 1)
    );
    if (hitsGroup) {
      group.forEach((term) => expanded.add(term));
    }
  }
  return Array.from(expanded);
}

/**
 * Returns a relevance score (> 0 means match, 0 means no match).
 */
export function smartSearchScore(query: string, fields: Array<string | undefined>): number {
  const q = query.trim().toLowerCase();
  if (!q) return 1;

  const normalizedFields = fields
    .filter((f): f is string => Boolean(f))
    .map((f) => f.toLowerCase());
  const fullBlob = normalizedFields.join(" ");
  const blobWords = fullBlob.split(/[^a-z0-9]+/).filter(Boolean);

  let score = 0;

  // Direct full-phrase match bonus (highest priority)
  normalizedFields.forEach((f, idx) => {
    if (f.includes(q)) {
      score += idx === 0 ? 120 : 75;
    }
  });

  const tokens = q.split(/\s+/).filter(Boolean);
  let matchedTokens = 0;

  for (const token of tokens) {
    let tokenBest = 0;

    // Exact substring in blob
    if (fullBlob.includes(token)) {
      tokenBest = Math.max(tokenBest, 45);
    }

    // Prefix match on words
    if (blobWords.some((w) => w.startsWith(token))) {
      tokenBest = Math.max(tokenBest, 38);
    }

    // Fuzzy typo tolerance on words
    const maxDist = token.length >= 7 ? 2 : token.length >= 4 ? 1 : 0;
    if (maxDist > 0 && tokenBest === 0) {
      for (const w of blobWords) {
        if (Math.abs(w.length - token.length) <= maxDist && levenshtein(token, w) <= maxDist) {
          tokenBest = Math.max(tokenBest, 24);
          break;
        }
      }
    }

    // Synonym expansion match
    if (tokenBest === 0) {
      const synonyms = expandToken(token);
      if (synonyms.some((syn) => fullBlob.includes(syn))) {
        tokenBest = 22;
      }
    }

    if (tokenBest > 0) {
      matchedTokens += 1;
      score += tokenBest;
    }
  }

  // Require all tokens to match (or at least 1 if multi-word synonym/fuzzy)
  if (tokens.length > 1 && matchedTokens < Math.ceil(tokens.length * 0.6)) {
    return 0;
  }

  return matchedTokens > 0 ? score : 0;
}

/**
 * Filter and rank items by intelligent search relevance.
 */
export function smartFilterAndRank<T>(
  items: T[],
  query: string,
  getFields: (item: T) => Array<string | undefined>
): T[] {
  const q = query.trim();
  if (!q) return items;
  return items
    .map((item) => ({ item, score: smartSearchScore(q, getFields(item)) }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((entry) => entry.item);
}
