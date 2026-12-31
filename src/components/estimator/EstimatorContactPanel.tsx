"use client";

import React, { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  PaperAirplaneIcon,
  CheckCircleIcon,
  XMarkIcon,
} from "@heroicons/react/24/outline";
import { FaWhatsapp } from "react-icons/fa";
import { CONTACT_WHATSAPP, buildWhatsAppUrl } from "@/lib/constants";
import { trackEstimatorEvent } from "@/utils/estimator-analytics";
import type {
  ContactIntent,
  PackageChoice,
  ProjectTypeId,
  StoreBuild,
} from "@/types/estimator";

export interface ContactScopePayload {
  revision?: string;
  market: string;
  marketName?: string;
  type: ProjectTypeId | "";
  typeName?: string;
  storeBuild: StoreBuild;
  items: string[];
  itemNames?: string[];
  exceptions: string[];
  packageChoice: PackageChoice;
  draftToken: string | null;
}

interface EstimatorContactPanelProps {
  intent: ContactIntent;
  scope?: ContactScopePayload | null;
  scopeSummaryText?: string | null;
  whatsappMessage: string;
  disabled?: boolean;
  onClose: () => void;
}

export default function EstimatorContactPanel({
  intent,
  scope,
  scopeSummaryText,
  whatsappMessage,
  disabled = false,
  onClose,
}: EstimatorContactPanelProps) {
  const t = useTranslations("estimator");
  const locale = useLocale();
  const isAr = locale === "ar";

  const isQuote = intent === "quote";

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [notes, setNotes] = useState("");
  const [attachScope, setAttachScope] = useState(Boolean(scope && scope.market));
  const [status, setStatus] = useState<"idle" | "submitting" | "success" | "error">("idle");
  const [feedback, setFeedback] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string[]>>({});

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (status === "submitting" || (isQuote && disabled)) return;

    setStatus("submitting");
    setFeedback("");
    setFieldErrors({});

    const shouldSendScope = isQuote ? Boolean(scope && scope.market) : attachScope && Boolean(scope && scope.market);

    const defaultMessage = isQuote
      ? isAr
        ? "محتاج عرض سعر نهائي بناءً على اختيارات المشروع المرفقة."
        : "I would like a final quote based on the attached project selections."
      : isAr
        ? "محتاج استشارة لتحديد أنسب طريقة لتنفيذ موقعي."
        : "I would like a consultation to decide the best approach for my website.";

    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          "Accept-Language": locale,
        },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          locale,
          contact_intent: intent,
          message: notes.trim() || defaultMessage,
          ...(shouldSendScope && scope
            ? {
                estimate_scope: {
                  revision: scope.revision,
                  market: scope.market,
                  type: scope.type || "unknown",
                  storeBuild: scope.type === "store" ? scope.storeBuild : "any",
                  items: scope.items,
                  exceptions: scope.exceptions,
                  packageChoice: scope.packageChoice,
                  draftToken: scope.draftToken || undefined,
                },
              }
            : {}),
        }),
      });

      let data: { message?: string; errors?: Record<string, string[]> } = {};
      try {
        data = await res.json();
      } catch {
        data = {};
      }

      if (res.status === 422 && data.errors) {
        setFieldErrors(data.errors);
        setStatus("error");
        setFeedback(
          data.message ||
            (isAr
              ? "يرجى مراجعة الحقول المطلوبة والمحاولة مرة أخرى."
              : "Please check the highlighted fields and try again.")
        );
        return;
      }

      if (res.status === 429) {
        setStatus("error");
        setFeedback(
          isAr
            ? "تم إرسال عدة طلبات في وقت قصير. يرجى الانتظار قليلاً ثم المحاولة مرة أخرى (مدخلاتك محفوظة)."
            : "Too many requests in a short time. Please wait a moment and try again—your inputs are preserved."
        );
        return;
      }

      if (!res.ok) {
        setStatus("error");
        setFeedback(
          data.message ||
            (isAr
              ? "تعذر إرسال الطلب حالياً. مدخلاتك محفوظة، يرجى المحاولة مرة أخرى."
              : "Could not send your request right now. Your inputs are saved—please try again.")
        );
        return;
      }

      setStatus("success");
      setFeedback(isQuote ? t("quoteSuccess") : t("consultSuccess"));
      trackEstimatorEvent(isQuote ? "quote_sent" : "consultation_sent", {
        locale,
        dedupeKey: `${intent}:${Date.now()}`,
      });
    } catch {
      setStatus("error");
      setFeedback(
        isAr
          ? "حدث خطأ في الاتصال بالشبكة. مدخلاتك محفوظة، يمكنك المحاولة مرة أخرى أو التواصل عبر واتساب."
          : "Network connection failed. Your inputs are preserved—you can retry or reach out on WhatsApp."
      );
    }
  };

  return (
    <div
      role="region"
      aria-label={isQuote ? t("quoteModalTitle") : t("consultModalTitle")}
      className="no-print rounded-3xl border border-primary/30 bg-white dark:bg-[#0d1526] p-6 sm:p-7 shadow-sm space-y-4"
    >
      <div className="flex items-start justify-between gap-4">
        <div>
          <h3 className="text-lg sm:text-xl font-heading font-bold text-gray-900 dark:text-white">
            {isQuote ? t("quoteModalTitle") : t("consultModalTitle")}
          </h3>
          <p className="mt-1 text-xs sm:text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
            {isQuote ? t("quoteModalSub") : t("consultModalSub")}
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label={isAr ? "إغلاق" : "Close"}
          className="rounded-lg p-1.5 text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800 hover:text-gray-800 dark:hover:text-gray-200 cursor-pointer"
        >
          <XMarkIcon className="h-5 w-5" />
        </button>
      </div>

      {/* Reviewable attached scope summary */}
      {scopeSummaryText && (isQuote || attachScope) && (
        <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-gray-50/80 dark:bg-gray-900/60 p-3.5 text-xs space-y-1.5">
          <div className="font-semibold text-gray-800 dark:text-gray-200">
            {t("attachedScopeTitle")}
          </div>
          <p className="whitespace-pre-line text-slate-600 dark:text-slate-300 leading-relaxed">
            {scopeSummaryText}
          </p>
        </div>
      )}

      {!isQuote && scope && scope.market && scopeSummaryText && status !== "success" && (
        <label className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
          <input
            type="checkbox"
            checked={attachScope}
            onChange={(e) => setAttachScope(e.target.checked)}
            className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary"
          />
          <span>
            {isAr
              ? "إرفاق اختياراتي الحالية في الحاسبة مع طلب الاستشارة"
              : "Attach my current calculator selections to this consultation request"}
          </span>
        </label>
      )}

      {status === "success" ? (
        <div
          role="status"
          aria-live="polite"
          className="flex items-center gap-3 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-700 dark:text-emerald-300"
        >
          <CheckCircleIcon className="h-5 w-5 shrink-0" />
          <span>{feedback}</span>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor={`estimator-${intent}-name`}
                className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5"
              >
                {t("quoteName")} *
              </label>
              <input
                id={`estimator-${intent}-name`}
                type="text"
                required
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (fieldErrors.name) {
                    setFieldErrors((prev) => ({ ...prev, name: [] }));
                  }
                }}
                className={`w-full rounded-xl border bg-gray-50/50 dark:bg-gray-900/60 px-3.5 py-2.5 text-sm text-gray-900 dark:text-white focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 ${
                  fieldErrors.name?.length
                    ? "border-red-500 dark:border-red-500"
                    : "border-gray-200 dark:border-gray-700"
                }`}
              />
              {fieldErrors.name?.map((err, i) => (
                <p key={i} className="mt-1 text-xs text-red-600 dark:text-red-400">
                  {err}
                </p>
              ))}
            </div>
            <div>
              <label
                htmlFor={`estimator-${intent}-email`}
                className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5"
              >
                {t("quoteEmail")} *
              </label>
              <input
                id={`estimator-${intent}-email`}
                type="email"
                required
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (fieldErrors.email) {
                    setFieldErrors((prev) => ({ ...prev, email: [] }));
                  }
                }}
                className={`w-full rounded-xl border bg-gray-50/50 dark:bg-gray-900/60 px-3.5 py-2.5 text-sm text-gray-900 dark:text-white focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 ${
                  fieldErrors.email?.length
                    ? "border-red-500 dark:border-red-500"
                    : "border-gray-200 dark:border-gray-700"
                }`}
              />
              {fieldErrors.email?.map((err, i) => (
                <p key={i} className="mt-1 text-xs text-red-600 dark:text-red-400">
                  {err}
                </p>
              ))}
            </div>
          </div>

          <div>
            <label
              htmlFor={`estimator-${intent}-notes`}
              className="block text-xs font-semibold text-gray-700 dark:text-gray-300 mb-1.5"
            >
              {isQuote ? t("quoteNotes") : `${t("consultQuestionLabel")} *`}
            </label>
            <textarea
              id={`estimator-${intent}-notes`}
              rows={3}
              required={!isQuote}
              placeholder={!isQuote ? t("consultQuestionPlaceholder") : undefined}
              value={notes}
              onChange={(e) => {
                setNotes(e.target.value);
                if (fieldErrors.message) {
                  setFieldErrors((prev) => ({ ...prev, message: [] }));
                }
              }}
              className={`w-full rounded-xl border bg-gray-50/50 dark:bg-gray-900/60 px-3.5 py-2.5 text-sm text-gray-900 dark:text-white focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 ${
                fieldErrors.message?.length
                  ? "border-red-500 dark:border-red-500"
                  : "border-gray-200 dark:border-gray-700"
              }`}
            />
            {fieldErrors.message?.map((err, i) => (
              <p key={i} className="mt-1 text-xs text-red-600 dark:text-red-400">
                {err}
              </p>
            ))}
          </div>

          {status === "error" && feedback && (
            <p role="alert" className="text-xs text-red-600 dark:text-red-400">
              {feedback}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <a
              href={buildWhatsAppUrl(whatsappMessage)}
              target="_blank"
              rel="noopener noreferrer"
              data-analytics-redact="true"
              onClick={() => trackEstimatorEvent("whatsapp_click", { locale })}
              className="inline-flex items-center gap-2 text-xs font-semibold text-emerald-700 dark:text-emerald-400 hover:underline"
            >
              <FaWhatsapp className="h-4 w-4 shrink-0" />
              <span>{t("ctaWhatsapp")}</span>
              <bdi dir="ltr" className="font-mono">
                {CONTACT_WHATSAPP.display}
              </bdi>
            </a>

            <button
              type="submit"
              disabled={status === "submitting" || (isQuote && disabled)}
              className="inline-flex items-center gap-2 rounded-xl bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-orange-600 transition-colors cursor-pointer disabled:opacity-60"
            >
              <PaperAirplaneIcon className="h-4 w-4" />
              {status === "submitting"
                ? t("quoteSendingBtn")
                : isQuote
                  ? t("quoteSendBtn")
                  : t("consultSendBtn")}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
