"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  ArrowPathIcon,
  ArrowTopRightOnSquareIcon,
  CheckCircleIcon,
  ChevronDownIcon,
  ClipboardDocumentCheckIcon,
  ClipboardDocumentIcon,
  ExclamationTriangleIcon,
  InformationCircleIcon,
  PaperAirplaneIcon,
  PencilSquareIcon,
  PrinterIcon,
} from "@heroicons/react/24/outline";
import type {
  EstimatorCatalog,
  EstimateResponse,
  OfferSource,
  PackageChoice,
  PriceStats,
  ProjectTypeId,
  StoreBuild,
} from "@/types/estimator";

interface EstimateResultPanelProps {
  catalog: EstimatorCatalog;
  result: EstimateResponse;
  isStale: boolean;
  isRefreshing: boolean;
  quoteOpenSignal?: number;
  printSignal?: number;
  selectedScope: {
    market: string;
    type: ProjectTypeId | "";
    storeBuild: StoreBuild;
    items: string[];
    exceptions: string[];
    packageChoice: PackageChoice;
    draftToken: string | null;
  };
  onRefresh: () => void;
  onEdit: () => void;
  onReset: () => void;
}

export function formatLocalCurrency(amount: number, currency: string): string {
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
      currencyDisplay: "code",
      maximumFractionDigits: 0,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toLocaleString("en-US")}`;
  }
}

function StatsBar({
  stats,
  currency,
  isAr,
}: {
  stats: PriceStats;
  currency: string;
  isAr: boolean;
}) {
  const span = Math.max(1, stats.maximum - stats.minimum);
  const q25Pct = Math.min(96, Math.max(2, Math.round(((stats.q25 - stats.minimum) / span) * 100)));
  const q75Pct = Math.min(98, Math.max(q25Pct + 2, Math.round(((stats.q75 - stats.minimum) / span) * 100)));
  const medPct = Math.min(97, Math.max(3, Math.round(((stats.median - stats.minimum) / span) * 100)));

  return (
    <div className="mt-5 mb-4">
      <div className="relative h-3 w-full rounded-full bg-gray-200 dark:bg-gray-800">
        <div
          style={{ left: `${q25Pct}%`, width: `${Math.max(4, q75Pct - q25Pct)}%` }}
          className="absolute inset-y-0 rounded-full bg-primary/55"
        />
        <div
          style={{ left: `${medPct}%` }}
          className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 h-4.5 w-4.5 rounded-full bg-primary border-2 border-white dark:border-gray-900 shadow-sm"
          aria-hidden="true"
        />
      </div>
      <div
        className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono text-gray-500 dark:text-gray-400"
        dir="ltr"
      >
        <span>Q25: {formatLocalCurrency(stats.q25, currency)}</span>
        <span className="text-primary font-semibold">
          {isAr ? "الوسيط" : "Median"}: {formatLocalCurrency(stats.median, currency)}
        </span>
        <span>Q75: {formatLocalCurrency(stats.q75, currency)}</span>
      </div>
      <p className="sr-only">
        {`Mean ${stats.mean} ${currency}, median ${stats.median} ${currency}, middle 50 percent between ${stats.q25} and ${stats.q75} ${currency} across ${stats.n} offers.`}
      </p>
    </div>
  );
}

function SourcesDrawer({
  sources,
  methodology,
  version,
  snapshot,
  isOpen,
  onToggle,
}: {
  sources: OfferSource[];
  methodology: { population: string; documentedMeaning: string; snapshot: string };
  version: string;
  snapshot: string;
  isOpen: boolean;
  onToggle: () => void;
}) {
  const t = useTranslations("estimator");
  const locale = useLocale();
  const isAr = locale === "ar";

  const formatBuildTag = (build: string) => {
    if (build === "platform") return isAr ? "منصة جاهزة" : "Platform";
    if (build === "custom") return isAr ? "تطوير مخصص" : "Custom";
    if (build === "unspecified") return isAr ? "غير محدد" : "Unspecified";
    return build;
  };

  return (
    <div className="mt-6 border-t border-gray-100 dark:border-gray-800 pt-4">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={isOpen}
        className="no-print flex w-full items-center justify-between text-sm font-semibold text-gray-900 dark:text-white hover:text-primary transition-colors cursor-pointer"
      >
        <span>{t("sourcesToggle")} ({sources.length})</span>
        <ChevronDownIcon
          className={`h-4 w-4 transition-transform ${isOpen ? "rotate-180 text-primary" : ""}`}
        />
      </button>

      <div className={`${isOpen ? "block" : "hidden print:block"} mt-4 space-y-4`}>
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-900/50 p-3.5 text-xs space-y-1.5 text-slate-600 dark:text-slate-300">
          <div className="font-semibold text-gray-800 dark:text-gray-200">
            {t("sourcesMethodologyTitle")}
          </div>
          <p className="leading-relaxed text-left" dir="ltr">
            {methodology.population}
          </p>
          <p className="leading-relaxed text-left" dir="ltr">
            {methodology.documentedMeaning}
          </p>
          <p className="text-[11px] text-gray-500 dark:text-gray-400">
            {t("aiNeutralNote")}
          </p>
          <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-gray-500 dark:text-gray-400 pt-1">
            <span>{t("snapshotLabel")}:</span>
            <span className="font-mono" dir="ltr">
              {version} · {snapshot}
            </span>
          </div>
        </div>

        <div className="space-y-2">
          <div className="text-xs font-semibold text-gray-700 dark:text-gray-300">
            {t("sourcesListTitle")}
          </div>
          <ul className="space-y-2">
            {sources.map((src) => (
              <li
                key={src.id}
                className="rounded-xl border border-gray-200 dark:border-gray-800 p-3 text-xs space-y-1"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-bold text-primary">{src.id}</span>
                    {src.storeBuild && (
                      <span className="rounded-full bg-gray-100 dark:bg-gray-800 px-2 py-0.5 text-[10px] font-medium text-gray-600 dark:text-gray-300">
                        {formatBuildTag(src.storeBuild)}
                      </span>
                    )}
                  </div>
                  <a
                    href={src.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    dir="ltr"
                    className="inline-flex items-center gap-1 font-mono text-[11px] text-primary hover:underline break-all"
                  >
                    <span>{src.url.replace(/^https?:\/\//, "").split("/")[0]}</span>
                    <ArrowTopRightOnSquareIcon className="h-3 w-3 shrink-0" />
                  </a>
                </div>
                {src.noteAr && (
                  <p className="text-slate-600 dark:text-slate-400 leading-relaxed" dir="rtl">
                    {src.noteAr}
                  </p>
                )}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}

export default function EstimateResultPanel({
  catalog,
  result,
  isStale,
  isRefreshing,
  quoteOpenSignal = 0,
  printSignal = 0,
  selectedScope,
  onRefresh,
  onEdit,
  onReset,
}: EstimateResultPanelProps) {
  const t = useTranslations("estimator");
  const locale = useLocale();
  const isAr = locale === "ar";

  const [showSources, setShowSources] = useState(false);
  const [showQuoteForm, setShowQuoteForm] = useState(false);
  const [copied, setCopied] = useState(false);
  const quoteFormRef = useRef<HTMLDivElement | null>(null);

  // Quote submission state
  const [quoteName, setQuoteName] = useState("");
  const [quoteEmail, setQuoteEmail] = useState("");
  const [quoteNotes, setQuoteNotes] = useState("");
  const [quoteStatus, setQuoteStatus] = useState<"idle" | "submitting" | "success" | "error">("idle");
  const [quoteFeedback, setQuoteFeedback] = useState("");

  useEffect(() => {
    if (quoteOpenSignal > 0 && !isStale) {
      setShowQuoteForm(true);
      setTimeout(() => {
        quoteFormRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      }, 80);
    }
  }, [quoteOpenSignal, isStale]);

  useEffect(() => {
    if (printSignal > 0 && !isStale) {
      setTimeout(() => {
        window.print();
      }, 80);
    }
  }, [printSignal, isStale]);

  const todayFormatted = useMemo(() => {
    try {
      return new Intl.DateTimeFormat(isAr ? "ar-EG" : "en-US", {
        year: "numeric",
        month: "long",
        day: "numeric",
      }).format(new Date());
    } catch {
      return new Date().toISOString().slice(0, 10);
    }
  }, [isAr]);

  const featureName = (id: string) =>
    catalog.features.find((f) => f.id === id)?.name ?? id;

  const storeBuildLabel = (id: StoreBuild) =>
    catalog.storeBuilds.find((b) => b.id === id)?.label ?? id;

  const buildCopyableBrief = (): string => {
    const lines = [
      `The Forge — Local Website Pricing Reference (${result.version} / ${result.snapshot})`,
      `Market: ${result.marketName} (${result.market})${result.currency ? ` [${result.currency}]` : ""}`,
      `Project Type: ${result.type ?? "Unspecified"}`,
      ...(result.type === "store" ? [`Store Build: ${result.storeBuild}`] : []),
      `Included: ${result.included.length ? result.included.join(", ") : "None"}`,
      `Selected Features: ${result.items.length ? result.items.join(", ") : "None"}`,
    ];

    if (result.status === "estimated") {
      const s = result.selected;
      lines.push(
        `Basis: ${result.basis} (${s.n} published offers)`,
        `Published Setup Mean: ${formatLocalCurrency(s.mean, result.currency)}`,
        `Median: ${formatLocalCurrency(s.median, result.currency)}`,
        `Middle 50%: ${formatLocalCurrency(s.q25, result.currency)} – ${formatLocalCurrency(s.q75, result.currency)}`
      );
    } else if (result.status === "benchmark_only") {
      const b = result.base;
      lines.push(
        `Outcome: Custom quote required (only ${result.matchedN} offers documented all selections together).`,
        `For comparison only — general category average (${b.n} offers): ${formatLocalCurrency(b.mean, result.currency)} (Median: ${formatLocalCurrency(b.median, result.currency)}). NOT a total quote.`
      );
    } else {
      lines.push(
        `Outcome: Manual Review Required`,
        `Reasons: ${result.reasonCodes.join(", ")}`
      );
    }
    return lines.join("\n");
  };

  const handleCopyBrief = async () => {
    try {
      await navigator.clipboard.writeText(buildCopyableBrief());
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // ignore clipboard errors
    }
  };

  const handlePrint = () => {
    if (isStale) return;
    window.print();
  };

  const handleSendQuote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (quoteStatus === "submitting" || isStale) return;

    setQuoteStatus("submitting");
    setQuoteFeedback("");

    try {
      const userMessage = quoteNotes.trim()
        ? quoteNotes.trim()
        : isAr
          ? "طلب تسعير شخصي بناءً على نطاق المشروع المختار في الحاسبة."
          : "Requesting a personal quote based on the scope selected in the website cost calculator.";

      const res = await fetch("/api/contact", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          "Accept-Language": locale,
        },
        body: JSON.stringify({
          name: quoteName.trim(),
          email: quoteEmail.trim(),
          message: userMessage,
          locale,
          lang: locale,
          estimate_scope: {
            version: catalog.version,
            market: selectedScope.market,
            type: selectedScope.type || null,
            storeBuild: selectedScope.type === "store" ? selectedScope.storeBuild : "any",
            packageChoice: selectedScope.packageChoice,
            items: selectedScope.items,
            exceptions: selectedScope.exceptions,
            draftToken: selectedScope.draftToken || undefined,
          },
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        const firstErr = data?.errors
          ? Object.values(data.errors).flat()[0]
          : null;
        setQuoteFeedback(
          (typeof firstErr === "string" ? firstErr : null) ||
            data?.message ||
            (isAr ? "تعذر إرسال الطلب. حاول مرة أخرى." : "Failed to send request. Please try again.")
        );
        setQuoteStatus("error");
        return;
      }

      setQuoteStatus("success");
      setQuoteFeedback(t("quoteSuccess"));
      setQuoteName("");
      setQuoteEmail("");
      setQuoteNotes("");
    } catch {
      setQuoteStatus("error");
      setQuoteFeedback(
        isAr
          ? "تعذر الاتصال بالسيرفر. يمكنك نسخ ملخص المشروع وإرساله مباشرة عبر البريد."
          : "Could not reach the server. You can copy the scope brief and email it directly."
      );
    }
  };

  return (
    <div className="estimator-print-sheet space-y-6" aria-live="polite">
      {/* Print-only branded header */}
      <div className="hidden print:block border-b-2 border-gray-900 pb-4 mb-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-orange-600">
              THE FORGE — Youssef Elmohamadi
            </p>
            <h1 className="text-2xl font-bold text-gray-900 mt-1">
              {isAr ? "مرجع أسعار تأسيس المواقع المعلنة" : "Published Local Website Setup Reference"}
            </h1>
          </div>
          <div className="text-end text-xs text-gray-600">
            <div>{todayFormatted}</div>
            <div dir="ltr">elmohamadi.site · {result.version}</div>
            <div dir="ltr">youssef.elmohamadi.dev@gmail.com</div>
          </div>
        </div>
      </div>

      {/* Stale warning banner */}
      {isStale && (
        <div
          role="alert"
          className="no-print flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4 text-sm text-amber-800 dark:text-amber-200"
        >
          <div className="flex items-start gap-2.5">
            <ExclamationTriangleIcon className="h-5 w-5 shrink-0 text-amber-500 mt-0.5" />
            <span>{t("staleBanner")}</span>
          </div>
          <button
            type="button"
            onClick={onRefresh}
            disabled={isRefreshing}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2 text-xs font-bold text-white hover:bg-primary/90 disabled:opacity-60 shrink-0 cursor-pointer"
          >
            <ArrowPathIcon className={`h-4 w-4 ${isRefreshing ? "animate-spin" : ""}`} />
            <span>{isRefreshing ? t("calculatingBtn") : t("refreshEstimateBtn")}</span>
          </button>
        </div>
      )}

      {/* Outcome 1: Category or Documented Subset */}
      {result.status === "estimated" && (
        <div
          className={`print-break-avoid rounded-2xl sm:rounded-3xl border border-gray-200 dark:border-gray-800 bg-white/95 dark:bg-[#0c1424]/95 p-5 sm:p-8 shadow-sm transition-opacity ${
            isStale ? "opacity-65" : ""
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-primary">
              {result.basis === "documented_subset" ? t("subsetHeading") : t("categoryHeading")}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-gray-100 dark:bg-gray-800 px-3 py-1 text-xs font-medium text-gray-700 dark:text-gray-300">
              <span>{result.marketName}</span>
              <span className="text-gray-400">·</span>
              <span dir="ltr" className="font-mono">{result.currency}</span>
            </span>
          </div>

          {/* Hero Mean Figure in Native Currency */}
          <div
            dir="ltr"
            className={`font-mono font-extrabold text-3xl sm:text-5xl tracking-tight text-gray-900 dark:text-white my-2 ${
              isAr ? "text-right" : "text-left"
            }`}
          >
            {formatLocalCurrency(result.selected.mean, result.currency)}
          </div>

          {/* Sample count + Median & Middle 50% */}
          <div className="space-y-1.5 text-sm sm:text-base text-slate-700 dark:text-slate-200 mt-3">
            <p className="font-medium">
              {t("offersAndMedian", {
                n: result.selected.n,
                market: result.marketName,
                median: formatLocalCurrency(result.selected.median, result.currency),
              })}
            </p>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400">
              {t("middleHalfLine", {
                q25: formatLocalCurrency(result.selected.q25, result.currency),
                q75: formatLocalCurrency(result.selected.q75, result.currency),
              })}
            </p>
          </div>

          <StatsBar stats={result.selected} currency={result.currency} isAr={isAr} />

          {/* Filter sample-change disclosure */}
          {result.basis === "documented_subset" && (
            <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-primary/25 bg-primary/5 p-3.5 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
              <InformationCircleIcon className="h-4 w-4 shrink-0 text-primary mt-0.5" />
              <span>{t("subsetSampleNote")}</span>
            </div>
          )}

          {/* Mandatory Honest Disclaimer */}
          <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed border-t border-gray-100 dark:border-gray-800 pt-4 mt-4">
            {t("resultDisclaimer")}
          </p>

          <SourcesDrawer
            sources={result.sources}
            methodology={result.methodology}
            version={result.version}
            snapshot={result.snapshot}
            isOpen={showSources}
            onToggle={() => setShowSources((v) => !v)}
          />
        </div>
      )}

      {/* Outcome 2: Benchmark Only (Full scope needs custom quote; category average strictly for comparison) */}
      {result.status === "benchmark_only" && (
        <div
          className={`print-break-avoid rounded-2xl sm:rounded-3xl border border-amber-500/40 bg-white/95 dark:bg-[#0c1424]/95 p-5 sm:p-8 shadow-sm space-y-5 transition-opacity ${
            isStale ? "opacity-65" : ""
          }`}
        >
          <div className="flex items-start gap-3">
            <div className="rounded-xl bg-amber-500/15 p-2.5 text-amber-500 shrink-0">
              <InformationCircleIcon className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-heading font-bold text-gray-900 dark:text-white">
                {t("benchmarkTitle")}
              </h2>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {t("benchmarkSubtitle")}
              </p>
              <p className="mt-1.5 text-xs font-medium text-amber-700 dark:text-amber-300">
                {t("benchmarkMatchedNote", { matchedN: result.matchedN })}
              </p>
            </div>
          </div>

          {/* Client selections needing confirmation as a group */}
          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-900/50 p-4 space-y-2 text-xs sm:text-sm">
            <div className="font-semibold text-gray-800 dark:text-gray-200">
              {t("benchmarkScopeGroupLabel")}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {result.type === "store" && result.storeBuild !== "any" && (
                <span className="rounded-full bg-amber-500/15 px-3 py-1 text-xs font-semibold text-amber-700 dark:text-amber-300">
                  {storeBuildLabel(result.storeBuild)}
                </span>
              )}
              {result.items.map((id) => (
                <span
                  key={id}
                  className="rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary"
                >
                  {featureName(id)}
                </span>
              ))}
            </div>
          </div>

          {/* Secondary Section: Strictly For Comparison Only */}
          <div className="rounded-2xl border border-dashed border-gray-300 dark:border-gray-700 bg-gray-50/80 dark:bg-gray-900/60 p-4 sm:p-5 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-gray-600 dark:text-gray-300">
                {t("benchmarkComparisonTitle")}
              </span>
              <span className="font-mono text-xs text-gray-500 dark:text-gray-400" dir="ltr">
                {result.marketName} · {result.currency}
              </span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              {t("benchmarkComparisonSub")}
            </p>
            <div
              dir="ltr"
              className={`font-mono font-bold text-2xl sm:text-3xl text-gray-900 dark:text-white pt-1 ${
                isAr ? "text-right" : "text-left"
              }`}
            >
              {formatLocalCurrency(result.base.mean, result.currency)}
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              {t("offersAndMedian", {
                n: result.base.n,
                market: result.marketName,
                median: formatLocalCurrency(result.base.median, result.currency),
              })}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {t("middleHalfLine", {
                q25: formatLocalCurrency(result.base.q25, result.currency),
                q75: formatLocalCurrency(result.base.q75, result.currency),
              })}
            </p>
          </div>

          <SourcesDrawer
            sources={result.sources}
            methodology={result.methodology}
            version={result.version}
            snapshot={result.snapshot}
            isOpen={showSources}
            onToggle={() => setShowSources((v) => !v)}
          />
        </div>
      )}

      {/* Outcome 3: Manual Review (ZERO monetary figures) */}
      {result.status === "manual_review" && (
        <div className="print-break-avoid rounded-2xl sm:rounded-3xl border border-amber-500/40 bg-white/95 dark:bg-[#0c1424]/95 p-5 sm:p-8 shadow-sm space-y-5">
          <div className="flex items-start gap-3">
            <div className="rounded-xl bg-amber-500/15 p-2.5 text-amber-500 shrink-0">
              <ExclamationTriangleIcon className="h-6 w-6" />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-heading font-bold text-gray-900 dark:text-white">
                {t("reviewTitle")}
              </h2>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                {t("reviewSubtitle")}
              </p>
            </div>
          </div>

          <ul className="space-y-2.5">
            {result.reasons.map((r) => (
              <li
                key={r.code}
                className="flex items-start gap-2.5 rounded-xl border border-amber-500/20 bg-amber-500/5 px-4 py-3 text-sm text-gray-800 dark:text-gray-200"
              >
                <span className="mt-1.5 h-2 w-2 rounded-full bg-amber-500 shrink-0" />
                <span>{r.message}</span>
              </li>
            ))}
          </ul>

          <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-900/60 p-4 text-xs sm:text-sm space-y-1.5">
            <div>
              <span className="text-gray-500 dark:text-gray-400">
                {isAr ? "السوق المختار: " : "Selected market: "}
              </span>
              <strong className="text-gray-900 dark:text-white">
                {result.marketName} ({result.market})
              </strong>
            </div>
            {result.type && (
              <div>
                <span className="text-gray-500 dark:text-gray-400">
                  {isAr ? "نوع المشروع: " : "Project type: "}
                </span>
                <strong className="text-gray-900 dark:text-white">{result.type}</strong>
              </div>
            )}
            {result.items.length > 0 && (
              <div>
                <span className="text-gray-500 dark:text-gray-400">
                  {isAr ? "الخصائص المختارة: " : "Selected features: "}
                </span>
                <strong className="text-gray-900 dark:text-white">
                  {result.items.map(featureName).join("، ")}
                </strong>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Exclusions Card */}
      <div className="print-break-avoid rounded-2xl border border-gray-200 dark:border-gray-800 bg-white/80 dark:bg-[#0c1424]/80 p-5 space-y-2.5">
        <h3 className="text-sm font-heading font-bold text-gray-900 dark:text-white">
          {t("exclusionsTitle")}
        </h3>
        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-600 dark:text-slate-300">
          {result.exclusions.map((ex, i) => (
            <li key={i} className="flex items-start gap-2">
              <span className="mt-1.5 h-1.5 w-1.5 rounded-full bg-gray-400 shrink-0" />
              <span>{ex}</span>
            </li>
          ))}
        </ul>
      </div>

      {/* Action Buttons Row */}
      <div className="no-print flex flex-wrap items-center gap-3">
        <button
          type="button"
          onClick={() => setShowQuoteForm((v) => !v)}
          disabled={isStale}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-bold text-white shadow-lg shadow-primary/20 hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-all cursor-pointer"
        >
          <PaperAirplaneIcon className="h-4 w-4" />
          <span>{t("ctaQuote")}</span>
        </button>

        <button
          type="button"
          onClick={handlePrint}
          disabled={isStale}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 px-4 py-3 text-sm font-semibold text-gray-800 dark:text-gray-200 hover:border-primary hover:text-primary disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
        >
          <PrinterIcon className="h-4 w-4" />
          <span>{t("ctaPrint")}</span>
        </button>

        <button
          type="button"
          onClick={handleCopyBrief}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 px-4 py-3 text-sm font-semibold text-gray-800 dark:text-gray-200 hover:border-primary hover:text-primary transition-colors cursor-pointer"
        >
          {copied ? (
            <>
              <ClipboardDocumentCheckIcon className="h-4 w-4 text-emerald-500" />
              <span className="text-emerald-600 dark:text-emerald-400">{t("copiedBrief")}</span>
            </>
          ) : (
            <>
              <ClipboardDocumentIcon className="h-4 w-4" />
              <span>{t("ctaCopyBrief")}</span>
            </>
          )}
        </button>

        <button
          type="button"
          onClick={onEdit}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl px-3.5 py-3 text-sm font-medium text-gray-600 dark:text-gray-400 hover:text-primary transition-colors cursor-pointer"
        >
          <PencilSquareIcon className="h-4 w-4" />
          <span>{t("editBtn")}</span>
        </button>

        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-3 text-sm font-medium text-gray-500 hover:text-red-500 transition-colors cursor-pointer"
        >
          <span>{t("resetBtn")}</span>
        </button>
      </div>

      {/* Inline Review-Before-Send Quote Request Form */}
      {showQuoteForm && !isStale && (
        <div
          ref={quoteFormRef}
          className="no-print rounded-2xl border border-primary/30 bg-white/95 dark:bg-[#0c1424]/95 p-5 sm:p-7 shadow-md space-y-4"
        >
          <div>
            <h3 className="text-lg font-heading font-bold text-gray-900 dark:text-white">
              {t("quoteModalTitle")}
            </h3>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1">
              {t("quoteModalSub")}
            </p>
          </div>

          {quoteStatus === "success" ? (
            <div className="flex items-center gap-2.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-700 dark:text-emerald-300">
              <CheckCircleIcon className="h-5 w-5 shrink-0" />
              <span>{quoteFeedback}</span>
            </div>
          ) : (
            <form onSubmit={handleSendQuote} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="quote-name" className="block text-xs font-semibold mb-1.5 text-gray-700 dark:text-gray-300">
                    {t("quoteName")}
                  </label>
                  <input
                    id="quote-name"
                    type="text"
                    required
                    value={quoteName}
                    onChange={(e) => setQuoteName(e.target.value)}
                    className="w-full rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 px-3.5 py-2.5 text-sm focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="quote-email" className="block text-xs font-semibold mb-1.5 text-gray-700 dark:text-gray-300">
                    {t("quoteEmail")}
                  </label>
                  <input
                    id="quote-email"
                    type="email"
                    required
                    value={quoteEmail}
                    onChange={(e) => setQuoteEmail(e.target.value)}
                    className="w-full rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 px-3.5 py-2.5 text-sm focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="quote-notes" className="block text-xs font-semibold mb-1.5 text-gray-700 dark:text-gray-300">
                  {t("quoteNotes")}
                </label>
                <textarea
                  id="quote-notes"
                  rows={3}
                  maxLength={2000}
                  value={quoteNotes}
                  onChange={(e) => setQuoteNotes(e.target.value)}
                  className="w-full rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 px-3.5 py-2.5 text-sm focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none"
                />
              </div>

              {quoteStatus === "error" && quoteFeedback && (
                <p role="alert" className="text-xs text-red-500">
                  {quoteFeedback}
                </p>
              )}

              <button
                type="submit"
                disabled={quoteStatus === "submitting"}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-6 py-2.5 text-sm font-bold text-white hover:bg-primary/90 disabled:opacity-60 cursor-pointer"
              >
                <PaperAirplaneIcon className="h-4 w-4" />
                <span>{quoteStatus === "submitting" ? t("quoteSendingBtn") : t("quoteSendBtn")}</span>
              </button>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
