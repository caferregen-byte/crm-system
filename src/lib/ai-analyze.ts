import { fieldsToNarrative, type FlatFields } from "./wufoo";

export type AiLeadAnalysis = {
  summary: string;
  budgetAnalysis: string;
  intentScore: number;
  qualificationScore: number;
  budgetTier: number;
  recommendedAngle: string;
  nextStepHint: string;
};

function trunc(s: string, max: number): string {
  const t = s.trim();
  return t.length <= max ? t : t.slice(0, max).trimEnd() + "…";
}

function fieldByKeysOrHints(
  fields: FlatFields | undefined,
  exactKeys: string[],
  hintPatterns: RegExp[]
): string {
  if (!fields) return "";
  for (const k of exactKeys) {
    const v = fields[k]?.trim();
    if (v) return v;
  }

  for (const [k, raw] of Object.entries(fields)) {
    const key = k.toLowerCase();
    const value = raw?.trim();
    if (!value) continue;
    if (hintPatterns.some((p) => p.test(key))) return value;
  }
  return "";
}

function heuristicAnalysis(text: string, fields?: FlatFields): AiLeadAnalysis {
  const safe = typeof text === "string" ? text : "";
  const lower = safe.toLowerCase();
  let intent = 50;
  let qual = 50;
  let budgetTier = 1;

  // Bütçe seçimi (3000/6000/9000 Euro)
  const butceMatch = safe.match(/^(3000|6000|9000)\s*Euro$/im);
  if (butceMatch) {
    const butce = parseInt(butceMatch[1], 10);
    budgetTier = butce >= 6000 ? 3 : 2;
    intent += butce >= 6000 ? 15 : 8;
    qual += butce >= 6000 ? 15 : 5;
  }

  // Mevcut ciro
  if (/10\.000.*30\.000|30\.000.*50\.000|50\.000|100\.000/i.test(safe)) { intent += 10; qual += 10; }
  if (/3\.000.*10\.000/i.test(safe)) { intent += 5; }

  // Aciliyet / motivasyon
  if (/acil|hemen|bu hafta|asap|artık|bıktım|sıkıldım/i.test(lower)) intent += 15;
  if (/kararsız|belki|sonra|düşüneyim|emin değil/i.test(lower)) intent -= 20;
  if (/5 yıldan fazla|3.*5 yıl|yıllardır/i.test(lower)) { intent += 5; qual += 5; }

  // Yüksek bilet sinyalleri
  if (/9000|premium|vip|hızlı/i.test(lower)) { budgetTier = Math.max(budgetTier, 3); intent += 10; }

  intent = Math.max(0, Math.min(100, intent));
  qual = Math.max(0, Math.min(100, qual));

  // Özet: 4 kritik field'dan parçaları birleştir
  const parcalar: string[] = [];

  // Field6: Tam olarak ne iş yapıyorsun?
  const is = fieldByKeysOrHints(
    fields,
    ["Field6"],
    [/tam olarak ne iş/, /ne is yapiyorsun/, /iş yapıyorsun/, /meslek/, /is\/meslek/]
  );
  if (is && is.length > 2) parcalar.push(trunc(is, 45));

  // Field8: 12 haftalık hedef
  const hedef = fieldByKeysOrHints(
    fields,
    ["Field8"],
    [/12 hafta/, /hangi hedefe ulaşmak/, /hangi konuda destek/, /hedefin nedir/]
  );
  if (hedef && hedef.length > 2) parcalar.push(`Hedef: ${trunc(hedef, 55)}`);

  // Field9: En büyük engel
  const engel = fieldByKeysOrHints(
    fields,
    ["Field9"],
    [/en büyük engel/, /zorlaştı?ran/, /aşamadığın/, /neden başaramad/]
  );
  if (engel && engel.length > 2) parcalar.push(`Engel: ${trunc(engel, 55)}`);

  // Field11: Ne zamandır
  const suredir = fieldByKeysOrHints(
    fields,
    ["Field11"],
    [/ne zamandır/, /ne kadar süredir/, /sorunu ne zamandır/, /since when/]
  );
  if (suredir && suredir.length > 0) parcalar.push(`${suredir} zamandır`);

  // Bütçe seçimi
  if (butceMatch) parcalar.push(`${butceMatch[1]}€ bütçe`);

  const summary =
    parcalar.length > 0
      ? parcalar.join(" • ")
      : safe.length < 50
      ? "Çok kısa başvuru — telefonla teyit et"
      : "Standart başvuru — görüşmede değerlendir";

  return {
    summary,
    budgetAnalysis:
      budgetTier >= 2
        ? "Bütçe seçimi yapılmış; teklif öncesi ödeme kapasitesini teyit et."
        : "Net bütçe yok; ilk görüşmede bütçe ve hazır ödeme sorusu sor.",
    intentScore: intent,
    qualificationScore: qual,
    budgetTier,
    recommendedAngle:
      "Önce hedefi ve mevcut durumu netleştir; 3000€+ paket için ROI ve zaman kazancı çerçevesinde konuş.",
    nextStepHint:
      intent >= 60
        ? "Kısa bir ön görüşme + takvim linki; karar verici mi teyit et."
        : "Önce ihtiyaç ve engel (para/zaman/güven) keşfi; sonra Zoom.",
  };
}

