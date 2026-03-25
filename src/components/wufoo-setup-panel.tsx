"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Check, Copy, RefreshCw, Send, Save, Plug, ChevronDown, ChevronUp } from "lucide-react";

function randomHexSecret(byteLen = 18): string {
  const a = new Uint8Array(byteLen);
  crypto.getRandomValues(a);
  return Array.from(a, (b) => b.toString(16).padStart(2, "0")).join("");
}

async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    window.prompt("Kopyala (Ctrl+C):", text);
    return false;
  }
}

const STORAGE_KEY = "wufoo-public-base";

function isLikelyLocalDevUrl(url: string): boolean {
  try {
    const u = new URL(url);
    const h = u.hostname.toLowerCase();
    return (
      h === "localhost" ||
      h === "127.0.0.1" ||
      h.endsWith(".local") ||
      h.startsWith("192.168.") ||
      h.startsWith("10.") ||
      /^172\.(1[6-9]|2\d|3[0-1])\./.test(h)
    );
  } catch {
    return true;
  }
}

export function WufooSetupPanel({ baseUrl }: { baseUrl: string }) {
  const [publicBaseOverride, setPublicBaseOverride] = useState("");
  const [storageReady, setStorageReady] = useState(false);

  // Wufoo bağlantı formu
  const [connOpen, setConnOpen] = useState(true);
  const [apiKey, setApiKey] = useState("");
  const [subdomain, setSubdomain] = useState("");
  const [formHash, setFormHash] = useState("");
  const [requiredFields, setRequiredFields] = useState("");
  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "ok" | "err">("idle");
  const [saveMsg, setSaveMsg] = useState("");
  const [connected, setConnected] = useState(false);

  // Kayıtlı ayarları yükle
  useEffect(() => {
    fetch("/api/settings")
      .then((r) => r.json())
      .then((data: { ok: boolean; settings: Record<string, string> }) => {
        if (!data.ok) return;
        const s = data.settings;
        if (s.WUFOO_API_KEY) setApiKey(s.WUFOO_API_KEY);
        if (s.WUFOO_SUBDOMAIN) setSubdomain(s.WUFOO_SUBDOMAIN);
        if (s.WUFOO_FORM_HASH) setFormHash(s.WUFOO_FORM_HASH);
        if (s.WUFOO_REQUIRED_FIELDS) setRequiredFields(s.WUFOO_REQUIRED_FIELDS);
        if (s.WUFOO_SUBDOMAIN && s.WUFOO_FORM_HASH) {
          setConnected(true);
          setConnOpen(false);
        }
      })
      .catch(() => {});
  }, []);

  const saveConnection = useCallback(async () => {
    if (!apiKey.trim() || !subdomain.trim() || !formHash.trim()) {
      setSaveMsg("API Key, Subdomain ve Form Hash zorunlu.");
      setSaveStatus("err");
      return;
    }
    setSaveStatus("saving");
    setSaveMsg("");
    try {
      const res = await fetch("/api/settings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          WUFOO_API_KEY: apiKey.trim(),
          WUFOO_SUBDOMAIN: subdomain.trim().replace(/\.wufoo\.com.*$/, ""),
          WUFOO_FORM_HASH: formHash.trim(),
          WUFOO_REQUIRED_FIELDS: requiredFields.trim(),
        }),
      });
      const json = await res.json() as { ok: boolean };
      if (json.ok) {
        setSaveStatus("ok");
        setSaveMsg("Kaydedildi! Şimdi webhook URL'ini Wufoo'ya ekle.");
        setConnected(true);
        setConnOpen(false);
      } else {
        setSaveStatus("err");
        setSaveMsg("Kayıt başarısız.");
      }
    } catch {
      setSaveStatus("err");
      setSaveMsg("Bağlantı hatası.");
    }
  }, [apiKey, subdomain, formHash, requiredFields]);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved?.trim()) setPublicBaseOverride(saved.trim());
    } catch {
      /* ignore */
    }
    setStorageReady(true);
  }, []);

  useEffect(() => {
    if (!storageReady) return;
    try {
      const t = publicBaseOverride.trim();
      if (t) localStorage.setItem(STORAGE_KEY, t);
      else localStorage.removeItem(STORAGE_KEY);
    } catch {
      /* ignore */
    }
  }, [publicBaseOverride, storageReady]);

  const root = (publicBaseOverride.trim() || baseUrl).replace(/\/$/, "");
  const showLocalWarning = !publicBaseOverride.trim() && isLikelyLocalDevUrl(baseUrl);
  const webhookPath = "/api/webhooks/wufoo";
  const webhookUrl = `${root}${webhookPath}`;

  const [secret, setSecret] = useState(() => randomHexSecret());

  const urlWithSecret = useMemo(
    () => `${webhookUrl}?secret=${encodeURIComponent(secret)}`,
    [webhookUrl, secret]
  );

  const envLine = useMemo(
    () => `WUFOO_WEBHOOK_SECRET="${secret}"`,
    [secret]
  );

  const [copied, setCopied] = useState<string | null>(null);
  const flash = (key: string) => {
    setCopied(key);
    setTimeout(() => setCopied(null), 2000);
  };

  const [testStatus, setTestStatus] = useState<"idle" | "loading" | "ok" | "err">("idle");
  const [testDetail, setTestDetail] = useState("");

  const runTest = useCallback(async () => {
    setTestStatus("loading");
    setTestDetail("");
    const fd = new FormData();
    fd.append("Field1", `Wufoo test ${new Date().toLocaleString("tr-TR")}`);
    fd.append("Field2", "test-wufoo@example.com");
    fd.append("Field3", "+905551234567");
    fd.append("EntryId", `crm-test-${Date.now()}`);
    try {
      const res = await fetch(urlWithSecret, { method: "POST", body: fd });
      const text = await res.text();
      let j: { ok?: boolean; error?: string; leadId?: string } = {};
      try {
        j = text ? (JSON.parse(text) as typeof j) : {};
      } catch {
        setTestStatus("err");
        setTestDetail(text.slice(0, 200));
        return;
      }
      if (!res.ok) {
        setTestStatus("err");
        setTestDetail(j.error ?? `HTTP ${res.status}`);
        return;
      }
      if (j.ok) {
        setTestStatus("ok");
        setTestDetail(j.leadId ? `Lead ID: ${j.leadId}` : "Kayıt alındı.");
      } else {
        setTestStatus("err");
        setTestDetail("Beklenmeyen yanıt");
      }
    } catch (e) {
      setTestStatus("err");
      setTestDetail(e instanceof Error ? e.message : "Ağ hatası");
    }
  }, [urlWithSecret]);

  return (
    <div className="space-y-10">

      {/* ——— YENİ: Wufoo Bağlantı Paneli ——— */}
      <section className="rounded-2xl border-2 border-zinc-200 bg-white dark:border-zinc-700 dark:bg-zinc-900/60 overflow-hidden">
        <button
          type="button"
          onClick={() => setConnOpen((v) => !v)}
          className="w-full flex items-center justify-between px-6 py-4 text-left hover:bg-zinc-50 dark:hover:bg-zinc-800/50 transition-colors"
        >
          <div className="flex items-center gap-3">
            <Plug className="h-5 w-5 text-zinc-500" />
            <div>
              <p className="font-semibold text-zinc-900 dark:text-zinc-100">
                Wufoo Bağlantısı
              </p>
              <p className="text-sm text-zinc-500">
                {connected
                  ? `✅ Bağlı — ${subdomain}.wufoo.com · Form: ${formHash}`
                  : "Henüz bağlanmadı — API bilgilerini gir"}
              </p>
            </div>
          </div>
          {connOpen ? (
            <ChevronUp className="h-4 w-4 text-zinc-400" />
          ) : (
            <ChevronDown className="h-4 w-4 text-zinc-400" />
          )}
        </button>

        {connOpen && (
          <div className="border-t border-zinc-200 dark:border-zinc-700 px-6 py-6 space-y-5">
            <p className="text-sm text-zinc-500">
              Wufoo hesabındaki bilgileri gir, kaydet — webhook URL'i otomatik hazırlanır.
            </p>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-zinc-500 mb-1.5">
                  Wufoo API Key
                </label>
                <input
                  type="text"
                  placeholder="ABCD-1234-EFGH-5678"
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  className="w-full rounded-xl border border-zinc-200 bg-white px-4 py-2.5 text-sm outline-none focus:ring-2 ring-zinc-900/10 dark:border-zinc-700 dark:bg-zinc-950"
                />
                <p className="mt-1 text-xs text-zinc-400">
                  Wufoo → sağ üst menü → API
                </p>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-500 mb-1.5">
                  Subdomain
                </label>
                <input
                  type="text"
                  placeholder="mayilcoaching"
                  value={subdomain}
                  onChange={(e) => setSubdomain(e.target.value)}
                  className="w-full rounded-xl border border-zinc-200 bg-white px-4 py-2.5 text-sm outline-none focus:ring-2 ring-zinc-900/10 dark:border-zinc-700 dark:bg-zinc-950"
                />
                <p className="mt-1 text-xs text-zinc-400">
                  URL'deki isim: <span className="font-mono">SENIN_ADIN.wufoo.com</span>
                </p>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-500 mb-1.5">
                  Form Hash
                </label>
                <input
                  type="text"
                  placeholder="m1abcdef23ghij4"
                  value={formHash}
                  onChange={(e) => setFormHash(e.target.value)}
                  className="w-full rounded-xl border border-zinc-200 bg-white px-4 py-2.5 text-sm outline-none focus:ring-2 ring-zinc-900/10 dark:border-zinc-700 dark:bg-zinc-950"
                />
                <p className="mt-1 text-xs text-zinc-400">
                  Form URL'deki kod: wufoo.com/forms/<span className="font-mono font-semibold">BURASI</span>/
                </p>
              </div>

              <div>
                <label className="block text-xs font-medium text-zinc-500 mb-1.5">
                  Zorunlu Alanlar <span className="font-normal text-zinc-400">(yeşil için)</span>
                </label>
                <input
                  type="text"
                  placeholder="Field1,Field2,Field5"
                  value={requiredFields}
                  onChange={(e) => setRequiredFields(e.target.value)}
                  className="w-full rounded-xl border border-zinc-200 bg-white px-4 py-2.5 text-sm outline-none focus:ring-2 ring-zinc-900/10 dark:border-zinc-700 dark:bg-zinc-950"
                />
                <p className="mt-1 text-xs text-zinc-400">
                  Boş bırakırsan ilk 3 alan kontrol edilir
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 pt-1">
              <button
                type="button"
                disabled={saveStatus === "saving"}
                onClick={() => void saveConnection()}
                className="inline-flex items-center gap-2 rounded-full bg-zinc-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-zinc-800 disabled:opacity-50 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-200"
              >
                {saveStatus === "saving" ? (
                  <RefreshCw className="h-4 w-4 animate-spin" />
                ) : saveStatus === "ok" ? (
                  <Check className="h-4 w-4" />
                ) : (
                  <Save className="h-4 w-4" />
                )}
                {saveStatus === "saving" ? "Kaydediliyor…" : "Kaydet"}
              </button>
              {saveMsg && (
                <p className={`text-sm ${saveStatus === "ok" ? "text-green-600 dark:text-green-400" : "text-red-600 dark:text-red-400"}`}>
                  {saveMsg}
                </p>
              )}
            </div>
          </div>
        )}
      </section>
      {/* ——— / Wufoo Bağlantı Paneli ——— */}
    </div>
  );
}
