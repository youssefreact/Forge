"use client";

import React, { useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  CheckCircleIcon,
  ChevronDownIcon,
  ClipboardDocumentIcon,
  ClipboardDocumentCheckIcon,
  ExclamationTriangleIcon,
  InformationCircleIcon,
  PaperAirplaneIcon,
  PencilSquareIcon,
  PrinterIcon,
  ArrowPathIcon,
} from "@heroicons/react/24/outline";
import type {
  EstimatorCatalog,
  EstimateResponse,
  PackageChoice,
  ProjectTypeId,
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
    items: string[];
    exceptions: string[];
    packageChoice: PackageChoice;
    draftToken: string | null;
  };
  onRefresh: () => void;
  onEdit: () => void;
  onReset: () => void;
}

function formatMoney(amount: number, currency: string): string {
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency,
      maximumFractionDigits: 0,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toLocaleString("en-US")}`;
  }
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

  const [showBreakdown, setShowBreakdown] = useState(false);
  const [weeklyCapacity, setWeeklyCapacity] = useState(30);
  const [showQuoteForm, setShowQuoteForm] = useState(false);
  const [copied, setCopied] = useState(false);
  const quoteFormRef = React.useRef<HTMLDivElement | null>(null);

  React.useEffect(() => {
    if (quoteOpenSignal > 0 && !isStale) {
      setShowQuoteForm(true);
      setTimeout(() => {
        quoteFormRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      }, 80);
    }
  }, [quoteOpenSignal, isStale]);

  React.useEffect(() => {
    if (printSignal > 0 && !isStale) {
      setShowBreakdown(true);
      setTimeout(() => {
        window.print();
      }, 100);
    }
  }, [printSignal, isStale]);

  // Quote submission state
  const [quoteName, setQuoteName] = useState("");
  const [quoteEmail, setQuoteEmail] = useState("");
  const [quoteNotes, setQuoteNotes] = useState("");
  const [quoteStatus, setQuoteStatus] = useState<"idle" | "submitting" | "success" | "error">("idle");
  const [quoteFeedback, setQuoteFeedback] = useState("");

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

  const refMarkerPercent = useMemo(() => {
    if (result.status !== "estimated") return 50;
    const span = result.usd.high - result.usd.low;
    if (span <= 0) return 50;
    const pct = ((result.usd.reference - result.usd.low) / span) * 100;
    return Math.min(96, Math.max(4, Math.round(pct)));
  }, [result]);

  const buildCopyableBrief = (): string => {
    const lines = [
      `The Forge — Website Cost Estimate (${result.version} / ${result.snapshot})`,
      `Market: ${result.marketName} (${result.market})`,
      `Track: ${result.packageChoice === "ready_made" ? "Ready-made package" : "Custom development"}`,
      `Project Type: ${result.type ?? "Unspecified"}`,
      `Included: ${result.included.length ? result.included.join(", ") : "None"}`,
      `Add-ons: ${result.items.length ? result.items.join(", ") : "None"}`,
    ];

    if (result.status === "estimated") {
      lines.push(
        `Planning Range (USD): $${result.usd.low.toLocaleString()} – $${result.usd.high.toLocaleString()} (Reference: $${result.usd.reference.toLocaleString()})`,
        `Effort Hours (L/R/H): ${result.hours.low} / ${result.hours.reference} / ${result.hours.high} hrs`,
        `Applied Rate Band: $${result.rateUsd.low}–$${result.rateUsd.high}/hr (${result.source.kind})`
      );
    } else {
      lines.push(
        `Outcome: Manual Review`,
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
      // ignore clipboard restrictions
    }
  };

  const handlePrint = () => {
    if (isStale) return;
    setShowBreakdown(true);
    setTimeout(() => {
      window.print();
    }, 80);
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
          ? "طلب عرض سعر شخصي بناءً على نطاق المشروع المحدد في حاسبة التكلفة."
          : "Requesting a personal quote based on the scope confirmed in the website cost calculator.";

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
    <div
      className="estimator-print-sheet space-y-6"
      aria-live="polite"
    >
      {/* Print-only branded header */}
      <div className="hidden print:block border-b-2 border-gray-900 pb-4 mb-6">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-orange-600">
              THE FORGE — Youssef Elmohamadi
            </p>
            <h1 className="text-2xl font-bold text-gray-900 mt-1">
              {isAr ? "تقدير مبدئي لتطوير موقع إلكتروني" : "Website Custom Development Estimate"}
            </h1>
          </div>
          <div className="text-end text-xs text-gray-600">
            <div>{todayFormatted}</div>
            <div dir="ltr">elmohamadi.site</div>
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

      {/* Main Result Card */}
      {result.status === "estimated" ? (
        <div
          className={`print-break-avoid rounded-2xl sm:rounded-3xl border border-gray-200 dark:border-gray-800 bg-white/95 dark:bg-[#0c1424]/95 p-5 sm:p-8 shadow-sm transition-opacity ${
            isStale ? "opacity-65" : ""
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <span className="text-xs font-bold uppercase tracking-wider text-primary">
              {t("resultRangeLabel")}
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-gray-100 dark:bg-gray-800 px-3 py-1 text-xs font-medium text-gray-700 dark:text-gray-300">
              <span>{result.marketName}</span>
              <span className="text-gray-400">·</span>
              <span dir="ltr" className="font-mono">{result.market}</span>
            </span>
          </div>

          {/* Hero Range Numbers */}
          <div className="my-2">
            <div
              dir="ltr"
              className={`font-mono font-extrabold text-3xl sm:text-5xl tracking-tight text-gray-900 dark:text-white ${
                isAr ? "text-right" : "text-left"
              }`}
            >
              {formatMoney(result.usd.low, "USD")}
              <span className="mx-2 text-gray-400 font-normal">–</span>
              {formatMoney(result.usd.high, "USD")}
            </div>

            <div className="mt-3 flex flex-wrap items-baseline gap-2 text-sm sm:text-base text-slate-600 dark:text-slate-300">
              <span>{t("resultReferenceLabel")}:</span>
              <strong dir="ltr" className="font-mono font-bold text-primary text-lg">
                {formatMoney(result.usd.reference, "USD")}
              </strong>
              <span className="text-xs text-gray-500 dark:text-gray-400 font-mono" dir="ltr">
                ({result.hours.low} / {result.hours.reference} / {result.hours.high} {t("hoursUnit")})
              </span>
            </div>
          </div>

          {/* Horizontal Range Visualization */}
          <div className="mt-6 mb-5">
            <div className="relative h-3 w-full rounded-full bg-gray-200 dark:bg-gray-800 overflow-visible">
              <div
                className="absolute inset-y-0 left-0 right-0 rounded-full bg-gradient-to-r from-primary/30 via-primary/60 to-primary/30"
              />
              <div
                style={{ left: `${refMarkerPercent}%` }}
                className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 h-5 w-5 rounded-full bg-primary border-2 border-white dark:border-gray-900 shadow-md"
                aria-hidden="true"
              />
            </div>
            <div className="mt-2 flex items-center justify-between text-xs font-mono text-gray-500 dark:text-gray-400" dir="ltr">
              <span>{t("hoursLow")}: {formatMoney(result.usd.low, "USD")}</span>
              <span className="text-primary font-semibold">
                {t("hoursRef")}: {formatMoney(result.usd.reference, "USD")}
              </span>
              <span>{t("hoursHigh")}: {formatMoney(result.usd.high, "USD")}</span>
            </div>
            <p className="sr-only">
              {`Low ${result.usd.low} USD, reference ${result.usd.reference} USD, high ${result.usd.high} USD.`}
            </p>
          </div>

          {/* Optional FX Display or Clear USD-only Note */}
          {result.fx?.available && result.fx.amount ? (
            <div className="mb-4 rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900/60 px-4 py-3 text-xs sm:text-sm">
              <div className="font-semibold text-gray-800 dark:text-gray-200">
                {t("fxConvertedLabel", { currency: result.fx.currency })}
              </div>
              <div dir="ltr" className={`font-mono font-bold text-gray-900 dark:text-white mt-1 ${isAr ? "text-right" : "text-left"}`}>
                {formatMoney(result.fx.amount.low, result.fx.currency)} –{" "}
                {formatMoney(result.fx.amount.high, result.fx.currency)}
                <span className="mx-2 text-gray-500 font-normal">
                  ({t("hoursRef")}: {formatMoney(result.fx.amount.reference, result.fx.currency)})
                </span>
              </div>
              <div className="text-[11px] text-gray-500 dark:text-gray-400 mt-1">
                1 USD = {result.fx.ratePerUsd} {result.fx.currency} · {result.fx.source} ({result.fx.snapshotDate})
              </div>
            </div>
          ) : result.localCurrency !== "USD" ? (
            <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">
              {t("fxUnavailableNote", { currency: result.localCurrency })}
            </p>
          ) : null}

          {/* Explicit Disclaimer */}
          <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed border-t border-gray-100 dark:border-gray-800 pt-4">
            {t("resultDisclaimer")}
          </p>

          {/* Directory Sample / Store Proxy Limitation Notice */}
          {(result.source.storeProxy || result.source.kind === "sample") && (
            <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-amber-500/30 bg-amber-500/5 p-3.5 text-xs text-amber-800 dark:text-amber-200 leading-relaxed">
              <InformationCircleIcon className="h-4 w-4 shrink-0 text-amber-500 mt-0.5" />
              <span>{result.source.storeProxy ? t("proxyWarning") : t("sampleWarning")}</span>
            </div>
          )}

          {/* Expandable Breakdown */}
          <div className="mt-6 border-t border-gray-100 dark:border-gray-800 pt-4">
            <button
              type="button"
              onClick={() => setShowBreakdown((v) => !v)}
              aria-expanded={showBreakdown}
              className="no-print flex w-full items-center justify-between text-sm font-semibold text-gray-900 dark:text-white hover:text-primary transition-colors cursor-pointer"
            >
              <span>{t("breakdownToggle")}</span>
              <ChevronDownIcon
                className={`h-4 w-4 transition-transform ${showBreakdown ? "rotate-180 text-primary" : ""}`}
              />
            </button>

            <div className={`${showBreakdown ? "block" : "hidden print:block"} mt-4 space-y-5`}>
              {/* Itemized Hours Table */}
              <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-gray-800">
                <table className="w-full text-xs sm:text-sm">
                  <thead className="bg-gray-50 dark:bg-gray-900/70 text-gray-600 dark:text-gray-400">
                    <tr>
                      <th className="py-2.5 px-3 text-start font-semibold">{t("breakdownBase")}</th>
                      <th className="py-2.5 px-3 text-end font-mono font-semibold">{t("hoursLow")}</th>
                      <th className="py-2.5 px-3 text-end font-mono font-semibold">{t("hoursRef")}</th>
                      <th className="py-2.5 px-3 text-end font-mono font-semibold">{t("hoursHigh")}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                    <tr>
                      <td className="py-2.5 px-3 font-medium text-gray-900 dark:text-white">
                        {result.breakdown.base.name}
                      </td>
                      <td className="py-2.5 px-3 text-end font-mono">{result.breakdown.base.hours.low}</td>
                      <td className="py-2.5 px-3 text-end font-mono">{result.breakdown.base.hours.reference}</td>
                      <td className="py-2.5 px-3 text-end font-mono">{result.breakdown.base.hours.high}</td>
                    </tr>
                    {result.breakdown.included.map((inc) => (
                      <tr key={inc.id} className="bg-emerald-500/5">
                        <td className="py-2 px-3 text-emerald-700 dark:text-emerald-400">
                          {inc.name}{" "}
                          <span className="inline-block rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold">
                            {t("includedBadge")}
                          </span>
                        </td>
                        <td colSpan={3} className="py-2 px-3 text-end text-xs text-emerald-600 dark:text-emerald-400">
                          {t("breakdownIncluded")}
                        </td>
                      </tr>
                    ))}
                    {result.breakdown.addons.map((addon) => (
                      <tr key={addon.id}>
                        <td className="py-2.5 px-3 text-gray-700 dark:text-gray-300">{addon.name}</td>
                        <td className="py-2.5 px-3 text-end font-mono">+{addon.hours.low}</td>
                        <td className="py-2.5 px-3 text-end font-mono">+{addon.hours.reference}</td>
                        <td className="py-2.5 px-3 text-end font-mono">+{addon.hours.high}</td>
                      </tr>
                    ))}
                    <tr className="bg-gray-50 dark:bg-gray-900/80 font-bold text-gray-900 dark:text-white">
                      <td className="py-2.5 px-3">{isAr ? "إجمالي الساعات" : "Total Effort Hours"}</td>
                      <td className="py-2.5 px-3 text-end font-mono">{result.hours.low} {t("hoursUnit")}</td>
                      <td className="py-2.5 px-3 text-end font-mono text-primary">{result.hours.reference} {t("hoursUnit")}</td>
                      <td className="py-2.5 px-3 text-end font-mono">{result.hours.high} {t("hoursUnit")}</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Rate Band & Formula */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="rounded-xl border border-gray-200 dark:border-gray-800 p-3.5 space-y-1">
                  <div className="font-semibold text-gray-700 dark:text-gray-300">{t("rateBandLabel")}</div>
                  <div className="font-mono text-gray-900 dark:text-white font-bold" dir="ltr">
                    ${result.rateUsd.low} – ${result.rateUsd.high} USD / hr
                  </div>
                  <div className="text-gray-500 dark:text-gray-400">
                    {t("sourceLabel")}:{" "}
                    <a
                      href={result.source.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-primary hover:underline break-all"
                      dir="ltr"
                    >
                      Clutch ({result.source.kind})
                    </a>
                  </div>
                  <div className="text-gray-500 dark:text-gray-400 font-mono" dir="ltr">
                    {t("snapshotLabel")}: {result.version} · {result.snapshot}
                  </div>
                </div>

                {/* Optional Editable Calendar Duration (distinct from effort hours) */}
                <div className="rounded-xl border border-gray-200 dark:border-gray-800 p-3.5 space-y-2">
                  <div className="font-semibold text-gray-700 dark:text-gray-300">{t("durationTitle")}</div>
                  <p className="text-[11px] text-gray-500 dark:text-gray-400 leading-relaxed">
                    {t("durationExplain")}
                  </p>
                  <div className="no-print flex items-center justify-between gap-3">
                    <label htmlFor="weekly-capacity" className="text-[11px] text-gray-600 dark:text-gray-300">
                      {t("capacityLabel")}
                    </label>
                    <input
                      id="weekly-capacity"
                      type="number"
                      min={10}
                      max={120}
                      step={5}
                      value={weeklyCapacity}
                      onChange={(e) => {
                        const v = Number(e.target.value);
                        if (!Number.isNaN(v)) setWeeklyCapacity(Math.min(120, Math.max(10, v)));
                      }}
                      className="w-20 rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 px-2 py-1 text-end font-mono text-xs"
                    />
                  </div>
                  <div className="font-mono font-bold text-gray-900 dark:text-white">
                    {Math.max(1, Math.ceil(result.hours.low / weeklyCapacity))} –{" "}
                    {Math.max(1, Math.ceil(result.hours.high / weeklyCapacity))} {t("weeksUnit")}{" "}
                    <span className="font-normal text-gray-500 dark:text-gray-400">
                      ({t("hoursRef")}: ~{Math.max(1, Math.ceil(result.hours.reference / weeklyCapacity))} {t("weeksUnit")})
                    </span>
                  </div>
                </div>
              </div>

              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                {t("provisionalNote")}
              </p>
            </div>
          </div>
        </div>
      ) : (
        /* First-Class Manual Review Outcome (zero fake money) */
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
              <span className="text-gray-500 dark:text-gray-400">{isAr ? "السوق المختار: " : "Selected market: "}</span>
              <strong className="text-gray-900 dark:text-white">{result.marketName} ({result.market})</strong>
            </div>
            {result.type && (
              <div>
                <span className="text-gray-500 dark:text-gray-400">{isAr ? "نوع المشروع: " : "Project type: "}</span>
                <strong className="text-gray-900 dark:text-white">{result.type}</strong>
              </div>
            )}
            {result.items.length > 0 && (
              <div>
                <span className="text-gray-500 dark:text-gray-400">{isAr ? "الميزات المختارة: " : "Selected add-ons: "}</span>
                <strong className="text-gray-900 dark:text-white">{result.items.join(", ")}</strong>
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
