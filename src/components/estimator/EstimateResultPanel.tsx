"use client";

import React, { useMemo, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  PrinterIcon,
  ClipboardDocumentCheckIcon,
  ClipboardDocumentIcon,
  ExclamationTriangleIcon,
  ArrowPathIcon,
  PencilSquareIcon,
  PaperAirplaneIcon,
  ChatBubbleLeftRightIcon,
} from "@heroicons/react/24/outline";
import { FaWhatsapp } from "react-icons/fa";
import { CONTACT_WHATSAPP, buildWhatsAppUrl } from "@/lib/constants";
import { trackEstimatorEvent } from "@/utils/estimator-analytics";
import EstimatorContactPanel, {
  type ContactScopePayload,
} from "./EstimatorContactPanel";
import type {
  ContactIntent,
  EstimatorCatalog,
  EstimateLineItem,
  EstimateResponse,
  PackageChoice,
  ProjectTypeId,
  StoreBuild,
} from "@/types/estimator";

interface EstimateResultPanelProps {
  catalog: EstimatorCatalog;
  result: EstimateResponse;
  isStale: boolean;
  isRefreshing: boolean;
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

export default function EstimateResultPanel({
  catalog,
  result,
  isStale,
  isRefreshing,
  selectedScope,
  onRefresh,
  onEdit,
  onReset,
}: EstimateResultPanelProps) {
  const t = useTranslations("estimator");
  const locale = useLocale();
  const isAr = locale === "ar";

  const [activeIntent, setActiveIntent] = useState<ContactIntent | null>(null);
  const [copiedBrief, setCopiedBrief] = useState(false);
  const [copiedPhone, setCopiedPhone] = useState(false);
  const contactPanelRef = useRef<HTMLDivElement | null>(null);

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

  const baseObj = catalog.bases.find((b) => b.id === result.type);
  const typeLabel =
    baseObj?.name ??
    (result.type === "portal"
      ? isAr
        ? "بوابة عملاء أو نظام مخصص"
        : "Customer Portal / Custom Web App"
      : isAr
        ? "موقع إلكتروني"
        : "Website");

  const featureName = (code: string): string => {
    const lineTitles = t.raw("lineTitles") as Record<string, string> | undefined;
    if (lineTitles && lineTitles[code]) {
      return lineTitles[code];
    }
    return catalog.features.find((f) => f.id === code)?.name ?? code;
  };

  const lineNote = (code: string): string | null => {
    const lineNotes = t.raw("lineNotes") as Record<string, string> | undefined;
    return lineNotes?.[code] ?? null;
  };

  const isBundledScope =
    result.status === "estimated" &&
    result.lines.length > 1 &&
    result.lines[0]?.amount === result.total;

  const hasAllocatedAddons =
    result.status === "estimated" &&
    result.lines.slice(1).some((l) => l.state === "priced" && l.amount > 0);

  const resolveLineTitle = (line: EstimateLineItem, index: number): string => {
    const lineTitles = (t.raw("lineTitles") as Record<string, string>) || {};
    if (index === 0 && isBundledScope) {
      const bundledKey = `${line.code}Bundled`;
      if (lineTitles[bundledKey]) {
        return lineTitles[bundledKey];
      }
    }
    return lineTitles[line.code] || featureName(line.code);
  };

  const resultHeading = (() => {
    switch (result.type) {
      case "store":
        return t("resultTitleStore");
      case "company":
        return t("resultTitleCompany");
      case "landing":
        return t("resultTitleLanding");
      case "portal":
        return t("resultTitlePortal");
      default:
        return t("resultTitleDefault");
    }
  })();

  // Single unified customer-facing summary used across UI, Copy, PDF, and Contact
  const unifiedSummaryText = useMemo(() => {
    const selectedLabels = result.selected
      .filter((code) => !(result.type === "store" && code === "admin"))
      .map((code) => catalog.features.find((f) => f.id === code)?.name ?? featureName(code));

    if (isAr) {
      const scopeLine =
        selectedLabels.length > 0
          ? `${typeLabel} (${result.marketName}) — مع: ${selectedLabels.join("، ")}`
          : `${typeLabel} (${result.marketName})`;

      if (result.status === "estimated" && !isStale) {
        const lineRows = result.lines.map((line, idx) => {
          const title = resolveLineTitle(line, idx);
          const val =
            line.state === "included"
              ? "مشمولة"
              : formatLocalCurrency(line.amount, result.currency);
          return `• ${title}: ${val}`;
        });
        return [
          `${t("brandOwnerName")} — ${t("preliminaryBadge")}`,
          scopeLine,
          ...lineRows,
          `${t("totalLabel")}: ${formatLocalCurrency(result.total, result.currency)}`,
        ].join("\n");
      }

      return [
        `${t("brandOwnerName")} — ${t("selectedScopeHeading")}`,
        scopeLine,
      ].join("\n");
    }

    const scopeLineEn =
      selectedLabels.length > 0
        ? `${typeLabel} (${result.marketName}) — with: ${selectedLabels.join(", ")}`
        : `${typeLabel} (${result.marketName})`;

    if (result.status === "estimated" && !isStale) {
      const lineRows = result.lines.map((line, idx) => {
        const title = resolveLineTitle(line, idx);
        const val =
          line.state === "included"
            ? "Included"
            : formatLocalCurrency(line.amount, result.currency);
        return `• ${title}: ${val}`;
      });
      return [
        `${t("brandOwnerName")} — ${t("preliminaryBadge")}`,
        scopeLineEn,
        ...lineRows,
        `${t("totalLabel")}: ${formatLocalCurrency(result.total, result.currency)}`,
      ].join("\n");
    }

    return [
      `${t("brandOwnerName")} — ${t("selectedScopeHeading")}`,
      scopeLineEn,
    ].join("\n");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [result, isStale, isAr, typeLabel]);

  // Dynamic WhatsApp text built strictly from current valid scope (omits price if stale or needs_scope)
  const whatsappMessage = useMemo(() => {
    if (activeIntent === "consultation") {
      return isAr
        ? "أهلاً يا يوسف، محتاج استشارة عشان أختار أنسب طريقة لتنفيذ موقعي."
        : "Hi Youssef, I'd like a consultation to choose the best approach for building my website.";
    }

    if (isStale) {
      return isAr
        ? "أهلاً يا يوسف، حابب أناقش معاك تفاصيل تنفيذ موقع إلكتروني."
        : "Hi Youssef, I'd like to discuss building a website with you.";
    }

    const selectedLabels = result.selected
      .filter((code) => !(result.type === "store" && code === "admin"))
      .map((code) => catalog.features.find((f) => f.id === code)?.name ?? featureName(code));

    if (result.status === "estimated") {
      const formattedTotal = formatLocalCurrency(result.total, result.currency);
      if (isAr) {
        const featuresClause =
          selectedLabels.length > 0 ? `، مع ${selectedLabels.join(" و")}` : "";
        return `أهلاً يا يوسف، محتاج عرض سعر نهائي لـ${typeLabel} في ${result.marketName}${featuresClause}. التقدير المبدئي ${formattedTotal}.`;
      }
      const featuresClauseEn =
        selectedLabels.length > 0 ? ` with ${selectedLabels.join(", ")}` : "";
      return `Hi Youssef, I'd like a final quote for ${typeLabel} in ${result.marketName}${featuresClauseEn}. Preliminary estimate: ${formattedTotal}.`;
    }

    if (isAr) {
      const featuresClause =
        selectedLabels.length > 0 ? ` (${selectedLabels.join("، ")})` : "";
      return `أهلاً يا يوسف، محتاج عرض سعر لـ${typeLabel} في ${result.marketName}${featuresClause}.`;
    }
    const featuresClauseEn =
      selectedLabels.length > 0 ? ` (${selectedLabels.join(", ")})` : "";
    return `Hi Youssef, I'd like a quote for ${typeLabel} in ${result.marketName}${featuresClauseEn}.`;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeIntent, isStale, result, isAr, typeLabel]);

  const handleOpenIntent = (intent: ContactIntent) => {
    if (intent === "quote" && isStale) return;
    setActiveIntent(intent);
    trackEstimatorEvent(
      intent === "quote" ? "quote_open" : "consultation_open",
      { locale }
    );
    setTimeout(() => {
      contactPanelRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
    }, 80);
  };

  const handleCopyBrief = async () => {
    if (isStale) return;
    try {
      await navigator.clipboard.writeText(unifiedSummaryText);
      setCopiedBrief(true);
      setTimeout(() => setCopiedBrief(false), 2500);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleCopyPhone = async () => {
    try {
      await navigator.clipboard.writeText(CONTACT_WHATSAPP.e164);
      setCopiedPhone(true);
      setTimeout(() => setCopiedPhone(false), 2500);
    } catch {
      // ignore clipboard errors
    }
  };

  const handlePrint = () => {
    if (isStale) return;
    trackEstimatorEvent("pdf_export", { locale });
    window.print();
  };

  const scopePayload: ContactScopePayload = {
    revision: result.revision,
    market: selectedScope.market,
    marketName: result.marketName,
    type: selectedScope.type,
    typeName: typeLabel,
    storeBuild: selectedScope.storeBuild,
    items: selectedScope.items,
    exceptions: selectedScope.exceptions,
    packageChoice: selectedScope.packageChoice,
    draftToken: selectedScope.draftToken,
  };

  return (
    <div className="estimator-print-sheet space-y-5" aria-live="polite">
      {/* Stale Banner — invalidates Quote/PDF/Copy/Priced WhatsApp while keeping Consultation open */}
      {isStale && (
        <div
          role="status"
          className="no-print flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-amber-500/40 bg-amber-500/10 px-4 py-3.5 text-sm text-amber-800 dark:text-amber-200"
        >
          <div className="flex items-start gap-2.5">
            <ExclamationTriangleIcon className="h-5 w-5 shrink-0 text-amber-500 mt-0.5" />
            <span>{t("staleBanner")}</span>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => handleOpenIntent("consultation")}
              className="inline-flex items-center justify-center rounded-xl border border-amber-500/40 px-3 py-2 text-xs font-semibold text-amber-900 dark:text-amber-100 hover:bg-amber-500/15 transition-colors cursor-pointer"
            >
              {t("ctaConsultation")}
            </button>
            <button
              type="button"
              onClick={onRefresh}
              disabled={isRefreshing}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2 text-xs font-semibold text-white hover:bg-amber-600 transition-colors cursor-pointer disabled:opacity-60"
            >
              <ArrowPathIcon
                className={`h-4 w-4 ${isRefreshing ? "animate-spin" : ""}`}
              />
              {isRefreshing ? t("calculatingBtn") : t("refreshEstimateBtn")}
            </button>
          </div>
        </div>
      )}

      {/* Personal Branded Estimate Card */}
      <article
        className={`rounded-3xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-[#0d1526] p-6 sm:p-8 shadow-sm transition-opacity duration-200 ${
          isStale ? "opacity-55 select-none" : "opacity-100"
        }`}
      >
        {/* Top Personal Identity Bar (visible on screen & A4 print) */}
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 dark:border-gray-800 pb-4">
          <div className="flex items-center gap-3">
            <span
              aria-hidden="true"
              className="inline-grid h-10 w-10 place-items-center rounded-2xl bg-gray-900 dark:bg-primary/20 text-primary font-heading font-extrabold text-sm"
            >
              YM
            </span>
            <div>
              <div className="text-base sm:text-lg font-heading font-bold text-gray-900 dark:text-white">
                {t("brandOwnerName")}
              </div>
              <div className="hidden print:block text-xs text-gray-500">
                {todayFormatted} · elmohamadi.site
              </div>
            </div>
          </div>

          <span
            className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold ${
              result.status === "estimated"
                ? "bg-primary/12 text-primary border border-primary/25"
                : "bg-amber-500/12 text-amber-700 dark:text-amber-300 border border-amber-500/25"
            }`}
          >
            {result.status === "estimated"
              ? t("preliminaryBadge")
              : t("needsScopeBadge")}
          </span>
        </header>

        {result.status === "estimated" ? (
          <div className="pt-5 space-y-5">
            {/* Project Type Heading & Country/Currency Kicker */}
            <div>
              <h2 className="text-xl sm:text-2xl font-heading font-extrabold text-gray-900 dark:text-white tracking-tight">
                {resultHeading}
              </h2>
              <p className="mt-1 text-xs sm:text-sm text-slate-500 dark:text-slate-400">
                {result.marketName} · <bdi dir="ltr">{result.currency}</bdi> ·{" "}
                {t("oneTimeSetupKicker")}
              </p>
            </div>

            {/* Itemized Deliverables Breakdown */}
            <div className="space-y-1">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 pb-1">
                {t("breakdownHeading")}
              </h3>

              <div className="divide-y divide-gray-100 dark:divide-gray-800/90">
                {result.lines.map((line, index) => {
                  const title = resolveLineTitle(line, index);
                  const note = lineNote(line.code);
                  return (
                    <div
                      key={line.code}
                      className="flex items-start justify-between gap-4 py-3.5"
                    >
                      <div className="space-y-0.5">
                        <div className="text-sm sm:text-base font-semibold text-gray-900 dark:text-white">
                          {title}
                        </div>
                        {note && (
                          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                            {note}
                          </p>
                        )}
                      </div>

                      <div className="shrink-0 pt-0.5 text-end">
                        {line.state === "included" ? (
                          <span className="inline-flex items-center rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                            {isBundledScope && index > 0
                              ? t("includedInScopeLabel")
                              : t("includedLabel")}
                          </span>
                        ) : (
                          <bdi
                            dir="ltr"
                            className="font-mono text-sm sm:text-base font-bold text-gray-900 dark:text-white whitespace-nowrap tabular-nums"
                          >
                            {formatLocalCurrency(line.amount, result.currency)}
                          </bdi>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Single Estimated Total Row */}
            <div className="flex items-center justify-between gap-4 rounded-2xl border border-primary/25 bg-primary/10 dark:bg-primary/15 px-5 py-4">
              <strong className="text-base sm:text-lg font-heading font-bold text-gray-900 dark:text-white">
                {t("totalLabel")}
              </strong>
              <bdi
                dir="ltr"
                className="font-mono text-xl sm:text-2xl font-extrabold text-primary whitespace-nowrap tabular-nums"
              >
                {formatLocalCurrency(result.total, result.currency)}
              </bdi>
            </div>

            {/* First-Person Note & Allocation Clarification */}
            <div className="space-y-1.5 text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              <p>{t("resultPersonalNote")}</p>
              {hasAllocatedAddons && (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {t("allocationNote")}
                </p>
              )}
            </div>
          </div>
        ) : (
          /* Needs Scope View — zero fake numbers, shows selected scope clearly + direct contact options */
          <div className="pt-5 space-y-4">
            <div>
              <h2 className="text-xl sm:text-2xl font-heading font-extrabold text-gray-900 dark:text-white">
                {t("needsScopeTitle")}
              </h2>
              <p className="mt-1.5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {t("needsScopeSubtitle")}
              </p>
            </div>

            <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-900/50 p-4 space-y-2 text-xs sm:text-sm">
              <div className="font-semibold text-gray-900 dark:text-white">
                {t("selectedScopeHeading")}
              </div>
              <div className="text-slate-600 dark:text-slate-300">
                {result.marketName} · {typeLabel}
              </div>
              {result.selected.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {result.selected.map((code) => (
                    <span
                      key={code}
                      className="rounded-full bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary"
                    >
                      {catalog.features.find((f) => f.id === code)?.name ??
                        featureName(code)}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* Exclusions */}
        <div className="mt-6 border-t border-gray-100 dark:border-gray-800 pt-4">
          <h3 className="text-xs font-semibold uppercase tracking-wider text-gray-500 dark:text-gray-400 mb-2.5">
            {t("exclusionsTitle")}
          </h3>
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs text-slate-600 dark:text-slate-400">
            {catalog.exclusions.map((item, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-gray-400" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        {/* Primary & Secondary Actions ("اطلب عرض سعر" + "اطلب استشارة") */}
        <div className="no-print mt-6 grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            type="button"
            disabled={isStale}
            onClick={() => handleOpenIntent("quote")}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3.5 text-sm font-bold text-white shadow-sm shadow-primary/25 hover:bg-orange-600 transition-colors cursor-pointer disabled:opacity-50 disabled:pointer-events-none"
          >
            <PaperAirplaneIcon className="h-4 w-4" />
            <span>{t("ctaQuote")}</span>
          </button>

          <button
            type="button"
            onClick={() => handleOpenIntent("consultation")}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 px-5 py-3.5 text-sm font-bold text-gray-900 dark:text-white hover:border-primary/50 hover:text-primary transition-colors cursor-pointer"
          >
            <ChatBubbleLeftRightIcon className="h-4 w-4" />
            <span>{t("ctaConsultation")}</span>
          </button>
        </div>

        {/* WhatsApp Direct Bar with Visible Number & Copy Fallback */}
        <div className="no-print mt-3 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-3">
          <a
            href={buildWhatsAppUrl(whatsappMessage)}
            target="_blank"
            rel="noopener noreferrer"
            data-analytics-redact="true"
            onClick={() => trackEstimatorEvent("whatsapp_click", { locale })}
            className="flex flex-wrap items-center justify-center sm:justify-start gap-2 text-sm font-bold text-emerald-800 dark:text-emerald-300 hover:underline"
          >
            <FaWhatsapp className="h-5 w-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <span>{t("ctaWhatsapp")}</span>
            <bdi dir="ltr" className="font-mono font-semibold text-xs sm:text-sm">
              {CONTACT_WHATSAPP.display}
            </bdi>
            <span aria-hidden="true">↗</span>
          </a>

          <button
            type="button"
            onClick={handleCopyPhone}
            className="inline-flex items-center justify-center rounded-lg border border-emerald-600/25 bg-white/80 dark:bg-gray-900/70 px-3 py-1.5 text-xs font-semibold text-emerald-800 dark:text-emerald-300 hover:bg-white dark:hover:bg-gray-900 transition-colors cursor-pointer shrink-0"
          >
            {copiedPhone ? t("copiedPhoneBtn") : t("copyPhoneBtn")}
          </button>
        </div>

        {/* Smaller Helper Actions: Edit · Save PDF · Copy Summary */}
        <div className="no-print mt-4 flex flex-wrap items-center justify-center gap-4 pt-1 text-xs font-medium text-slate-600 dark:text-slate-400">
          <button
            type="button"
            onClick={onEdit}
            className="inline-flex items-center gap-1 hover:text-primary underline underline-offset-4 cursor-pointer py-1"
          >
            <PencilSquareIcon className="h-3.5 w-3.5" />
            <span>{t("editBtn")}</span>
          </button>

          <button
            type="button"
            disabled={isStale}
            onClick={handlePrint}
            className="inline-flex items-center gap-1 hover:text-primary underline underline-offset-4 cursor-pointer disabled:opacity-40 disabled:pointer-events-none py-1"
          >
            <PrinterIcon className="h-3.5 w-3.5" />
            <span>{t("ctaPrint")}</span>
          </button>

          <button
            type="button"
            disabled={isStale}
            onClick={handleCopyBrief}
            className="inline-flex items-center gap-1 hover:text-primary underline underline-offset-4 cursor-pointer disabled:opacity-40 disabled:pointer-events-none py-1"
          >
            {copiedBrief ? (
              <>
                <ClipboardDocumentCheckIcon className="h-3.5 w-3.5 text-emerald-500" />
                <span className="text-emerald-600 dark:text-emerald-400">
                  {t("copiedBrief")}
                </span>
              </>
            ) : (
              <>
                <ClipboardDocumentIcon className="h-3.5 w-3.5" />
                <span>{t("ctaCopyBrief")}</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1 text-gray-400 hover:text-red-500 underline underline-offset-4 cursor-pointer py-1"
          >
            <span>{t("resetBtn")}</span>
          </button>
        </div>

        {/* Print-only Footer with Youssef's Phone & Domain */}
        <footer className="hidden print:block mt-6 border-t border-gray-300 pt-3 text-xs text-gray-600">
          {t("brandOwnerName")} · WhatsApp{" "}
          <bdi dir="ltr">{CONTACT_WHATSAPP.display}</bdi> · elmohamadi.site
        </footer>
      </article>

      {/* Inline Quote / Consultation Request Panel */}
      {activeIntent && (
        <div ref={contactPanelRef}>
          <EstimatorContactPanel
            key={activeIntent}
            intent={activeIntent}
            scope={scopePayload}
            scopeSummaryText={unifiedSummaryText}
            whatsappMessage={whatsappMessage}
            disabled={activeIntent === "quote" && isStale}
            onClose={() => setActiveIntent(null)}
          />
        </div>
      )}
    </div>
  );
}
