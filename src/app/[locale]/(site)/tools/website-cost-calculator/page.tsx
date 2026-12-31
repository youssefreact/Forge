import React from "react";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { generateSEO } from "@/utils/seo";
import { SITE_CONFIG } from "@/lib/constants";
import JsonLd from "../../components/JsonLd";
import EstimatorClient from "@/components/estimator/EstimatorClient";
import EstimatorFaq from "@/components/estimator/EstimatorFaq";
import type { EstimatorCatalog } from "@/types/estimator";

interface EstimatorPageProps {
  params: Promise<{ locale: string }>;
}

export const revalidate = 300;

function getApiBase(): string {
  return (
    process.env.ESTIMATOR_API_BASE_URL ||
    process.env.NEXT_PUBLIC_API_URL ||
    "https://khaled67.alwaysdata.net"
  ).replace(/\/+$/, "");
}

async function fetchInitialCatalog(locale: string): Promise<EstimatorCatalog | null> {
  try {
    const lang = locale === "ar" ? "ar" : "en";
    const res = await fetch(
      `${getApiBase()}/api/website-estimator/catalog?lang=${lang}`,
      {
        headers: {
          Accept: "application/json",
          "Accept-Language": lang,
        },
        signal: AbortSignal.timeout(8000),
        next: { revalidate: 300 },
      }
    );
    if (!res.ok) return null;
    const data = await res.json();
    if (
      !data ||
      data.version !== "local-v3" ||
      !Array.isArray(data.markets) ||
      !Array.isArray(data.bases)
    ) {
      return null;
    }
    return data as EstimatorCatalog;
  } catch {
    return null;
  }
}

export async function generateMetadata({
  params,
}: EstimatorPageProps): Promise<Metadata> {
  const { locale } = await params;
  const isAr = locale === "ar";
  const t = await getTranslations({ locale, namespace: "estimator" });

  return generateSEO({
    title: t("seoTitle"),
    description: t("seoDescription"),
    image: SITE_CONFIG.ogImage,
    type: "website",
    locale,
    asPath: "/tools/website-cost-calculator",
    keywords: isAr
      ? [
          "حاسبة تكلفة المواقع",
          "كم يكلف تصميم موقع",
          "تكلفة متجر إلكتروني",
          "تطوير مواقع مخصصة",
          "يوسف المحمدي",
          "The Forge",
        ]
      : [
          "website cost calculator",
          "custom web development estimate",
          "ecommerce website cost",
          "Youssef Elmohamadi",
          "The Forge",
        ],
  });
}

export default async function WebsiteCostCalculatorPage({
  params,
}: EstimatorPageProps) {
  const { locale } = await params;
  setRequestLocale(locale);

  const [t, initialCatalog] = await Promise.all([
    getTranslations({ locale, namespace: "estimator" }),
    fetchInitialCatalog(locale),
  ]);

  const faqItems = (t.raw("faq") as Array<{ q: string; a: string }>) || [];
  const baseUrl = SITE_CONFIG.url.replace(/\/+$/, "");

  const jsonLd = [
    {
      "@context": "https://schema.org",
      "@type": "WebApplication",
      name: t("title"),
      description: t("seoDescription"),
      url: `${baseUrl}/${locale}/tools/website-cost-calculator`,
      applicationCategory: "BusinessApplication",
      operatingSystem: "Any",
      inLanguage: locale,
      author: {
        "@type": "Person",
        name: locale === "ar" ? "يوسف المحمدي" : "Youssef Elmohamadi",
        url: `${baseUrl}/${locale}`,
      },
    },
    ...(faqItems.length > 0
      ? [
          {
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: faqItems.map((item) => ({
              "@type": "Question",
              name: item.q,
              acceptedAnswer: {
                "@type": "Answer",
                text: item.a,
              },
            })),
          },
        ]
      : []),
  ];

  return (
    <div className="min-h-screen pt-16 sm:pt-12 pb-12 px-4 sm:px-6 lg:px-8 max-w-[1360px] mx-auto">
      <JsonLd data={jsonLd} />

      {/* Compact, Actionable Page Header */}
      <header className="no-print mb-7 sm:mb-9 max-w-3xl space-y-2.5">
        <span className="inline-flex items-center rounded-full border border-primary/25 bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
          {t("badge")}
        </span>
        <h1 className="text-2xl sm:text-4xl font-heading font-extrabold tracking-tight text-gray-900 dark:text-white leading-tight">
          {t("title")}
        </h1>
        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
          {t("subtitle")}
        </p>
      </header>

      <EstimatorClient initialCatalog={initialCatalog} />

      <EstimatorFaq />
    </div>
  );
}
