"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  PrinterIcon,
  ClipboardDocumentCheckIcon,
  ClipboardDocumentIcon,
  ChevronDownIcon,
  ExclamationTriangleIcon,
  ArrowPathIcon,
  PencilSquareIcon,
  PaperAirplaneIcon,
  CheckCircleIcon,
  ArrowTopRightOnSquareIcon,
  InformationCircleIcon,
} from "@heroicons/react/24/outline";
import type {
  EstimatorCatalog,
  EstimateResponse,
  FeeBasis,
  FeeBreakdownItem,
  OfferSource,
  PackageChoice,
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
    }).format(Math.round(amount));
  } catch {
    return `${currency} ${Math.round(amount).toLocaleString("en-US")}`;
  }
}

export function roundHeadlineEstimate(amount: number): number {
  return amount >= 1000 ? Math.round(amount / 100) * 100 : amount;
}

function RangeBar({
  low,
  high,
  marker,
  lowLabel,
  midLabel,
  highLabel,
}: {
  low: number;
  high: number;
  marker: number | null;
  lowLabel: string;
  midLabel?: string | null;
  highLabel: string;
}) {
  const span = Math.max(high - low, 1);
  const clampedPct =
    marker !== null
      ? Math.min(92, Math.max(8, ((marker - low) / span) * 100))
      : 50;

  return (
    <div className="space-y-2 pt-2">
      <div className="relative h-2.5 w-full rounded-full bg-gray-200 dark:bg-gray-800 overflow-hidden">
        <div
          className="absolute top-0 bottom-0 rounded-full bg-gradient-to-r from-primary/50 via-primary to-primary/70"
          style={{ left: "10%", right: "10%" }}
        />
        {marker !== null && (
          <div
            className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 h-4 w-4 rounded-full bg-primary ring-2 ring-white dark:ring-gray-900 shadow"
            style={{ left: `${clampedPct}%` }}
          />
        )}
      </div>
      <div className="flex items-center justify-between text-[11px] font-mono text-gray-500 dark:text-gray-400 gap-2">
        <bdi dir="ltr">{lowLabel}</bdi>
        {midLabel && (
          <bdi dir="ltr" className="text-primary font-semibold">
            {midLabel}
          </bdi>
        )}
        <bdi dir="ltr">{highLabel}</bdi>
      </div>
    </div>
  );
}

