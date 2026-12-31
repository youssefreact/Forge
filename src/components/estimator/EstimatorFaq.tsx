"use client";

import React from "react";
import { ChevronDownIcon } from "@heroicons/react/24/outline";
import { useTranslations } from "next-intl";

export default function EstimatorFaq() {
  const t = useTranslations("estimator");
  const items = t.raw("faq") as Array<{ q: string; a: string }>;

  if (!Array.isArray(items) || items.length === 0) return null;

  return (
    <section
      aria-labelledby="estimator-faq-heading"
      className="no-print mt-14 pt-10 border-t border-gray-200 dark:border-gray-800"
    >
      <div className="max-w-3xl">
        <h2
          id="estimator-faq-heading"
          className="text-xl sm:text-2xl font-heading font-bold text-gray-900 dark:text-white tracking-tight mb-6"
        >
          {t("faqTitle")}
        </h2>

        <div className="space-y-3">
          {items.map((item, idx) => (
            <details
              key={idx}
              className="group rounded-2xl border border-gray-200 dark:border-gray-800 bg-white/80 dark:bg-[#0c1424]/80 backdrop-blur-md transition-colors open:border-primary/40"
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 text-sm sm:text-base font-semibold text-gray-900 dark:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-2xl">
                <span>{item.q}</span>
                <ChevronDownIcon className="h-4 w-4 shrink-0 text-gray-500 dark:text-gray-400 transition-transform duration-200 group-open:rotate-180 group-open:text-primary" />
              </summary>
              <div className="px-5 pb-4 pt-1 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                {item.a}
              </div>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
