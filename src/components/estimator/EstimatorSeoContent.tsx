import React from "react";
import { Link } from "@/i18n/routing";
import { ChevronDownIcon } from "@heroicons/react/24/outline";
import EstimatorPresetButton from "./EstimatorPresetButton";

interface EstimatorSeoContentProps {
  locale: string;
  faqTitle: string;
  faqItems: Array<{ q: string; a: string }>;
}

export default function EstimatorSeoContent({
  locale,
  faqTitle,
  faqItems,
}: EstimatorSeoContentProps) {
  const isAr = locale === "ar";

  return (
    <div className="no-print mt-16 space-y-14 border-t border-gray-200 dark:border-gray-800 pt-12">
      {/* Section 1: How much does a website cost? + Non-submitting example presets */}
      <section aria-labelledby="guide-cost-factors" className="space-y-5 max-w-4xl">
        <h2
          id="guide-cost-factors"
          className="text-xl sm:text-2xl font-heading font-bold text-gray-900 dark:text-white tracking-tight"
        >
          {isAr
            ? "كم يكلف إنشاء موقع إلكتروني؟"
            : "How much does it cost to build a website?"}
        </h2>
        <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
          {isAr
            ? "تعتمد تكلفة إنشاء الموقع على هدف المشروع الفعلي وحجم التنفيذ المطلوب: نوع الموقع، عدد قوالب الصفحات، دعم لغتين مع ضبط اتجاه الواجهة RTL/LTR، مستوى التخصيص البصري، والتكاملات الخارجية مثل بوابات الدفع أو شركات الشحن أو لوحات إدارة المحتوى. يمكنك تجربة أحد الأمثلة التالية لتعبئة الاختيارات في الحاسبة ومراجعتها قبل الضغط على حساب التكلفة:"
            : "Website implementation cost depends on your actual scope: the website type, page templates, bilingual RTL/LTR support, custom visual design, and integrations such as payment gateways, shipping carriers, or a CMS. You can load one of the common scopes below into the calculator to inspect or customize before calculating:"}
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-1">
          <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white/80 dark:bg-[#0c1424]/80 p-5 flex flex-col justify-between">
            <div className="space-y-1.5">
              <h3 className="text-base font-heading font-bold text-gray-900 dark:text-white">
                {isAr ? "صفحة هبوط لخدمة أو حملة" : "Campaign or Service Landing Page"}
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                {isAr
                  ? "صفحة واحدة سريعة ومتجاوبة تركز على عرض القيمة واستقبال طلبات التواصل بلغة واحدة أو لغتين."
                  : "A focused, fast-loading responsive single page built around conversions and direct inquiries in one or two languages."}
              </p>
            </div>
            <div>
              <EstimatorPresetButton
                label={isAr ? "تعبئة مثال صفحة هبوط" : "Load landing page example"}
                preset={{ type: "landing", items: ["bilingual"] }}
              />
            </div>
          </div>

          <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white/80 dark:bg-[#0c1424]/80 p-5 flex flex-col justify-between">
            <div className="space-y-1.5">
              <h3 className="text-base font-heading font-bold text-gray-900 dark:text-white">
                {isAr ? "موقع شركة بلغتين وإدارة محتوى" : "Bilingual Company Site with CMS"}
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                {isAr
                  ? "حتى ٥ صفحات تعريفية بالعربية والإنجليزية مع إمكانية تعديل النصوص والصور وتصميم يعكس هوية شركتك."
                  : "Up to 5 responsive company pages in Arabic and English with editable page content and custom brand styling."}
              </p>
            </div>
            <div>
              <EstimatorPresetButton
                label={isAr ? "تعبئة مثال موقع شركة" : "Load company site example"}
                preset={{ type: "company", items: ["cms", "bilingual", "design"] }}
              />
            </div>
          </div>

          <div className="rounded-2xl border border-gray-200 dark:border-gray-800 bg-white/80 dark:bg-[#0c1424]/80 p-5 flex flex-col justify-between">
            <div className="space-y-1.5">
              <h3 className="text-base font-heading font-bold text-gray-900 dark:text-white">
                {isAr ? "متجر إلكتروني بدفع وشحن" : "Online Store with Payment & Shipping"}
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                {isAr
                  ? "كتالوج منتجات وسلة وطلبات ولوحة إدارة أساسية مشمولة، مع ربط بوابة دفع وشركة شحن ودعم لغتين."
                  : "Product catalog, cart, order management, and basic admin included, paired with hosted checkout, one shipping carrier, and two languages."}
              </p>
            </div>
            <div>
              <EstimatorPresetButton
                label={isAr ? "تعبئة مثال متجر إلكتروني" : "Load online store example"}
                preset={{
                  type: "store",
                  items: ["payment", "shipping", "bilingual"],
                  storeBuild: "any",
                }}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: Company Website vs Online Store vs Landing Page */}
      <section aria-labelledby="guide-comparison" className="space-y-4 max-w-4xl">
        <h2
          id="guide-comparison"
          className="text-xl sm:text-2xl font-heading font-bold text-gray-900 dark:text-white tracking-tight"
        >
          {isAr
            ? "موقع شركة ولا متجر إلكتروني ولا صفحة هبوط؟"
            : "Company website, online store, or landing page?"}
        </h2>

        <div className="overflow-x-auto rounded-2xl border border-gray-200 dark:border-gray-800 bg-white/80 dark:bg-[#0c1424]/80">
          <table className="w-full text-start text-xs sm:text-sm">
            <thead className="border-b border-gray-200 dark:border-gray-800 bg-gray-50/80 dark:bg-gray-900/60 text-gray-900 dark:text-white">
              <tr>
                <th className="px-4 py-3 text-start font-bold">
                  {isAr ? "النوع" : "Website Type"}
                </th>
                <th className="px-4 py-3 text-start font-bold">
                  {isAr ? "الهدف الأنسب" : "Best Fit For"}
                </th>
                <th className="px-4 py-3 text-start font-bold">
                  {isAr ? "ما يشمله الأساس" : "Core Deliverables"}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 dark:divide-gray-800 text-slate-600 dark:text-slate-300">
              <tr>
                <td className="px-4 py-3 font-semibold text-gray-900 dark:text-white">
                  {isAr ? "صفحة هبوط" : "Landing Page"}
                </td>
                <td className="px-4 py-3">
                  {isAr
                    ? "إطلاق خدمة محددة أو اختبار عرض تسويقي بسرعة"
                    : "Launching a single offer, product, or marketing campaign"}
                </td>
                <td className="px-4 py-3">
                  {isAr
                    ? "صفحة واحدة متجاوبة، نموذج تواصل، ورفع أولي"
                    : "One responsive page, inquiry form, and initial deployment"}
                </td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-semibold text-gray-900 dark:text-white">
                  {isAr ? "موقع شركة" : "Company Website"}
                </td>
                <td className="px-4 py-3">
                  {isAr
                    ? "بناء حضور رسمي وعرض الخدمات والأعمال واستقبال العملاء"
                    : "Establishing brand credibility, services, portfolio, and lead capture"}
                </td>
                <td className="px-4 py-3">
                  {isAr
                    ? "حتى ٥ صفحات متجاوبة، تهيئة SEO أساسية، ونموذج تواصل"
                    : "Up to 5 responsive pages, foundational SEO structure, and contact flow"}
                </td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-semibold text-gray-900 dark:text-white">
                  {isAr ? "متجر إلكتروني" : "Online Store"}
                </td>
                <td className="px-4 py-3">
                  {isAr
                    ? "بيع منتجات أونلاين وإدارة الطلبات والشحن والدفع"
                    : "Selling products online with cart, checkout, and order tracking"}
                </td>
                <td className="px-4 py-3">
                  {isAr
                    ? "كتالوج منتجات، سلة شراء، طلبات، ولوحة إدارة أساسية مشمولة"
                    : "Product catalog, cart, order flow, and basic store admin included"}
                </td>
              </tr>
              <tr>
                <td className="px-4 py-3 font-semibold text-gray-900 dark:text-white">
                  {isAr ? "بوابة عملاء / نظام مخصص" : "Customer Portal / Web App"}
                </td>
                <td className="px-4 py-3">
                  {isAr
                    ? "أنظمة بصلاحيات متعددة أو اشتراكات أو مسارات عمل خاصة"
                    : "Multi-role workflows, dashboards, subscriptions, or custom SaaS logic"}
                </td>
                <td className="px-4 py-3">
                  {isAr
                    ? "تحتاج دراسة نطاق مخصصة قبل تحديد التكلفة لضمان الدقة"
                    : "Scoped individually after reviewing workflows and architecture"}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* Section 3: What is included vs excluded + Real internal links */}
      <section aria-labelledby="guide-inclusions" className="space-y-4 max-w-4xl">
        <h2
          id="guide-inclusions"
          className="text-xl sm:text-2xl font-heading font-bold text-gray-900 dark:text-white tracking-tight"
        >
          {isAr ? "ما الذي يشمله تقدير التنفيذ؟" : "What does the implementation estimate include?"}
        </h2>

        <div className="space-y-3 text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">
          <p>
            {isAr
              ? "يركز التقدير المبدئي في الحاسبة على تكلفة التأسيس البرمجي والتصميمي للموقع لمرة واحدة. من المهم التفرقة بين تكلفة البناء نفسها والمصاريف التشغيلية المتكررة مثل حجز اسم النطاق (Domain) والاستضافة السنوية أو الشهرية، وبين تكلفة ربط بوابة الدفع أونلاين وعمولة البنك أو المزوّد على كل عملية بيع، وكذلك بين تطوير دعم اللغتين (RTL/LTR) وكتابة المحتوى أو ترجمته التي يوفّرها العميل."
              : "The preliminary estimate covers the one-time design and engineering work required to build and launch your website. That is distinct from recurring operational bills (domain registration and hosting renewals), distinct from payment gateway transaction percentages or actual carrier shipping rates, and distinct from writing or translating marketing copy (you supply the translated text while I engineer full RTL/LTR support)."}
          </p>
          <p>
            {isAr ? (
              <>
                أبني المواقع والتطبيقات بهندسة نظيفة وأداء سريع باستخدام تقنيات حديثة مثل Next.js وReact وLaravel و.NET. يمكنك تصفح نماذج حقيقية من أعمالي المنشورة في صفحة{" "}
                <Link href="/projects" className="font-semibold text-primary hover:underline">
                  المشاريع
                </Link>
                ، أو التعرف أكثر على خلفيتي التقنية في صفحة{" "}
                <Link href="/about" className="font-semibold text-primary hover:underline">
                  نبذة عني
                </Link>
                ، أو{" "}
                <Link href="/contact" className="font-semibold text-primary hover:underline">
                  التواصل معي مباشرة
                </Link>{" "}
                لمناقشة تفاصيل مشروعك.
              </>
            ) : (
              <>
                I engineer websites and full-stack web applications with clean architecture and fast user experience using Next.js, React, Laravel, and .NET. You can explore real examples of my published work on the{" "}
                <Link href="/projects" className="font-semibold text-primary hover:underline">
                  Projects
                </Link>{" "}
                page, read more about my technical background on the{" "}
                <Link href="/about" className="font-semibold text-primary hover:underline">
                  About
                </Link>{" "}
                page, or{" "}
                <Link href="/contact" className="font-semibold text-primary hover:underline">
                  contact me directly
                </Link>{" "}
                to discuss your requirements.
              </>
            )}
          </p>
        </div>
      </section>

      {/* Section 4: Server-rendered keyboard-accessible HTML <details> FAQ */}
      {faqItems.length > 0 && (
        <section aria-labelledby="estimator-faq-heading" className="max-w-4xl">
          <h2
            id="estimator-faq-heading"
            className="text-xl sm:text-2xl font-heading font-bold text-gray-900 dark:text-white tracking-tight mb-5"
          >
            {faqTitle}
          </h2>

          <div className="space-y-3">
            {faqItems.map((item, idx) => (
              <details
                key={idx}
                className="group rounded-2xl border border-gray-200 dark:border-gray-800 bg-white/80 dark:bg-[#0c1424]/80 transition-colors open:border-primary/40"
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
        </section>
      )}
    </div>
  );
}