function SourcesAndCalculationDrawer({
  catalog,
  result,
  isOpen,
  onToggle,
}: {
  catalog: EstimatorCatalog;
  result: Extract<EstimateResponse, { status: "estimated" }>;
  isOpen: boolean;
  onToggle: () => void;
}) {
  const t = useTranslations("estimator");
  const locale = useLocale();
  const isAr = locale === "ar";

  const formatBuildTag = (build: string) => {
    if (build === "platform") return isAr ? "منصة جاهزة" : "Platform";
    if (build === "bespoke") return isAr ? "برمجة خاصة" : "Bespoke";
    if (build === "unspecified") return isAr ? "غير محدد" : "Unspecified";
    return build;
  };

  const feeBasisLabel = (basis: FeeBasis): string => {
    switch (basis) {
      case "local":
        return t("feeBasisLocal");
      case "ratio":
        return t("feeBasisRatio");
      case "effort":
        return t("feeBasisEffort");
      case "included":
        return t("feeBasisIncluded");
    }
  };

  const featureName = (id: string) =>
    catalog.features.find((f) => f.id === id)?.name ?? id;

  const isHybridOrContext =
    result.basis === "hybrid" || result.basis === "general_context";

  return (
    <div className="mt-6 border-t border-gray-100 dark:border-gray-800 pt-4">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={isOpen}
        className="no-print flex w-full items-center justify-between text-sm font-semibold text-gray-900 dark:text-white hover:text-primary transition-colors cursor-pointer"
      >
        <span>
          {isHybridOrContext
            ? `${t("howCalculatedBtn")} (${result.sources.length})`
            : `${t("sourcesToggle")} (${result.sources.length})`}
        </span>
        <ChevronDownIcon
          className={`h-4 w-4 transition-transform ${isOpen ? "rotate-180 text-primary" : ""}`}
        />
      </button>

      <div className={`${isOpen ? "block" : "hidden print:block"} mt-4 space-y-4`}>
        {/* Exact numeric breakdown (always shows exact unrounded estimate e.g. 27,428 EGP) */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-900/50 p-3.5 text-xs space-y-2 text-slate-600 dark:text-slate-300">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-gray-200/80 dark:border-gray-800">
            <span className="font-semibold text-gray-800 dark:text-gray-200">
              {t("exactEstimateLabel")}
            </span>
            <bdi dir="ltr" className="font-mono font-bold text-gray-900 dark:text-white">
              {formatLocalCurrency(result.estimate, result.currency)}
            </bdi>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span>{t("categoryBaseMeanLabel", { n: result.sampleN })}</span>
            <bdi dir="ltr" className="font-mono font-semibold text-gray-800 dark:text-gray-200">
              {formatLocalCurrency(result.baseMean, result.currency)}
            </bdi>
          </div>
          {result.interval === "inclusion_scenarios" &&
            result.low !== null &&
            result.high !== null && (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span>{isAr ? "نطاق سيناريوهات الشمول" : "Inclusion scenarios range"}</span>
                <bdi dir="ltr" className="font-mono font-semibold text-gray-800 dark:text-gray-200">
                  {formatLocalCurrency(result.low, result.currency)} –{" "}
                  {formatLocalCurrency(result.high, result.currency)}
                </bdi>
              </div>
            )}
        </div>

        {/* Per-feature calibrated breakdown when unconfirmed features exist */}
        {result.feeBreakdown.length > 0 && (
          <div className="space-y-2">
            <div className="text-xs font-semibold text-gray-800 dark:text-gray-200">
              {t("feeBreakdownTitle")}
            </div>
            <p className="text-[11px] text-gray-500 dark:text-gray-400 leading-relaxed">
              {t("feeBreakdownNote")}
            </p>
            <ul className="space-y-2">
              {result.feeBreakdown.map((item: FeeBreakdownItem) => (
                <li
                  key={item.id}
                  className="rounded-xl border border-gray-200 dark:border-gray-800 p-3 text-xs flex flex-wrap items-center justify-between gap-2"
                >
                  <div className="space-y-0.5">
                    <div className="font-semibold text-gray-900 dark:text-white">
                      {featureName(item.id)}
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-gray-500 dark:text-gray-400">
                      <span className="rounded-full bg-gray-100 dark:bg-gray-800 px-2 py-0.5 text-[10px] font-medium text-gray-700 dark:text-gray-300">
                        {feeBasisLabel(item.basis)}
                      </span>
                      {item.unknownCount > 0 && (
                        <span>
                          {t("feeUnconfirmedCount", {
                            unknown: item.unknownCount,
                            sampleN: item.sampleN,
                          })}
                        </span>
                      )}
                    </div>
                  </div>
                  <bdi
                    dir="ltr"
                    className="font-mono font-bold text-gray-900 dark:text-white"
                  >
                    {item.basis === "included"
                      ? isAr
                        ? "مشمول"
                        : "Included"
                      : formatLocalCurrency(item.amount, result.currency)}
                  </bdi>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Methodology summary */}
        <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-900/50 p-3.5 text-xs space-y-1.5 text-slate-600 dark:text-slate-300">
          <div className="font-semibold text-gray-800 dark:text-gray-200">
            {t("sourcesMethodologyTitle")}
          </div>
          <p className="leading-relaxed">{result.methodology.population}</p>
          <p className="leading-relaxed">{result.methodology.documentedMeaning}</p>
          <p className="text-[11px] text-gray-500 dark:text-gray-400">
            {t("aiNeutralNote")}
          </p>
          <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-gray-500 dark:text-gray-400 pt-1">
            <span>{t("snapshotLabel")}:</span>
            <bdi className="font-mono" dir="ltr">
              {result.version} · {result.snapshot}
            </bdi>
          </div>
        </div>

        {/* Source offers list */}
        <div className="space-y-2">
          <div className="text-xs font-semibold text-gray-700 dark:text-gray-300">
            {t("sourcesListTitle")}
          </div>
          <ul className="space-y-2">
            {result.sources.map((src: OfferSource) => (
              <li
                key={src.id}
                className="rounded-xl border border-gray-200 dark:border-gray-800 p-3 text-xs flex flex-wrap items-center justify-between gap-2"
              >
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
  const [quoteStatus, setQuoteStatus] = useState<
    "idle" | "submitting" | "success" | "error"
  >("idle");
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
      lines.push(
        `Basis: ${result.basis} (${result.priceTag}) | Matched ${result.matchedN} of ${result.sampleN} offers`,
        `Exact Figure: ${formatLocalCurrency(result.estimate, result.currency)}`
      );
      if (result.median !== null) {
        lines.push(`Median: ${formatLocalCurrency(result.median, result.currency)}`);
      }
      if (result.low !== null && result.high !== null) {
        const rangeName =
          result.interval === "middle_half"
            ? "Middle 50%"
            : "Inclusion Scenarios";
        lines.push(
          `${rangeName}: ${formatLocalCurrency(result.low, result.currency)} – ${formatLocalCurrency(result.high, result.currency)}`
        );
      }
      if (result.basis === "general_context") {
        lines.push(
          "Note: General category context ONLY — selected build method is unpriced; NOT a complete quote."
        );
      }
    } else {
      lines.push(
        `Outcome: Manual Review Required`,
        `Reasons: ${result.reasonCodes.join(", ")}`
      );
    }
    return lines.join("\n");
  };

  const handleCopyBrief = async () => {
    if (isStale) return;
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
          locale,
          message:
            quoteNotes.trim() ||
            (isAr
              ? "أرغب في مناقشة تفاصيل المشروع وطلب عرض سعر نهائي بناءً على النطاق المرفق."
              : "I would like to discuss my project scope and request a final quote."),
          estimate_scope: {
            version: result.version,
            market: selectedScope.market,
            type: selectedScope.type || "unknown",
            storeBuild: selectedScope.type === "store" ? selectedScope.storeBuild : "any",
            items: selectedScope.items,
            exceptions: selectedScope.exceptions,
            packageChoice: selectedScope.packageChoice,
            draftToken: selectedScope.draftToken || undefined,
          },
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setQuoteStatus("error");
        setQuoteFeedback(
          data?.message ||
            (isAr
              ? "تعذر إرسال الطلب. تأكد من صحة البيانات وحاول مرة أخرى."
              : "Could not send your request. Please check your details and try again.")
        );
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
          ? "حدث خطأ في الاتصال. يرجى المحاولة مرة أخرى."
          : "Network error. Please try again."
      );
    }
  };

  const openQuoteForm = () => {
    if (isStale) return;
    setShowQuoteForm(true);
    setTimeout(() => {
      quoteFormRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 80);
  };

  const renderPriceTagPill = (tag: "published" | "estimated" | "context") => {
    if (tag === "published") {
      return (
        <span className="inline-flex items-center rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300">
          {t("priceTagPublished")}
        </span>
      );
    }
    if (tag === "estimated") {
      return (
        <span className="inline-flex items-center rounded-full border border-primary/30 bg-primary/10 px-2.5 py-0.5 text-[11px] font-semibold text-primary">
          {t("priceTagEstimated")}
        </span>
      );
    }
    return (
      <span className="inline-flex items-center rounded-full border border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800/80 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700 dark:text-slate-300">
        {t("priceTagContext")}
      </span>
    );
  };

  const headingForBasis = (
    basis: Extract<EstimateResponse, { status: "estimated" }>["basis"]
  ) => {
    switch (basis) {
      case "category":
        return t("categoryHeading");
      case "documented_subset":
        return t("subsetHeading");
      case "hybrid":
        return t("hybridHeading");
      case "limited_sample":
        return t("limitedHeading");
      case "general_context":
        return t("contextHeading");
    }
  };

  return (
    <div className="estimator-print-sheet space-y-6">
      {/* Print-only Branded Header */}
      <div className="hidden print:block border-b border-gray-300 pb-4 mb-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-gray-900">
              {isAr
                ? "يوسف المحمدي — The Forge"
                : "Youssef Elmohamadi — The Forge"}
            </h2>
            <p className="text-xs text-gray-600">
              {isAr
                ? "مرجع أسعار تأسيس المواقع المحلية"
                : "Local Website Setup Price Reference"}
            </p>
          </div>
          <div className="text-xs text-gray-600 text-end">
            <div>{todayFormatted}</div>
            <div className="font-mono">
              {result.version} ({result.snapshot})
            </div>
          </div>
        </div>
      </div>

      {/* Stale Banner */}
      {isStale && (
        <div
          role="status"
          className="no-print flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-amber-500/40 bg-amber-500/10 px-4 py-3.5 text-sm text-amber-800 dark:text-amber-200"
        >
          <div className="flex items-start gap-2.5">
            <ExclamationTriangleIcon className="h-5 w-5 shrink-0 text-amber-500 mt-0.5" />
            <span>{t("staleBanner")}</span>
          </div>
          <button
            type="button"
            onClick={onRefresh}
            disabled={isRefreshing}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-600 transition-colors cursor-pointer disabled:opacity-60 shrink-0"
          >
            <ArrowPathIcon
              className={`h-4 w-4 ${isRefreshing ? "animate-spin" : ""}`}
            />
            {isRefreshing ? t("calculatingBtn") : t("refreshEstimateBtn")}
          </button>
        </div>
      )}

      {/* Main Result Card */}
      <div
        className={`transition-opacity duration-200 ${
          isStale ? "opacity-55 pointer-events-none select-none" : "opacity-100"
        }`}
      >
        {result.status === "estimated" ? (
          <div className="rounded-3xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-[#0d1526] p-6 sm:p-8 shadow-sm">
            {/* Top Header Row: Title + Price Tag + Market Pill */}
            <div className="flex flex-wrap items-start justify-between gap-3 pb-4">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-semibold uppercase tracking-wider text-primary">
                    {headingForBasis(result.basis)}
                  </span>
                  {renderPriceTagPill(result.priceTag)}
                </div>

                {/* Headline Price */}
                {result.basis === "hybrid" ? (
                  <div className="text-3xl sm:text-5xl font-heading font-extrabold tracking-tight text-gray-900 dark:text-white flex flex-wrap items-baseline gap-2">
                    <span className="text-xl sm:text-2xl font-bold text-slate-500 dark:text-slate-400">
                      {t("approxPrefix")}
                    </span>
                    <bdi dir="ltr" className="font-mono">
                      {formatLocalCurrency(
                        roundHeadlineEstimate(result.estimate),
                        result.currency
                      )}
                    </bdi>
                  </div>
                ) : (
                  <div className="text-3xl sm:text-5xl font-mono font-extrabold tracking-tight text-gray-900 dark:text-white">
                    <bdi dir="ltr">
                      {formatLocalCurrency(result.estimate, result.currency)}
                    </bdi>
                  </div>
                )}

                {/* Secondary Range / Sample Line */}
                {result.basis === "hybrid" &&
                  result.interval === "inclusion_scenarios" &&
                  result.low !== null &&
                  result.high !== null && (
                    <p className="text-sm sm:text-base font-medium text-slate-700 dark:text-slate-200 pt-1">
                      {isAr ? (
                        <>
                          من{" "}
                          <bdi dir="ltr" className="font-mono font-semibold">
                            {formatLocalCurrency(result.low, result.currency)}
                          </bdi>{" "}
                          إلى{" "}
                          <bdi dir="ltr" className="font-mono font-semibold">
                            {formatLocalCurrency(result.high, result.currency)}
                          </bdi>{" "}
                          حسب ما تشمله الباقة.
                        </>
                      ) : (
                        <>
                          From{" "}
                          <bdi dir="ltr" className="font-mono font-semibold">
                            {formatLocalCurrency(result.low, result.currency)}
                          </bdi>{" "}
                          to{" "}
                          <bdi dir="ltr" className="font-mono font-semibold">
                            {formatLocalCurrency(result.high, result.currency)}
                          </bdi>{" "}
                          depending on what the package includes.
                        </>
                      )}
                    </p>
                  )}

                {result.basis === "hybrid" && (
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {t("hybridSampleSummary", {
                      sampleN: result.sampleN,
                      market: result.marketName,
                      matchedN: result.matchedN,
                    })}
                  </p>
                )}

                {(result.basis === "category" ||
                  result.basis === "documented_subset") && (
                  <>
                    <div className="text-sm sm:text-base font-medium text-slate-600 dark:text-slate-300 pt-1">
                      {result.median !== null
                        ? t("offersAndMedian", {
                            n: result.matchedN,
                            market: result.marketName,
                            median: formatLocalCurrency(
                              result.median,
                              result.currency
                            ),
                          })
                        : t("offersCountOnly", {
                            n: result.matchedN,
                            market: result.marketName,
                          })}
                      {result.basis === "documented_subset" && (
                        <span className="ms-2 text-xs text-gray-500 dark:text-gray-400">
                          (
                          {t("subsetMatchedOfSample", {
                            matchedN: result.matchedN,
                            sampleN: result.sampleN,
                            market: result.marketName,
                          })}
                          )
                        </span>
                      )}
                    </div>
                    {result.interval === "middle_half" &&
                      result.low !== null &&
                      result.high !== null && (
                        <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400">
                          {t("middleHalfLine", {
                            q25: formatLocalCurrency(result.low, result.currency),
                            q75: formatLocalCurrency(result.high, result.currency),
                          })}
                        </p>
                      )}
                  </>
                )}

                {result.basis === "limited_sample" && (
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 pt-1 leading-relaxed">
                    {t("limitedSampleNote", { matchedN: result.matchedN })}
                  </p>
                )}

                {result.basis === "general_context" && (
                  <div className="mt-2 rounded-2xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-900/50 p-3.5 text-xs text-slate-700 dark:text-slate-300 flex items-start gap-2.5 leading-relaxed">
                    <InformationCircleIcon className="h-4 w-4 shrink-0 mt-0.5 text-slate-500" />
                    <div className="space-y-1">
                      <p>{t("generalContextNote")}</p>
                      {result.interval === "inclusion_scenarios" &&
                        result.low !== null &&
                        result.high !== null && (
                          <p className="font-mono text-[11px]">
                            <bdi dir="ltr">
                              {formatLocalCurrency(result.low, result.currency)} –{" "}
                              {formatLocalCurrency(result.high, result.currency)}
                            </bdi>
                          </p>
                        )}
                    </div>
                  </div>
                )}
              </div>

              <div className="flex flex-col items-end gap-1.5">
                <span className="inline-flex items-center rounded-full border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/70 px-3 py-1 text-xs font-medium text-gray-700 dark:text-gray-300">
                  {result.marketName} · {result.currency}
                </span>
                {result.type === "store" && result.storeBuild !== "any" && (
                  <span className="inline-flex items-center rounded-full bg-primary/10 px-2.5 py-0.5 text-[11px] font-medium text-primary">
                    {storeBuildLabel(result.storeBuild)}
                  </span>
                )}
              </div>
            </div>

            {/* Visual Range Bar (ONLY when interval !== "none") */}
            {result.interval === "middle_half" &&
              result.low !== null &&
              result.high !== null && (
                <RangeBar
                  low={result.low}
                  high={result.high}
                  marker={result.median}
                  lowLabel={`Q25: ${formatLocalCurrency(result.low, result.currency)}`}
                  midLabel={
                    result.median !== null
                      ? `${isAr ? "الوسيط" : "Median"}: ${formatLocalCurrency(result.median, result.currency)}`
                      : null
                  }
                  highLabel={`Q75: ${formatLocalCurrency(result.high, result.currency)}`}
                />
              )}

            {result.interval === "inclusion_scenarios" &&
              result.low !== null &&
              result.high !== null && (
                <RangeBar
                  low={result.low}
                  high={result.high}
                  marker={result.estimate}
                  lowLabel={formatLocalCurrency(result.low, result.currency)}
                  midLabel={`${isAr ? "تقدير وسطي" : "Midpoint"}: ${formatLocalCurrency(result.estimate, result.currency)}`}
                  highLabel={formatLocalCurrency(result.high, result.currency)}
                />
              )}

            {/* Hybrid Inline Quick Actions ("كيف حسبناها؟" + "اطلب عرضاً نهائياً") */}
            {result.basis === "hybrid" && (
              <div className="no-print mt-5 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => setShowSources((s) => !s)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/70 px-4 py-2 text-xs font-semibold text-gray-800 dark:text-gray-200 hover:border-primary/40 hover:text-primary transition-colors cursor-pointer"
                >
                  <span>{t("howCalculatedBtn")}</span>
                  <ChevronDownIcon
                    className={`h-3.5 w-3.5 transition-transform ${showSources ? "rotate-180" : ""}`}
                  />
                </button>
                <button
                  type="button"
                  onClick={openQuoteForm}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-xs font-semibold text-white hover:bg-orange-600 transition-colors cursor-pointer"
                >
                  <PaperAirplaneIcon className="h-3.5 w-3.5" />
                  <span>{t("ctaQuote")}</span>
                </button>
              </div>
            )}

            {/* Documented subset note: lower mean is NOT a discount */}
            {result.basis === "documented_subset" && (
              <div className="mt-5 rounded-2xl border border-primary/25 bg-primary/5 p-3.5 text-xs text-slate-700 dark:text-slate-200 flex items-start gap-2.5 leading-relaxed">
                <InformationCircleIcon className="h-4 w-4 shrink-0 mt-0.5 text-primary" />
                <span>{t("subsetSampleNote")}</span>
              </div>
            )}

            {/* Honest disclaimer */}
            <p className="mt-5 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              {result.disclaimer || t("resultDisclaimer")}
            </p>

            {/* Expandable Calculation Breakdown & Sources Drawer */}
            <SourcesAndCalculationDrawer
              catalog={catalog}
              result={result}
              isOpen={showSources}
              onToggle={() => setShowSources((s) => !s)}
            />
          </div>
        ) : (
          /* Manual Review Card — warning styling reserved strictly for genuine manual_review */
          <div className="rounded-3xl border border-amber-500/40 bg-white dark:bg-[#0d1526] p-6 sm:p-8 shadow-sm space-y-5">
            <div className="flex items-start gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-amber-500/15 text-amber-500">
                <ExclamationTriangleIcon className="h-6 w-6" />
              </div>
              <div>
                <h3 className="text-xl sm:text-2xl font-heading font-bold text-gray-900 dark:text-white">
                  {t("reviewTitle")}
                </h3>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {t("reviewSubtitle")}
                </p>
              </div>
            </div>

            <ul className="space-y-2.5">
              {result.reasons.map((reasonMsg, idx) => (
                <li
                  key={`${result.reasonCodes[idx] || idx}`}
                  className="flex items-start gap-2.5 rounded-2xl border border-amber-500/20 bg-amber-500/5 px-4 py-3 text-sm text-gray-800 dark:text-gray-200"
                >
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-500" />
                  <span>{reasonMsg}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Exclusions */}
        <div className="mt-5 rounded-2xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-[#0d1526] p-5">
          <h4 className="text-sm font-heading font-bold text-gray-900 dark:text-white mb-3">
            {t("exclusionsTitle")}
          </h4>
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-600 dark:text-slate-400">
            {result.exclusions.map((item, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-gray-400" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Action Bar */}
        <div className="no-print mt-6 flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={isStale}
            onClick={openQuoteForm}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3 text-sm font-semibold text-white shadow-sm shadow-primary/25 hover:bg-orange-600 transition-all cursor-pointer disabled:opacity-50"
          >
            <PaperAirplaneIcon className="h-4 w-4" />
            {t("ctaQuote")}
          </button>

          <button
            type="button"
            disabled={isStale}
            onClick={handlePrint}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 px-4 py-3 text-sm font-medium text-gray-800 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors cursor-pointer disabled:opacity-50"
          >
            <PrinterIcon className="h-4 w-4" />
            {t("ctaPrint")}
          </button>

          <button
            type="button"
            disabled={isStale}
            onClick={handleCopyBrief}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 px-4 py-3 text-sm font-medium text-gray-800 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors cursor-pointer disabled:opacity-50"
          >
            {copied ? (
              <>
                <ClipboardDocumentCheckIcon className="h-4 w-4 text-emerald-500" />
                <span className="text-emerald-600 dark:text-emerald-400">
                  {t("copiedBrief")}
                </span>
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
            className="inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-3 text-sm font-medium text-slate-600 dark:text-slate-300 hover:text-primary transition-colors cursor-pointer"
          >
            <PencilSquareIcon className="h-4 w-4" />
            {t("editBtn")}
          </button>

          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl px-3 py-3 text-sm font-medium text-gray-500 hover:text-red-500 transition-colors cursor-pointer"
          >
            {t("resetBtn")}
          </button>
        </div>

        {/* Inline Explicit Quote Form */}
        {showQuoteForm && (
          <div
            ref={quoteFormRef}
            className="no-print mt-6 rounded-3xl border border-primary/30 bg-white dark:bg-[#0d1526] p-6 sm:p-7 shadow-sm space-y-4"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h4 className="text-lg font-heading font-bold text-gray-900 dark:text-white">
                  {t("quoteModalTitle")}
                </h4>
                <p className="mt-1 text-xs sm:text-sm text-slate-600 dark:text-slate-400">
                  {t("quoteModalSub")}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowQuoteForm(false)}
                className="text-xs text-gray-500 hover:text-gray-800 dark:hover:text-gray-200 cursor-pointer"
              >
                ✕
              </button>
            </div>

            {quoteStatus === "success" ? (
              <div className="flex items-center gap-3 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-700 dark:text-emerald-300">
                <CheckCircleIcon className="h-5 w-5 shrink-0" />
                <span>{quoteFeedback}</span>
              </div>
            ) : (
              <form onSubmit={handleSendQuote} className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                      {t("quoteName")} *
                    </label>
                    <input
                      type="text"
                      required
                      value={quoteName}
                      onChange={(e) => setQuoteName(e.target.value)}
                      className="w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50/50 dark:bg-gray-900/60 px-3.5 py-2.5 text-sm text-gray-900 dark:text-white focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                      {t("quoteEmail")} *
                    </label>
                    <input
                      type="email"
                      required
                      value={quoteEmail}
                      onChange={(e) => setQuoteEmail(e.target.value)}
                      className="w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50/50 dark:bg-gray-900/60 px-3.5 py-2.5 text-sm text-gray-900 dark:text-white focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5">
                    {t("quoteNotes")}
                  </label>
                  <textarea
                    rows={3}
                    value={quoteNotes}
                    onChange={(e) => setQuoteNotes(e.target.value)}
                    className="w-full rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50/50 dark:bg-gray-900/60 px-3.5 py-2.5 text-sm text-gray-900 dark:text-white focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                  />
                </div>

                {quoteStatus === "error" && quoteFeedback && (
                  <p className="text-xs text-red-600 dark:text-red-400">
                    {quoteFeedback}
                  </p>
                )}

                <div className="flex items-center justify-end gap-3">
                  <button
                    type="submit"
                    disabled={quoteStatus === "submitting" || isStale}
                    className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-orange-600 transition-colors cursor-pointer disabled:opacity-60"
                  >
                    <PaperAirplaneIcon className="h-4 w-4" />
                    {quoteStatus === "submitting"
                      ? t("quoteSendingBtn")
                      : t("quoteSendBtn")}
                  </button>
                </div>
              </form>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
