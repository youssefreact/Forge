import React from "react";
import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/routing";
import { generateSEO } from "@/utils/seo";
import { SITE_CONFIG } from "@/lib/constants";
import JsonLd from "../../components/JsonLd";
import EstimatorClient from "@/components/estimator/EstimatorClient";
import EstimatorSeoContent from "@/components/estimator/EstimatorSeoContent";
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
        signal: AbortSignal.timeout(4000),
        next: { revalidate: 300 },
      }
    );
    if (!res.ok) return null;
    const data = await res.json();
    if (
      !data ||
      typeof data.revision !== "string" ||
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

  const ogImage = isAr
    ? SITE_CONFIG.calculatorOgImageAr
    : SITE_CONFIG.calculatorOgImageEn;

  const ogAlt = isAr
    ? "حاسبة تكلفة إنشاء موقع إلكتروني ومتجر أونلاين – يوسف المحمدي"
    : "Website Cost Calculator – Itemized Estimate by Youssef Elmohamadi";

  return generateSEO({
    title: t("seoTitle"),
    exactTitle: true,
    description: t("seoDescription"),
    image: ogImage,
    imageAlt: ogAlt,
    type: "website",
    locale,
    asPath: "/tools/website-cost-calculator",
    keywords: isAr
      ? [
          "حاسبة تكلفة إنشاء موقع إلكتروني",
          "تكلفة إنشاء متجر إلكتروني",
          "كم يكلف تصميم موقع",
          "تطوير مواقع وشركات",
          "يوسف المحمدي",
        ]
      : [
          "website cost calculator",
          "online store cost estimate",
          "business website pricing",
          "custom web development",
          "Youssef Elmohamadi",
        ],
  });
}

export default async function WebsiteCostCalculatorPage({
  params,
}: EstimatorPageProps) {
  const { locale } = await params;
  setRequestLocale(locale);
  const isAr = locale === "ar";

  const [t, initialCatalog] = await Promise.all([
    getTranslations({ locale, namespace: "estimator" }),
    fetchInitialCatalog(locale),
  ]);

  const faqItems = (t.raw("faq") as Array<{ q: string; a: string }>) || [];
  const baseUrl = SITE_CONFIG.url.replace(/\/+$/, "");
  const pageUrl = `${baseUrl}/${locale}/tools/website-cost-calculator`;
  const homeUrl = `${baseUrl}/${locale}`;
  const ogImage = isAr
    ? SITE_CONFIG.calculatorOgImageAr
    : SITE_CONFIG.calculatorOgImageEn;

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Person",
        "@id": `${baseUrl}/#person`,
        name: isAr ? SITE_CONFIG.authorNameAr : SITE_CONFIG.authorNameEn,
        jobTitle: isAr
          ? "مهندس برمجيات ومطور Full-Stack"
          : "Full-Stack Software Engineer",
        url: homeUrl,
        sameAs: [
          "https://github.com/Youssef-elmohamadi",
          "https://linkedin.com/in/el-mohamadi",
          "https://twitter.com/elmohamadidev",
        ],
      },
      {
        "@type": "WebSite",
        "@id": `${homeUrl}#website`,
        url: homeUrl,
        name: isAr ? "يوسف المحمدي | The Forge" : SITE_CONFIG.name,
        inLanguage: locale,
        publisher: { "@id": `${baseUrl}/#person` },
      },
      {
        "@type": "WebPage",
        "@id": `${pageUrl}#webpage`,
        url: pageUrl,
        name: t("title"),
        description: t("seoDescription"),
        inLanguage: locale,
        isPartOf: { "@id": `${homeUrl}#website` },
        author: { "@id": `${baseUrl}/#person` },
        about: { "@id": `${baseUrl}/#person` },
        primaryImageOfPage: {
          "@type": "ImageObject",
          url: ogImage,
          width: 1200,
          height: 630,
        },
        breadcrumb: { "@id": `${pageUrl}#breadcrumb` },
      },
      {
        "@type": "BreadcrumbList",
        "@id": `${pageUrl}#breadcrumb`,
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: t("breadcrumbHome"),
            item: homeUrl,
          },
          {
            "@type": "ListItem",
            position: 2,
            name: t("breadcrumbCurrent"),
            item: pageUrl,
          },
        ],
      },
    ],
  };

  return (
    <div className="min-h-screen pt-16 sm:pt-12 pb-16 px-4 sm:px-6 lg:px-8 max-w-[1360px] mx-auto">
      <JsonLd data={jsonLd} />

      {/* Visible Breadcrumb Trail matching BreadcrumbList JSON-LD */}
      <nav
        aria-label={isAr ? "مسار التنقل" : "Breadcrumb"}
        className="no-print mb-4 text-xs text-slate-500 dark:text-slate-400"
      >
        <ol className="flex flex-wrap items-center gap-1.5">
          <li>
            <Link href="/" className="hover:text-primary transition-colors">
              {t("breadcrumbHome")}
            </Link>
          </li>
          <li aria-hidden="true">{isAr ? "←" : "→"}</li>
          <li aria-current="page" className="font-semibold text-gray-800 dark:text-gray-200">
            {t("breadcrumbCurrent")}
          </li>
        </ol>
      </nav>

      {/* Clean First-Person Page Header (rendered immediately in initial HTML) */}
      <header className="no-print mb-7 sm:mb-8 max-w-3xl space-y-2.5">
        <h1 className="text-2xl sm:text-4xl font-heading font-extrabold tracking-tight text-gray-900 dark:text-white leading-tight">
          {t("title")}
        </h1>
        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
          {t("subtitle")}
        </p>
      </header>

      <EstimatorClient initialCatalog={initialCatalog} />

      {/* Server-rendered Educational Guide, Comparison Table, Internal Links & Practical FAQ */}
      <EstimatorSeoContent
        locale={locale}
        faqTitle={t("faqTitle")}
        faqItems={faqItems}
      />
    </div>
  );
}
