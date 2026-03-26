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
  if (/5 yıldan fazla|3.*5 yıl/i.test(lower)) { intent += 5; qual += 5; }

  // Yüksek bilet sinyalleri
  if (/9000|premium|vip|hızlı/i.test(lower)) { budgetTier = Math.max(budgetTier, 3); intent += 10; }

  intent = Math.max(0, Math.min(100, intent));
  qual = Math.max(0, Math.min(100, qual));

  // Anlamlı özet üret
  const parcalar: string[] = [];

  // Meslek
  const meslek = fields?.["Field7"]?.trim();
  if (meslek && meslek.length > 2) parcalar.push(meslek);

  // Bütçe
  if (butceMatch) parcalar.push(`${butceMatch[1]}€ bütçe seçti`);

  // Ciro
  if (/100\.000.*fazla/i.test(safe)) parcalar.push("100K€+ ciro");
  else if (/50\.000.*100\.000/i.test(safe)) parcalar.push("50-100K€ ciro");
  else if (/30\.000.*50\.000/i.test(safe)) parcalar.push("30-50K€ ciro");
  else if (/10\.000.*30\.000/i.test(safe)) parcalar.push("10-30K€ ciro");
  else if (/3\.000.*10\.000/i.test(safe)) parcalar.push("3-10K€ ciro");
  else if (/3\.000.*az/i.test(safe)) parcalar.push("3K€ altı ciro");

  // Motivasyon sinyali
  if (/acil|hemen|bu hafta|artık/i.test(lower)) parcalar.push("acil istiyor");
  else if (/kararsız|sonra|düşüneyim/i.test(lower)) parcalar.push("kararsız");
  else if (intent >= 65) parcalar.push("ciddi niyet");
  else if (intent < 40) parcalar.push("motivasyon zayıf");

  const summary = parcalar.length > 0
    ? parcalar.join(", ")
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

export async function analyzeLeadFromFields(fields: FlatFields): Promise<AiLeadAnalysis> {
  const narrative = fieldsToNarrative(fields);
  const apiKey = process.env.OPENAI_API_KEY;

  if (!apiKey) {
    return heuristicAnalysis(narrative, fields);
  }

  try {
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL ?? "gpt-4o-mini",
        temperature: 0.4,
        messages: [
          {
            role: "system",
            content: `Sen yüksek fiyatlı (3000€+) koçluk/danışmanlık satışlarında uzman bir closer'sın.
JSON döndür. Alanlar: summary (kısa Türkçe), budgetAnalysis (Türkçe), intentScore (0-100), qualificationScore (0-100), budgetTier (0-4), recommendedAngle (Türkçe satış açısı), nextStepHint (Türkçe sonraki adım).`,
          },
          {
            role: "user",
            content: `Wufoo başvuru alanları:\n${narrative}`,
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
