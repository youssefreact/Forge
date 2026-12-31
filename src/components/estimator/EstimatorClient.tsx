"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/routing";
import {
  SparklesIcon,
  AdjustmentsHorizontalIcon,
  CheckIcon,
  ExclamationCircleIcon,
  ArrowPathIcon,
  ChevronDownIcon,
  GlobeAltIcon,
  ShieldCheckIcon,
  PaperAirplaneIcon,
  PrinterIcon,
  XMarkIcon,
  ArrowDownIcon,
  ExclamationTriangleIcon,
} from "@heroicons/react/24/outline";
import EstimateResultPanel, {
  formatLocalCurrency,
  roundHeadlineEstimate,
} from "./EstimateResultPanel";
import type {
  AnalyzeDraft,
  AnalyzeResponse,
  EstimatorCatalog,
  EstimateResponse,
  PackageChoice,
  ProjectTypeId,
  StoreBuild,
} from "@/types/estimator";

interface EstimatorClientProps {
  initialCatalog: EstimatorCatalog | null;
}

type EntryMode = "describe" | "manual";
type TrackSelection = "custom" | "ready_made" | "help_decide";

export default function EstimatorClient({ initialCatalog }: EstimatorClientProps) {
  const t = useTranslations("estimator");
  const locale = useLocale();
  const isAr = locale === "ar";

  const validInitialCatalog =
    initialCatalog && initialCatalog.version === "local-v3"
      ? initialCatalog
      : null;

  const [catalog, setCatalog] = useState<EstimatorCatalog | null>(validInitialCatalog);
  const [reloadingCatalog, setReloadingCatalog] = useState(!validInitialCatalog);

  useEffect(() => {
    if (validInitialCatalog) return;
    let active = true;
    (async () => {
      try {
        const res = await fetch(`/api/website-estimator/catalog?lang=${locale}`, {
          cache: "no-store",
        });
        if (active && res.ok) {
          const data: EstimatorCatalog = await res.json();
          if (
            data?.version === "local-v3" &&
            Array.isArray(data?.markets) &&
            Array.isArray(data?.bases)
          ) {
            setCatalog(data);
          }
        }
      } finally {
        if (active) setReloadingCatalog(false);
      }
    })();
    return () => {
      active = false;
    };
  }, [validInitialCatalog, locale]);

  // Flow & entry state
  const [entryMode, setEntryMode] = useState<EntryMode>("describe");
  const [market, setMarket] = useState<string>("EG");
  const [track, setTrack] = useState<TrackSelection>("custom");

  // AI description state
  const [description, setDescription] = useState("");
  const [consent, setConsent] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [analyzeError, setAnalyzeError] = useState<string | null>(null);
  const [aiDraft, setAiDraft] = useState<AnalyzeDraft | null>(null);
  const [draftToken, setDraftToken] = useState<string | null>(null);
  const [answeredQuestions, setAnsweredQuestions] = useState<Record<string, string>>({});

  // Editable scope state
  const [projectType, setProjectType] = useState<ProjectTypeId | "">("company");
  const [storeBuild, setStoreBuild] = useState<StoreBuild>("any");
  const [selectedItems, setSelectedItems] = useState<string[]>([]);
  const [exceptions, setExceptions] = useState<string[]>(["none"]);
  const [confirmed, setConfirmed] = useState(false);
  const [typeChangeNotice, setTypeChangeNotice] = useState<string | null>(null);

  // Estimate state
  const [estimating, setEstimating] = useState(false);
  const [estimateError, setEstimateError] = useState<string | null>(null);
  const [result, setResult] = useState<EstimateResponse | null>(null);
  const [isStale, setIsStale] = useState(false);
  const [mobileSummaryOpen, setMobileSummaryOpen] = useState(false);
  const [quoteOpenSignal, setQuoteOpenSignal] = useState(0);
  const [printSignal, setPrintSignal] = useState(0);

  // Race-condition & loop guards
  const analyzeSeqRef = useRef(0);
  const estimateSeqRef = useRef(0);
  const estimateAbortRef = useRef<AbortController | null>(null);
  const versionReloadAttemptedRef = useRef(false);
  const detailsSectionRef = useRef<HTMLDivElement | null>(null);
  const resultSectionRef = useRef<HTMLDivElement | null>(null);

  const markDirty = () => {
    // Cancel any in-flight estimate request when scope changes
    if (estimateAbortRef.current) {
      estimateAbortRef.current.abort();
      estimateAbortRef.current = null;
      setEstimating(false);
    }
    estimateSeqRef.current++;
    if (result) {
      setIsStale(true);
    }
    setEstimateError(null);
  };

  const handleRetryCatalog = async () => {
    setReloadingCatalog(true);
    try {
      const res = await fetch(`/api/website-estimator/catalog?lang=${locale}`, {
        cache: "no-store",
      });
      if (res.ok) {
        const data: EstimatorCatalog = await res.json();
        if (
          data?.version === "local-v3" &&
          Array.isArray(data?.markets) &&
          Array.isArray(data?.bases)
        ) {
          setCatalog(data);
        }
      }
    } finally {
      setReloadingCatalog(false);
    }
  };

  // Offline / catalog unavailable state
  if (!catalog) {
    if (reloadingCatalog) {
      return (
        <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white/90 dark:bg-[#0c1424]/90 p-8 max-w-3xl space-y-4 animate-pulse">
          <div className="h-5 w-48 rounded bg-gray-200 dark:bg-gray-800" />
          <div className="h-11 w-full rounded-xl bg-gray-200 dark:bg-gray-800" />
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="h-24 rounded-xl bg-gray-200 dark:bg-gray-800" />
            <div className="h-24 rounded-xl bg-gray-200 dark:bg-gray-800" />
            <div className="h-24 rounded-xl bg-gray-200 dark:bg-gray-800" />
          </div>
        </div>
      );
    }

    return (
      <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white/90 dark:bg-[#0c1424]/90 p-6 sm:p-8 text-center space-y-4 max-w-2xl mx-auto">
        <ExclamationCircleIcon className="h-10 w-10 text-amber-500 mx-auto" />
        <h2 className="text-xl font-heading font-bold text-gray-900 dark:text-white">
          {t("offlineTitle")}
        </h2>
        <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
          {t("offlineBody")}
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={handleRetryCatalog}
            disabled={reloadingCatalog}
            className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-bold text-white hover:bg-primary/90 disabled:opacity-60 cursor-pointer"
          >
            <ArrowPathIcon className={`h-4 w-4 ${reloadingCatalog ? "animate-spin" : ""}`} />
            <span>{t("retryBtn")}</span>
          </button>
          <Link
            href="/contact"
            className="inline-flex items-center gap-2 rounded-xl border border-gray-300 dark:border-gray-700 px-5 py-2.5 text-sm font-semibold text-gray-800 dark:text-gray-200 hover:border-primary hover:text-primary"
          >
            {t("contactDirectBtn")}
          </Link>
        </div>
      </div>
    );
  }

  const currentBase = catalog.bases.find((b) => b.id === projectType) ?? null;
  const includedIds = useMemo(() => currentBase?.included ?? [], [currentBase]);
  const selectedMarketObj = catalog.markets.find((m) => m.code === market) ?? null;

  const currentMilestone: 1 | 2 | 3 = result && !isStale ? 3 : projectType || entryMode === "manual" ? 2 : 1;

  const handleSelectProjectType = (nextType: ProjectTypeId) => {
    const nextBase = catalog.bases.find((b) => b.id === nextType);
    const nextIncluded = nextBase?.included ?? [];

    const removedNames: string[] = [];
    const compatibleItems = selectedItems.filter((itemId) => {
      if (nextIncluded.includes(itemId)) return false;
      const feat = catalog.features.find((f) => f.id === itemId);
      if (feat?.onlyFor && !feat.onlyFor.includes(nextType)) {
        removedNames.push(feat.name);
        return false;
      }
      return true;
    });

    setProjectType(nextType);
    if (nextType !== "store") {
      setStoreBuild("any");
    }
    setSelectedItems(compatibleItems);
    setTypeChangeNotice(
      removedNames.length > 0 ? `${t("typeChangeWarning")} ${removedNames.join(", ")}` : null
    );
    markDirty();
  };

  const handleToggleFeature = (featureId: string) => {
    if (includedIds.includes(featureId)) return;
    const feat = catalog.features.find((f) => f.id === featureId);
    if (feat?.onlyFor && (!projectType || !feat.onlyFor.includes(projectType))) return;

    setSelectedItems((prev) =>
      prev.includes(featureId) ? prev.filter((id) => id !== featureId) : [...prev, featureId]
    );
    markDirty();
  };

  const handleToggleException = (exceptionId: string) => {
    if (exceptionId === "none") {
      setExceptions(["none"]);
      markDirty();
      return;
    }

    setExceptions((prev) => {
      const withoutNone = prev.filter((id) => id !== "none");
      const next = withoutNone.includes(exceptionId)
        ? withoutNone.filter((id) => id !== exceptionId)
        : [...withoutNone, exceptionId];
      return next.length === 0 ? ["none"] : next;
    });
    markDirty();
  };

  const handleDescriptionChange = (val: string) => {
    setDescription(val);
    // Invalidate old AI draft when description changes
    if (aiDraft || draftToken) {
      setAiDraft(null);
      setDraftToken(null);
      setAnsweredQuestions({});
    }
    setAnalyzeError(null);
  };

  const handleAnalyze = async () => {
    const trimmed = description.trim();
    if (trimmed.length < 5) {
      setAnalyzeError(
        isAr ? "اكتب وصفاً مختصراً لا يقل عن ٥ أحرف قبل التحليل." : "Enter at least 5 characters before analyzing."
      );
      return;
    }
    if (!consent) {
      setAnalyzeError(
        isAr ? "يلزم تفعيل مربع الموافقة قبل إرسال الوصف للتحليل." : "Please check the consent box before analyzing."
      );
      return;
    }

    const seq = ++analyzeSeqRef.current;
    setAnalyzing(true);
    setAnalyzeError(null);

    try {
      const res = await fetch("/api/website-estimator/analyze", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          "Accept-Language": locale,
        },
        body: JSON.stringify({
          description: trimmed,
          locale,
          consent: true,
        }),
      });

      const data: AnalyzeResponse & { message?: string; errors?: Record<string, string[]> } =
        await res.json();

      // Ignore stale async response
      if (seq !== analyzeSeqRef.current) return;

      if (res.status === 422 && data.errors) {
        const firstErr = Object.values(data.errors).flat()[0];
        setAnalyzeError(firstErr || data.message || "Validation error");
        return;
      }

      if (data.status === "fallback_manual") {
        setAnalyzeError(data.message);
        setEntryMode("manual");
        return;
      }

      if (data.status === "draft") {
        setAiDraft(data.draft);
        setDraftToken(data.draftToken);
        setAnsweredQuestions({});
        if (data.draft.type && data.draft.type !== "unknown") {
          setProjectType(data.draft.type);
          if (data.draft.type !== "store") {
            setStoreBuild("any");
          }
        } else {
          setProjectType("unknown");
          setStoreBuild("any");
        }
        setSelectedItems(data.draft.items || []);
        const draftExceptions = (data.draft.reviewReasons || []).filter((r) =>
          catalog.exceptions.some((e) => e.id === r)
        );
        setExceptions(draftExceptions.length > 0 ? draftExceptions : ["none"]);
        setConfirmed(false);
        markDirty();
        detailsSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    } catch {
      if (seq !== analyzeSeqRef.current) return;
      setAnalyzeError(
        isAr
          ? "تعذر الاتصال بخدمة التحليل حالياً. احتفظنا بوصفك وتقدر تختار التفاصيل يدوياً."
          : "Could not reach the analysis service. Your description is preserved—continue manually."
      );
      setEntryMode("manual");
    } finally {
      if (seq === analyzeSeqRef.current) {
        setAnalyzing(false);
      }
    }
  };

  const handleAnswerQuestion = (questionId: string, field: string, answer: string) => {
    setAnsweredQuestions((prev) => ({ ...prev, [questionId]: answer }));

    if (field === "type") {
      handleSelectProjectType(answer as ProjectTypeId);
    } else if (field === "packageChoice") {
      setTrack(answer === "ready_made" ? "ready_made" : "custom");
      markDirty();
    } else if (field.startsWith("feature:")) {
      const featId = field.replace("feature:", "");
      if (answer === "yes") {
        if (!includedIds.includes(featId) && !selectedItems.includes(featId)) {
          const feat = catalog.features.find((f) => f.id === featId);
          if (!feat?.onlyFor || (projectType && feat.onlyFor.includes(projectType))) {
            setSelectedItems((prev) => [...prev, featId]);
          }
        }
      } else {
        setSelectedItems((prev) => prev.filter((id) => id !== featId));
      }
      markDirty();
    } else if (field === "exceptions") {
      if (answer === "yes") {
        handleToggleException("other");
      } else {
        setExceptions(["none"]);
        markDirty();
      }
    }
  };

  const handleCalculate = async () => {
    if (!confirmed) {
      setEstimateError(
        isAr ? "من فضلك فعّل مربع التأكيد بعد مراجعة النطاق." : "Please confirm your scope before calculating."
      );
      return;
    }

    const seq = ++estimateSeqRef.current;
    if (estimateAbortRef.current) {
      estimateAbortRef.current.abort();
    }
    const controller = new AbortController();
    estimateAbortRef.current = controller;

    setEstimating(true);
    setEstimateError(null);

    const packageChoice: PackageChoice = track === "ready_made" ? "ready_made" : "custom";

    try {
      const res = await fetch("/api/website-estimator/estimate", {
        method: "POST",
        signal: controller.signal,
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          "Accept-Language": locale,
        },
        body: JSON.stringify({
          version: catalog.version,
          locale,
          market,
          packageChoice,
          type: projectType || "unknown",
          storeBuild: projectType === "store" ? storeBuild : "any",
          items: selectedItems,
          exceptions,
          confirmed: true,
          draftToken: draftToken || undefined,
        }),
      });

      const data = await res.json();
      if (seq !== estimateSeqRef.current) return;

      if (res.status === 409 && (data.code === "version_mismatch" || data.code === "draft_token_invalid")) {
        setEstimateError(data.message);
        if (data.code === "draft_token_invalid") {
          setDraftToken(null);
        }
        if (!versionReloadAttemptedRef.current) {
          versionReloadAttemptedRef.current = true;
          await handleRetryCatalog();
        }
        setConfirmed(false);
        return;
      }
      versionReloadAttemptedRef.current = false;

      if (!res.ok) {
        const firstErr = data?.errors ? Object.values(data.errors).flat()[0] : null;
        setEstimateError(
          (typeof firstErr === "string" ? firstErr : null) ||
            data?.message ||
            (isAr ? "تعذر حساب التقدير حالياً." : "Could not calculate the estimate right now.")
        );
        return;
      }

      setResult(data as EstimateResponse);
      setIsStale(false);
      setTimeout(() => {
        resultSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
      }, 60);
    } catch {
      if (seq !== estimateSeqRef.current) return;
      setEstimateError(
        isAr ? "تعذر الاتصال بالسيرفر لحساب التقدير. جرّب مرة أخرى." : "Network error while calculating estimate. Please retry."
      );
    } finally {
      if (seq === estimateSeqRef.current) {
        setEstimating(false);
      }
    }
  };

  const handleReset = () => {
    analyzeSeqRef.current++;
    estimateSeqRef.current++;
    setDescription("");
    setConsent(false);
    setAiDraft(null);
    setDraftToken(null);
    setAnsweredQuestions({});
    setAnalyzeError(null);
    setProjectType("company");
    setStoreBuild("any");
    setSelectedItems([]);
    setExceptions(["none"]);
    setTrack("custom");
    setConfirmed(false);
    setTypeChangeNotice(null);
    setEstimateError(null);
    setResult(null);
    setIsStale(false);
  };

  const groupedFeatures = useMemo(() => {
    return [
      {
        key: "content_accounts",
        title: t("groupContent"),
        items: catalog.features.filter((f) => f.group === "content_accounts"),
      },
      {
        key: "commerce",
        title: t("groupCommerce"),
        items: catalog.features.filter((f) => f.group === "commerce"),
      },
      {
        key: "design_integrations",
        title: t("groupDesign"),
        items: catalog.features.filter((f) => f.group === "design_integrations"),
      },
    ];
  }, [catalog.features, t]);

  const effectivePackageChoice: PackageChoice = track === "ready_made" ? "ready_made" : "custom";

  return (
    <div className="space-y-8">
      {/* 3-Step Milestone Bar */}
      <nav aria-label="Progress" className="no-print">
        <ol className="flex items-center gap-2 sm:gap-4 text-xs sm:text-sm font-medium">
          {[
            { num: 1, label: t("stepProject") },
            { num: 2, label: t("stepDetails") },
            { num: 3, label: t("stepEstimate") },
          ].map((step, i) => {
            const active = currentMilestone === step.num;
            const done = currentMilestone > step.num;
            return (
              <li key={step.num} className="flex items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 border transition-colors ${
                    active
                      ? "border-primary bg-primary/15 text-primary font-bold"
                      : done
                        ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                        : "border-gray-200 dark:border-gray-800 text-gray-500 dark:text-gray-400"
                  }`}
                >
                  {done && <CheckIcon className="h-3.5 w-3.5" />}
                  <span>{step.label}</span>
                </span>
                {i < 2 && <span className="text-gray-300 dark:text-gray-700" aria-hidden="true">/</span>}
              </li>
            );
          })}
        </ol>
      </nav>

      {/* Main Responsive Grid: Form + Quiet Sticky Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Main Column */}
        <div className="lg:col-span-8 space-y-6 min-w-0">
          {/* Card 1: Market, Delivery Track & Entry Path */}
          <section className="no-print rounded-2xl sm:rounded-3xl border border-gray-200 dark:border-gray-800 bg-white/90 dark:bg-[#0c1424]/90 backdrop-blur-md p-5 sm:p-7 shadow-sm space-y-6">
            {/* Market Selector */}
            <div className="space-y-2">
              <label
                htmlFor="estimator-market"
                className="flex items-center gap-2 text-sm font-semibold text-gray-900 dark:text-white"
              >
                <GlobeAltIcon className="h-4 w-4 text-primary shrink-0" />
                <span>{t("marketLabel")}</span>
              </label>
              <select
                id="estimator-market"
                value={market}
                onChange={(e) => {
                  setMarket(e.target.value);
                  markDirty();
                }}
                className="w-full rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 px-4 py-3 text-sm font-medium text-gray-900 dark:text-white focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none"
              >
                {catalog.markets.map((m) => (
                  <option key={m.code} value={m.code}>
                    {m.name} ({m.currency}){!m.computable ? (isAr ? " — مراجعة يدوية" : " — Manual review") : ""}
                  </option>
                ))}
                <option value="OTHER">{t("marketOther")}</option>
              </select>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t("marketHint")}
              </p>
            </div>

            {/* Delivery Track: Custom vs Ready-Made vs Help Me Decide */}
            <fieldset className="space-y-2.5">
              <legend className="text-sm font-semibold text-gray-900 dark:text-white">
                {t("trackLabel")}
              </legend>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {[
                  { id: "custom" as const, title: t("trackCustom"), desc: t("trackCustomDesc") },
                  { id: "ready_made" as const, title: t("trackPackage"), desc: t("trackPackageDesc") },
                  { id: "help_decide" as const, title: t("trackHelp"), desc: t("trackHelpDesc") },
                ].map((opt) => {
                  const selected = track === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setTrack(opt.id);
                        markDirty();
                      }}
                      className={`text-start rounded-xl border p-3.5 transition-all cursor-pointer ${
                        selected
                          ? "border-primary bg-primary/10 ring-1 ring-primary/40"
                          : "border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/40 hover:border-gray-300 dark:hover:border-gray-700"
                      }`}
                    >
                      <div className="text-sm font-bold text-gray-900 dark:text-white">{opt.title}</div>
                      <div className="text-xs text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                        {opt.desc}
                      </div>
                    </button>
                  );
                })}
              </div>

              {track === "help_decide" && (
                <div className="rounded-xl border border-primary/25 bg-primary/5 p-4 text-xs sm:text-sm space-y-3">
                  <div className="font-bold text-gray-900 dark:text-white">{t("helpDecideTitle")}</div>
                  <p className="text-slate-700 dark:text-slate-300">{t("helpDecideCustom")}</p>
                  <p className="text-slate-700 dark:text-slate-300">{t("helpDecidePackage")}</p>
                  <div className="flex flex-wrap gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setTrack("custom");
                        markDirty();
                      }}
                      className="rounded-lg bg-primary px-3.5 py-2 text-xs font-bold text-white hover:bg-primary/90 cursor-pointer"
                    >
                      {t("helpDecideCtaCustom")}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setTrack("ready_made");
                        markDirty();
                      }}
                      className="rounded-lg border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 px-3.5 py-2 text-xs font-semibold text-gray-800 dark:text-gray-200 hover:border-primary cursor-pointer"
                    >
                      {t("helpDecideCtaPackage")}
                    </button>
                  </div>
                </div>
              )}
            </fieldset>

            {/* Entry Mode Switcher: Describe vs Manual */}
            <div className="space-y-4 pt-2 border-t border-gray-100 dark:border-gray-800">
              <div
                role="tablist"
                aria-label={isAr ? "طريقة الإدخال" : "Input mode"}
                className="inline-flex w-full sm:w-auto rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-100/80 dark:bg-gray-900 p-1"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={entryMode === "describe"}
                  onClick={() => setEntryMode("describe")}
                  className={`flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                    entryMode === "describe"
                      ? "bg-white dark:bg-[#0c1424] text-primary shadow-xs"
                      : "text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"
                  }`}
                >
                  <SparklesIcon className="h-4 w-4" />
                  <span>{t("tabDescribe")}</span>
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={entryMode === "manual"}
                  onClick={() => setEntryMode("manual")}
                  className={`flex-1 sm:flex-initial inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                    entryMode === "manual"
                      ? "bg-white dark:bg-[#0c1424] text-primary shadow-xs"
                      : "text-gray-600 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"
                  }`}
                >
                  <AdjustmentsHorizontalIcon className="h-4 w-4" />
                  <span>{t("tabManual")}</span>
                </button>
              </div>

              {entryMode === "describe" && (
                <div className="space-y-3">
                  {!catalog.aiAvailable && (
                    <div className="rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900/60 px-4 py-3 text-xs text-slate-600 dark:text-slate-300">
                      {t("aiUnavailableNote")}
                    </div>
                  )}

                  <div>
                    <label
                      htmlFor="estimator-description"
                      className="block text-sm font-semibold text-gray-900 dark:text-white mb-1.5"
                    >
                      {t("descriptionLabel")}
                    </label>
                    <textarea
                      id="estimator-description"
                      rows={4}
                      maxLength={2500}
                      value={description}
                      onChange={(e) => handleDescriptionChange(e.target.value)}
                      placeholder={t("descriptionPlaceholder")}
                      className="w-full rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 px-4 py-3 text-sm text-gray-900 dark:text-white placeholder:text-gray-400 focus:border-primary focus:ring-2 focus:ring-primary/20 outline-none"
                    />
                    <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-xs text-gray-500 dark:text-gray-400">
                      <span>{t("examplesLabel")}</span>
                      <span className="font-mono" dir="ltr">
                        {description.trim().length} / 2500
                      </span>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {[t("example1"), t("example2")].map((ex, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => handleDescriptionChange(ex)}
                          className="text-start rounded-xl border border-gray-200 dark:border-gray-700 bg-gray-50 dark:bg-gray-800/70 px-3 py-1.5 text-xs text-gray-700 dark:text-gray-200 hover:border-primary/50 hover:text-primary transition-colors cursor-pointer"
                        >
                          {ex}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Explicit Consent Checkbox */}
                  <label className="flex items-start gap-2.5 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={consent}
                      onChange={(e) => {
                        setConsent(e.target.checked);
                        setAnalyzeError(null);
                      }}
                      className="mt-0.5 h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary"
                    />
                    <span>{t("consentLabel")}</span>
                  </label>

                  {analyzeError && (
                    <div
                      role="alert"
                      className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-xs text-amber-800 dark:text-amber-200"
                    >
                      {analyzeError}
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={handleAnalyze}
                      disabled={analyzing || !catalog.aiAvailable}
                      className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-bold text-white shadow-md shadow-primary/20 hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-all cursor-pointer"
                    >
                      <SparklesIcon className="h-4 w-4" />
                      <span>{analyzing ? t("analyzingBtn") : t("analyzeBtn")}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setEntryMode("manual");
                        detailsSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
                      }}
                      className="text-xs sm:text-sm font-semibold text-gray-600 dark:text-gray-300 hover:text-primary underline-offset-4 hover:underline cursor-pointer"
                    >
                      {t("nextDetailsBtn")}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </section>

          {/* AI Draft Review Banner + Interactive Questions */}
          {aiDraft && (
            <section
              aria-label={t("draftHeading")}
              className="no-print rounded-2xl border border-primary/35 bg-primary/5 p-5 sm:p-6 space-y-4"
            >
              <div>
                <h2 className="text-base sm:text-lg font-heading font-bold text-gray-900 dark:text-white">
                  {t("draftHeading")}
                </h2>
                <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-0.5">
                  {t("draftSub")}
                </p>
              </div>

              {aiDraft.reviewExplanations.length > 0 && (
                <ul className="space-y-1.5 text-xs text-amber-800 dark:text-amber-200">
                  {aiDraft.reviewExplanations.map((r) => (
                    <li key={r.code} className="rounded-lg bg-amber-500/10 px-3 py-2">
                      {r.message}
                    </li>
                  ))}
                </ul>
              )}

              {aiDraft.questions.length > 0 && (
                <div className="space-y-3 pt-2 border-t border-primary/15">
                  <div className="text-xs font-bold uppercase tracking-wider text-primary">
                    {t("questionsHeading")}
                  </div>
                  {aiDraft.questions.map((q) => {
                    const currentAnswer = answeredQuestions[q.id];
                    return (
                      <div
                        key={q.id}
                        className="rounded-xl border border-gray-200 dark:border-gray-800 bg-white dark:bg-[#0c1424] p-3.5 space-y-2.5"
                      >
                        <div className="text-sm font-medium text-gray-900 dark:text-white">
                          {q.label}
                        </div>
                        {q.field === "type" ? (
                          <div className="flex flex-wrap gap-2">
                            {catalog.bases.map((b) => (
                              <button
                                key={b.id}
                                type="button"
                                onClick={() => handleAnswerQuestion(q.id, q.field, b.id)}
                                className={`rounded-lg border px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                                  currentAnswer === b.id
                                    ? "border-primary bg-primary text-white"
                                    : "border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-200 hover:border-primary"
                                }`}
                              >
                                {b.name}
                              </button>
                            ))}
                          </div>
                        ) : q.field === "packageChoice" ? (
                          <div className="flex flex-wrap gap-2">
                            {[
                              { val: "custom", label: t("trackCustom") },
                              { val: "ready_made", label: t("trackPackage") },
                            ].map((opt) => (
                              <button
                                key={opt.val}
                                type="button"
                                onClick={() => handleAnswerQuestion(q.id, q.field, opt.val)}
                                className={`rounded-lg border px-3 py-1.5 text-xs font-semibold cursor-pointer ${
                                  currentAnswer === opt.val
                                    ? "border-primary bg-primary text-white"
                                    : "border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-200 hover:border-primary"
                                }`}
                              >
                                {opt.label}
                              </button>
                            ))}
                          </div>
                        ) : (
                          <div className="flex items-center gap-2">
                            {[
                              { val: "yes", label: t("yes") },
                              { val: "no", label: t("no") },
                            ].map((opt) => (
                              <button
                                key={opt.val}
                                type="button"
                                onClick={() => handleAnswerQuestion(q.id, q.field, opt.val)}
                                className={`rounded-lg border px-4 py-1.5 text-xs font-semibold cursor-pointer ${
                                  currentAnswer === opt.val
                                    ? "border-primary bg-primary text-white"
                                    : "border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-200 hover:border-primary"
                                }`}
                              >
                                {opt.label}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {/* Card 2: Project Type, Included Scope, Grouped Features & Exceptions */}
          <div
            ref={detailsSectionRef}
            className="no-print space-y-6"
          >
            {/* Project Type Selector */}
            <section className="rounded-2xl sm:rounded-3xl border border-gray-200 dark:border-gray-800 bg-white/90 dark:bg-[#0c1424]/90 backdrop-blur-md p-5 sm:p-7 shadow-sm space-y-4">
              <h2 className="text-base sm:text-lg font-heading font-bold text-gray-900 dark:text-white">
                {t("projectTypeHeading")}
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                {catalog.bases.map((base) => {
                  const selected = projectType === base.id;
                  return (
                    <button
                      key={base.id}
                      type="button"
                      onClick={() => handleSelectProjectType(base.id)}
                      aria-pressed={selected}
                      className={`text-start rounded-2xl border p-4 transition-all cursor-pointer flex flex-col justify-between gap-3 ${
                        selected
                          ? "border-primary bg-primary/8 ring-1 ring-primary/40"
                          : "border-gray-200 dark:border-gray-800 bg-gray-50/40 dark:bg-gray-900/40 hover:border-gray-300 dark:hover:border-gray-700"
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-heading font-bold text-sm sm:text-base text-gray-900 dark:text-white">
                            {base.name}
                          </span>
                          {selected && (
                            <span className="rounded-full bg-primary p-1 text-white">
                              <CheckIcon className="h-3 w-3" />
                            </span>
                          )}
                        </div>
                        <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                          {base.description}
                        </p>
                      </div>

                      <ul className="space-y-1 border-t border-gray-200/70 dark:border-gray-800 pt-2.5 text-[11px] text-slate-600 dark:text-slate-300">
                        {base.includedSummary.map((line, i) => (
                          <li key={i} className="flex items-start gap-1.5">
                            <CheckIcon className="h-3.5 w-3.5 text-primary shrink-0 mt-0.5" />
                            <span>{line}</span>
                          </li>
                        ))}
                      </ul>
                    </button>
                  );
                })}
              </div>

              {typeChangeNotice && (
                <div
                  role="status"
                  className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-800 dark:text-amber-200"
                >
                  {typeChangeNotice}
                </div>
              )}

              {/* Store-Only Build Method Filter (any / platform / bespoke) */}
              {projectType === "store" && catalog.storeBuilds?.length > 0 && (
                <fieldset className="pt-4 border-t border-gray-100 dark:border-gray-800 space-y-2.5">
                  <legend className="text-sm font-semibold text-gray-900 dark:text-white">
                    {t("storeBuildLabel")}
                  </legend>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {t("storeBuildHint")}
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {catalog.storeBuilds.map((opt) => {
                      const active = storeBuild === opt.id;
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => {
                            setStoreBuild(opt.id);
                            markDirty();
                          }}
                          aria-pressed={active}
                          className={`text-start rounded-xl border p-3 transition-all cursor-pointer ${
                            active
                              ? "border-primary bg-primary/10 ring-1 ring-primary/40"
                              : "border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-800/40 hover:border-gray-300 dark:hover:border-gray-700"
                          }`}
                        >
                          <div className="text-xs sm:text-sm font-bold text-gray-900 dark:text-white">
                            {opt.label}
                          </div>
                          <div className="text-[11px] text-slate-600 dark:text-slate-400 mt-1 leading-relaxed">
                            {opt.help}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </fieldset>
              )}
            </section>

            {/* Grouped Add-on Features (only shown for Custom track) */}
            {effectivePackageChoice === "custom" && (
              <section className="rounded-2xl sm:rounded-3xl border border-gray-200 dark:border-gray-800 bg-white/90 dark:bg-[#0c1424]/90 backdrop-blur-md p-5 sm:p-7 shadow-sm space-y-6">
                <h2 className="text-base sm:text-lg font-heading font-bold text-gray-900 dark:text-white">
                  {t("featuresHeading")}
                </h2>

                {groupedFeatures.map((group) => (
                  <fieldset key={group.key} className="space-y-3">
                    <legend className="text-xs font-bold uppercase tracking-wider text-primary">
                      {group.title}
                    </legend>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {group.items.map((feat) => {
                        const isIncluded = includedIds.includes(feat.id);
                        const isIncompatible =
                          Boolean(feat.onlyFor) &&
                          (!projectType || !feat.onlyFor?.includes(projectType));
                        const isChecked = isIncluded || selectedItems.includes(feat.id);

                        return (
                          <label
                            key={feat.id}
                            className={`flex items-start gap-3 rounded-xl border p-3.5 transition-all ${
                              isIncluded
                                ? "border-emerald-500/35 bg-emerald-500/5 cursor-default"
                                : isIncompatible
                                  ? "border-gray-200/70 dark:border-gray-800/60 bg-gray-50/40 dark:bg-gray-900/20 opacity-60 cursor-not-allowed"
                                  : isChecked
                                    ? "border-primary bg-primary/8 cursor-pointer"
                                    : "border-gray-200 dark:border-gray-800 hover:border-gray-300 dark:hover:border-gray-700 cursor-pointer"
                            }`}
                          >
                            <input
                              type="checkbox"
                              checked={isChecked}
                              disabled={isIncluded || isIncompatible}
                              onChange={() => handleToggleFeature(feat.id)}
                              className="mt-0.5 h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary shrink-0"
                            />
                            <div className="min-w-0 flex-1 space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-sm font-semibold text-gray-900 dark:text-white">
                                  {feat.name}
                                </span>
                                {isIncluded && (
                                  <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-bold text-emerald-600 dark:text-emerald-400">
                                    {t("includedBadge")}
                                  </span>
                                )}
                              </div>
                              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                                {isIncompatible ? t("storeOnlyNote") : feat.help}
                              </p>
                            </div>
                          </label>
                        );
                      })}
                    </div>
                  </fieldset>
                ))}
              </section>
            )}

            {/* Exceptional Scope Checklist (asked on BOTH paths) */}
            <section className="rounded-2xl sm:rounded-3xl border border-gray-200 dark:border-gray-800 bg-white/90 dark:bg-[#0c1424]/90 backdrop-blur-md p-5 sm:p-7 shadow-sm space-y-4">
              <div>
                <h2 className="text-base sm:text-lg font-heading font-bold text-gray-900 dark:text-white">
                  {t("exceptionsHeading")}
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-400 mt-1">
                  {t("exceptionsSub")}
                </p>
              </div>

              <div className="space-y-2">
                <label
                  className={`flex items-start gap-3 rounded-xl border p-3.5 cursor-pointer transition-colors ${
                    exceptions.includes("none")
                      ? "border-emerald-500/40 bg-emerald-500/5"
                      : "border-gray-200 dark:border-gray-800 hover:border-gray-300 dark:hover:border-gray-700"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={exceptions.includes("none")}
                    onChange={() => handleToggleException("none")}
                    className="mt-0.5 h-4 w-4 rounded border-gray-300 text-emerald-600 focus:ring-emerald-500 shrink-0"
                  />
                  <span className="text-sm font-semibold text-gray-900 dark:text-white">
                    {t("exceptionsNone")}
                  </span>
                </label>

                {catalog.exceptions.map((exc) => {
                  const checked = exceptions.includes(exc.id);
                  return (
                    <label
                      key={exc.id}
                      className={`flex items-start gap-3 rounded-xl border p-3.5 cursor-pointer transition-colors ${
                        checked
                          ? "border-amber-500/50 bg-amber-500/10"
                          : "border-gray-200 dark:border-gray-800 hover:border-gray-300 dark:hover:border-gray-700"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => handleToggleException(exc.id)}
                        className="mt-0.5 h-4 w-4 rounded border-gray-300 text-amber-500 focus:ring-amber-500 shrink-0"
                      />
                      <span className="text-xs sm:text-sm text-gray-800 dark:text-gray-200">
                        {exc.label}
                      </span>
                    </label>
                  );
                })}
              </div>

              {/* Explicit Confirmation & Calculate CTA */}
              <div className="pt-4 border-t border-gray-100 dark:border-gray-800 space-y-4">
                <label className="flex items-start gap-2.5 text-xs sm:text-sm text-gray-800 dark:text-gray-200 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={confirmed}
                    onChange={(e) => {
                      setConfirmed(e.target.checked);
                      setEstimateError(null);
                    }}
                    className="mt-0.5 h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary shrink-0"
                  />
                  <span>{t("confirmLabel")}</span>
                </label>

                {estimateError && (
                  <div
                    role="alert"
                    className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-xs text-red-600 dark:text-red-300"
                  >
                    {estimateError}
                  </div>
                )}

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={handleCalculate}
                    disabled={estimating || !confirmed}
                    className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-6 py-3 text-sm font-bold text-white shadow-lg shadow-primary/20 hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-all cursor-pointer"
                  >
                    <ShieldCheckIcon className="h-4 w-4" />
                    <span>
                      {estimating
                        ? t("calculatingBtn")
                        : isStale
                          ? t("refreshEstimateBtn")
                          : t("calculateBtn")}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={handleReset}
                    className="rounded-xl px-4 py-3 text-xs sm:text-sm font-medium text-gray-500 hover:text-red-500 transition-colors cursor-pointer"
                  >
                    {t("resetBtn")}
                  </button>
                </div>
              </div>
            </section>
          </div>

          {/* Card 3: Server Estimate / Manual Review Result */}
          {result && (
            <div ref={resultSectionRef} className="pt-2">
              <EstimateResultPanel
                catalog={catalog}
                result={result}
                isStale={isStale}
                isRefreshing={estimating}
                quoteOpenSignal={quoteOpenSignal}
                printSignal={printSignal}
                selectedScope={{
                  market,
                  type: projectType,
                  storeBuild: projectType === "store" ? storeBuild : "any",
                  items: selectedItems,
                  exceptions,
                  packageChoice: effectivePackageChoice,
                  draftToken,
                }}
                onRefresh={handleCalculate}
                onEdit={() =>
                  detailsSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })
                }
                onReset={handleReset}
              />
            </div>
          )}
        </div>

        {/* Sticky Scope & Action Command Center (Desktop) + Collapsible on Mobile */}
        <aside className="no-print lg:col-span-4 lg:sticky lg:top-8 space-y-4">
          <div className="rounded-2xl sm:rounded-3xl border border-gray-200 dark:border-gray-800 bg-white/95 dark:bg-[#0c1424]/95 backdrop-blur-xl p-5 shadow-md shadow-black/[0.03] dark:shadow-black/25">
            {/* Header + Live Status Pill */}
            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => setMobileSummaryOpen((o) => !o)}
                className="flex flex-1 items-center justify-between lg:cursor-default text-start"
              >
                <div className="flex items-center gap-2">
                  <h2 className="text-sm sm:text-base font-heading font-bold text-gray-900 dark:text-white">
                    {t("summaryTitle")}
                  </h2>
                  {result && !isStale ? (
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold ${
                        result.status === "estimated"
                          ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                          : "bg-amber-500/15 text-amber-600 dark:text-amber-400"
                      }`}
                    >
                      <span
                        className={`h-1.5 w-1.5 rounded-full ${
                          result.status === "estimated" ? "bg-emerald-500" : "bg-amber-500"
                        }`}
                      />
                      {result.status === "estimated"
                        ? isAr
                          ? "جاهز"
                          : "Ready"
                        : isAr
                          ? "مراجعة"
                          : "Review"}
                    </span>
                  ) : isStale ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold text-amber-600 dark:text-amber-400">
                      {isAr ? "يحتاج تحديث" : "Outdated"}
                    </span>
                  ) : null}
                </div>
                <ChevronDownIcon
                  className={`h-4 w-4 text-gray-500 lg:hidden transition-transform ${
                    mobileSummaryOpen ? "rotate-180" : ""
                  }`}
                />
              </button>
            </div>

            <div className={`${mobileSummaryOpen ? "block" : "hidden lg:block"} mt-4 space-y-3.5 text-xs`}>
              {/* Live Verified Result Preview (when fresh) */}
              {result && !isStale && result.status === "estimated" && (
                <div className="rounded-2xl border border-primary/25 bg-gradient-to-br from-primary/10 via-primary/5 to-transparent p-4 space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] font-semibold text-primary">
                    <span>
                      {result.basis === "hybrid"
                        ? t("priceTagEstimated")
                        : result.basis === "general_context"
                          ? t("priceTagContext")
                          : t("priceTagPublished")}
                    </span>
                    <span className="font-mono text-[10px] opacity-80">{result.version}</span>
                  </div>
                  <div
                    className={`font-mono text-xl font-extrabold tracking-tight text-gray-900 dark:text-white ${
                      isAr ? "text-right" : "text-left"
                    }`}
                  >
                    {result.basis === "hybrid" && (
                      <span className="text-xs font-sans font-semibold text-slate-500 dark:text-slate-400 me-1.5">
                        {t("approxPrefix")}
                      </span>
                    )}
                    <bdi dir="ltr">
                      {formatLocalCurrency(
                        result.basis === "hybrid"
                          ? roundHeadlineEstimate(result.estimate)
                          : result.estimate,
                        result.currency
                      )}
                    </bdi>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-600 dark:text-slate-300 gap-2">
                    {result.interval === "inclusion_scenarios" &&
                    result.low !== null &&
                    result.high !== null ? (
                      <bdi dir="ltr" className="font-mono text-primary font-semibold">
                        {formatLocalCurrency(result.low, result.currency)} –{" "}
                        {formatLocalCurrency(result.high, result.currency)}
                      </bdi>
                    ) : result.median !== null ? (
                      <span>
                        {isAr ? "الوسيط:" : "Median:"}{" "}
                        <bdi dir="ltr" className="font-mono font-bold text-primary">
                          {formatLocalCurrency(result.median, result.currency)}
                        </bdi>
                      </span>
                    ) : (
                      <span className="text-gray-500 dark:text-gray-400">
                        {result.basis === "general_context"
                          ? isAr
                            ? "للمقارنة العامة فقط"
                            : "General context only"
                          : isAr
                            ? "عينة محدودة"
                            : "Limited sample"}
                      </span>
                    )}
                    <span className="text-gray-500 dark:text-gray-400 shrink-0">
                      {isAr
                        ? `${result.matchedN}/${result.sampleN} عروض`
                        : `${result.matchedN}/${result.sampleN} offers`}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      resultSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" })
                    }
                    className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-primary hover:underline cursor-pointer"
                  >
                    <ArrowDownIcon className="h-3 w-3" />
                    <span>
                      {result.basis === "hybrid"
                        ? t("howCalculatedBtn")
                        : isAr
                          ? "اعرض المصادر والمنهجية"
                          : "Jump to sources & details"}
                    </span>
                  </button>
                </div>
              )}

              {result && !isStale && result.status === "manual_review" && (
                <div className="rounded-2xl border border-amber-500/35 bg-amber-500/10 p-3.5 space-y-1">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-amber-700 dark:text-amber-300">
                    <ExclamationTriangleIcon className="h-4 w-4 shrink-0" />
                    <span>{isAr ? "يتطلب مراجعة يدوية" : "Manual review required"}</span>
                  </div>
                  <p className="text-[11px] text-amber-800/90 dark:text-amber-200/90 leading-relaxed">
                    {isAr
                      ? `تم رصد ${result.reasons.length} سبب يحتاج تقييم شخصي بدل تقدير تلقائي.`
                      : `${result.reasons.length} item(s) flagged for personal scoping instead of an automated estimate.`}
                  </p>
                </div>
              )}

              {/* Compact Scope Details */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-gray-100 dark:border-gray-800">
                  <span className="text-gray-500 dark:text-gray-400">{isAr ? "السوق" : "Market"}</span>
                  <span className="font-semibold text-gray-900 dark:text-white">
                    {selectedMarketObj ? `${selectedMarketObj.name} (${selectedMarketObj.currency})` : t("marketOther")}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2 pb-2 border-b border-gray-100 dark:border-gray-800">
                  <span className="text-gray-500 dark:text-gray-400">{isAr ? "المسار" : "Track"}</span>
                  <span className="font-semibold text-gray-900 dark:text-white">
                    {track === "ready_made" ? t("trackPackage") : t("trackCustom")}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2 pb-2 border-b border-gray-100 dark:border-gray-800">
                  <span className="text-gray-500 dark:text-gray-400">{isAr ? "نوع المشروع" : "Project type"}</span>
                  <span className="font-semibold text-gray-900 dark:text-white text-end">
                    {currentBase ? currentBase.name : isAr ? "غير محدد" : "Unspecified"}
                  </span>
                </div>

                {includedIds.length > 0 && (
                  <div className="space-y-1.5 pb-2 border-b border-gray-100 dark:border-gray-800">
                    <div className="text-gray-500 dark:text-gray-400">{t("includedInBase")}</div>
                    <div className="flex flex-wrap gap-1.5">
                      {includedIds.map((id) => {
                        const f = catalog.features.find((x) => x.id === id);
                        return (
                          <span
                            key={id}
                            className="inline-flex items-center gap-1 rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-600 dark:text-emerald-400"
                          >
                            <CheckIcon className="h-3 w-3" />
                            <span>{f?.name ?? id}</span>
                          </span>
                        );
                      })}
                    </div>
                  </div>
                )}

                {selectedItems.length > 0 && (
                  <div className="space-y-1.5 pb-2 border-b border-gray-100 dark:border-gray-800">
                    <div className="text-gray-500 dark:text-gray-400">{t("featuresHeading")}</div>
                    <div className="flex flex-wrap gap-1.5">
                      {selectedItems.map((id) => {
                        const f = catalog.features.find((x) => x.id === id);
                        return (
                          <span
                            key={id}
                            className="inline-flex items-center gap-1 rounded-full bg-primary/10 ps-2.5 pe-1.5 py-0.5 text-[11px] font-medium text-primary"
                          >
                            <span>{f?.name ?? id}</span>
                            <button
                              type="button"
                              onClick={() => handleToggleFeature(id)}
                              aria-label={isAr ? `إزالة ${f?.name ?? id}` : `Remove ${f?.name ?? id}`}
                              className="rounded-full p-0.5 hover:bg-primary/20 transition-colors cursor-pointer"
                            >
                              <XMarkIcon className="h-3 w-3" />
                            </button>
                          </span>
                        );
                      })}
                    </div>
                  </div>
                )}

                {!exceptions.includes("none") && exceptions.length > 0 && (
                  <div className="rounded-xl bg-amber-500/10 border border-amber-500/20 px-3 py-2 text-[11px] text-amber-700 dark:text-amber-300">
                    {isAr
                      ? `تم تحديد ${exceptions.length} متطلبات استثنائية (مراجعة يدوية)`
                      : `${exceptions.length} exceptional item(s) flagged (manual review)`}
                  </div>
                )}
              </div>

              {/* Sticky Action Dock */}
              <div className="pt-3 border-t border-gray-200/80 dark:border-gray-800 space-y-2.5">
                {!result || isStale ? (
                  <>
                    <label className="flex items-start gap-2 rounded-xl border border-gray-200 dark:border-gray-800 bg-gray-50/70 dark:bg-gray-900/50 p-2.5 text-[11px] text-gray-700 dark:text-gray-300 cursor-pointer hover:border-primary/40 transition-colors">
                      <input
                        type="checkbox"
                        checked={confirmed}
                        onChange={(e) => {
                          setConfirmed(e.target.checked);
                          setEstimateError(null);
                        }}
                        className="mt-0.5 h-3.5 w-3.5 rounded border-gray-300 text-primary focus:ring-primary shrink-0"
                      />
                      <span className="leading-relaxed">
                        {isAr
                          ? "راجعت النطاق والسوق وموافق على حساب التقدير"
                          : "I reviewed the scope & market to calculate"}
                      </span>
                    </label>

                    <button
                      type="button"
                      onClick={handleCalculate}
                      disabled={estimating || !confirmed}
                      className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-bold text-white shadow-lg shadow-primary/25 hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-all cursor-pointer"
                    >
                      {isStale ? (
                        <ArrowPathIcon className={`h-4 w-4 ${estimating ? "animate-spin" : ""}`} />
                      ) : (
                        <ShieldCheckIcon className="h-4 w-4" />
                      )}
                      <span>
                        {estimating
                          ? t("calculatingBtn")
                          : isStale
                            ? t("refreshEstimateBtn")
                            : t("calculateBtn")}
                      </span>
                    </button>

                    {estimateError && (
                      <p role="alert" className="text-[11px] text-red-500 leading-relaxed">
                        {estimateError}
                      </p>
                    )}

                    <button
                      type="button"
                      onClick={handleReset}
                      className="w-full rounded-xl py-2 text-xs font-medium text-gray-500 hover:text-red-500 hover:bg-red-500/5 transition-colors cursor-pointer"
                    >
                      {t("resetBtn")}
                    </button>
                  </>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => setQuoteOpenSignal((n) => n + 1)}
                      className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-4 py-3 text-sm font-bold text-white shadow-lg shadow-primary/25 hover:bg-primary/90 transition-all cursor-pointer"
                    >
                      <PaperAirplaneIcon className="h-4 w-4" />
                      <span>{t("ctaQuote")}</span>
                    </button>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setPrintSignal((n) => n + 1)}
                        className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-gray-300 dark:border-gray-700 bg-white dark:bg-gray-900 px-3 py-2.5 text-xs font-semibold text-gray-800 dark:text-gray-200 hover:border-primary hover:text-primary transition-colors cursor-pointer"
                      >
                        <PrinterIcon className="h-3.5 w-3.5" />
                        <span>{isAr ? "حفظ PDF" : "Save PDF"}</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleReset}
                        className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-gray-200 dark:border-gray-800 px-3 py-2.5 text-xs font-medium text-gray-600 dark:text-gray-400 hover:border-red-500/40 hover:text-red-500 transition-colors cursor-pointer"
                      >
                        <ArrowPathIcon className="h-3.5 w-3.5" />
                        <span>{t("resetBtn")}</span>
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