function buildPromptContext(fields: FlatFields): string {
  const get = (k: string) => fields[k]?.trim() ?? "";
  const lines: string[] = [];

  const is =
    get("Field6") ||
    fieldByKeysOrHints(fields, [], [/tam olarak ne iş/, /ne is yapiyorsun/, /iş yapıyorsun/, /meslek/]);
  const hedef =
    get("Field8") ||
    fieldByKeysOrHints(fields, [], [/12 hafta/, /hangi hedefe ulaşmak/, /hangi konuda destek/, /hedefin nedir/]);
  const engel =
    get("Field9") ||
    fieldByKeysOrHints(fields, [], [/en büyük engel/, /zorlaştı?ran/, /aşamadığın/, /neden başaramad/]);
  const suredir =
    get("Field11") ||
    fieldByKeysOrHints(fields, [], [/ne zamandır/, /ne kadar süredir/, /sorunu ne zamandır/, /since when/]);
  const ciro = Object.values(fields).find((v) => /^Aylık/i.test(v ?? "")) ?? "";
  const butce = Object.values(fields).find((v) => /^(3000|6000|9000)\s*Euro$/i.test(v ?? "")) ?? "";

  if (is) lines.push(`İş / Meslek: ${is}`);
  if (hedef) lines.push(`12 haftalık hedef: ${hedef}`);
  if (engel) lines.push(`En büyük engel: ${engel}`);
  if (suredir) lines.push(`Sorunu ne zamandır yaşıyor: ${suredir}`);
  if (ciro) lines.push(`Mevcut ciro: ${ciro}`);
  if (butce) lines.push(`Seçilen bütçe paketi: ${butce}`);

  // Diğer alanları da ekle (bağlam için)
  const known = new Set(["Field6", "Field8", "Field9", "Field11"]);
  for (const [k, v] of Object.entries(fields)) {
    if (known.has(k) || !v?.trim()) continue;
    if (/^Field\d+$/i.test(k)) lines.push(`${k}: ${v}`);
  }

  return lines.join("\n");
}

export async function analyzeLeadFromFields(fields: FlatFields): Promise<AiLeadAnalysis> {
  const narrative = fieldsToNarrative(fields);
  const apiKey = process.env.OPENAI_API_KEY;

  if (!apiKey) {
    return heuristicAnalysis(narrative, fields);
  }

  try {
    const context = buildPromptContext(fields);

    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL ?? "gpt-4o-mini",
        temperature: 0.3,
        messages: [
          {
            role: "system",
            content: `Sen yüksek fiyatlı (3000€+) koçluk/danışmanlık satışlarında uzman bir closer'sın.
Aşağıdaki başvuru formunu analiz et. En önemli 4 alan şunlar:
- İş / Meslek: adayın ne iş yaptığı
- 12 haftalık hedef: neyi başarmak istiyor
- En büyük engel: şimdiye kadar neden başaramadı
- Ne zamandır yaşıyor: sorunun süresi

JSON döndür. Alanlar:
- summary: adayın işini, hedefini, engelini ve süreyi 1-2 doğal Türkçe cümleyle özetle. Jenerik kelimeler kullanma, adayın kendi cümlelerinden çıkan somut detayları yaz.
- budgetAnalysis: bütçe durumu Türkçe 1 cümle
- intentScore: 0-100 niyet skoru
- qualificationScore: 0-100 uygunluk skoru
- budgetTier: 0-4 bütçe seviyesi
- recommendedAngle: Türkçe satış açısı önerisi
- nextStepHint: Türkçe sonraki adım`,
          },
          {
            role: "user",
            content: context,
          },
        ],
        response_format: { type: "json_object" },
      }),
    });

    if (!res.ok) {
      return heuristicAnalysis(narrative, fields);
    }

    const data = (await res.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    const raw = data.choices?.[0]?.message?.content;
    if (!raw) return heuristicAnalysis(narrative, fields);
    const parsed = JSON.parse(raw) as AiLeadAnalysis;
    return {
      summary: parsed.summary,
      budgetAnalysis: parsed.budgetAnalysis,
      intentScore: clamp(parsed.intentScore, 0, 100),
      qualificationScore: clamp(parsed.qualificationScore, 0, 100),
      budgetTier: clamp(parsed.budgetTier, 0, 4),
      recommendedAngle: parsed.recommendedAngle,
      nextStepHint: parsed.nextStepHint,
    };
  } catch {
    return heuristicAnalysis(narrative, fields);
  }
}

function clamp(n: number, min: number, max: number) {
  if (Number.isNaN(n)) return min;
  return Math.max(min, Math.min(max, n));
}
