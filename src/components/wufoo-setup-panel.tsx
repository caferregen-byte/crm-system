"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import { Check, Copy, Send } from "lucide-react";

async function copyToClipboard(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    window.prompt("Kopyala (Ctrl+C):", text);
    return false;
  }
}

export function WufooSetupPanel({ baseUrl }: { baseUrl: string }) {
  const webhookPath = "/api/webhooks/wufoo";
  const webhookUrl = `${baseUrl.replace(/\/$/, "")}${webhookPath}`;

  const [copied, setCopied] = useState(false);
  const flash = () => {
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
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
      const res = await fetch(webhookUrl, { method: "POST", body: fd });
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
  }, [webhookUrl]);

  return (
    <div className="space-y-6">
      {/* Webhook URL */}
      <section className="rounded-2xl border border-zinc-200/80 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900/40">
        <h2 className="text-xs font-medium uppercase tracking-widest text-zinc-400">
          Webhook adresi
        </h2>
        <p className="mt-3 text-sm text-zinc-600 dark:text-zinc-400">
          Wufoo'da formun → <strong className="text-zinc-800 dark:text-zinc-200">Notifications → Webhooks</strong> → URL alanına aşağıdaki adresi yapıştır.
        </p>
        <div className="mt-4 flex flex-wrap items-start gap-2">
          <code className="block max-w-full flex-1 break-all rounded-xl bg-zinc-950 px-4 py-3 font-mono text-[11px] leading-relaxed text-zinc-200 sm:text-xs">
            {webhookUrl}
          </code>
          <button
            type="button"
            onClick={() =>
              void (async () => {
                await copyToClipboard(webhookUrl);
                flash();
              })()
            }
            className="inline-flex shrink-0 items-center gap-2 rounded-full bg-zinc-900 px-4 py-2.5 text-sm font-medium text-white hover:bg-zinc-800 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-200"
          >
            {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            {copied ? "Kopyalandı" : "Kopyala"}
          </button>
        </div>
      </section>

      {/* Test */}
      <section className="rounded-2xl border border-zinc-200/80 bg-white p-6 dark:border-zinc-800 dark:bg-zinc-900/40">
        <h2 className="text-xs font-medium uppercase tracking-widest text-zinc-400">
          Bağlantı testi
        </h2>
        <p className="mt-3 text-sm text-zinc-600 dark:text-zinc-400">
          Aşağıya bas: sahte bir form gönderimi yapılır,{" "}
          <Link href="/leads" className="font-medium text-zinc-900 underline dark:text-zinc-100">
            Leadler
          </Link>{" "}
          listesinde görünmeli.
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={testStatus === "loading"}
            onClick={() => void runTest()}
            className="inline-flex items-center gap-2 rounded-full bg-zinc-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-zinc-800 disabled:opacity-50 dark:bg-white dark:text-zinc-900 dark:hover:bg-zinc-200"
          >
            <Send className="h-4 w-4" />
            {testStatus === "loading" ? "Gönderiliyor…" : "Test gönderimi yap"}
          </button>
          <Link
            href={webhookPath}
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm text-zinc-500 underline hover:text-zinc-800 dark:hover:text-zinc-300"
          >
            Uç noktayı tarayıcıda aç
          </Link>
        </div>
        {testStatus === "ok" && (
          <p className="mt-3 text-sm font-medium text-zinc-700 dark:text-zinc-300">{testDetail}</p>
        )}
        {testStatus === "err" && (
          <p className="mt-3 text-sm text-red-600 dark:text-red-400">
            {testDetail || "İstek başarısız."}
          </p>
        )}
      </section>
    </div>
  );
}
