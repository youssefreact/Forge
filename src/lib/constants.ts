// lib/constants.ts
const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://elmohamadi.site"
).replace(/\/+$/, "");

export const CONTACT_WHATSAPP = {
  e164: "+201098337262",
  display: "+20 10 9833 7262",
  waDigits: "201098337262",
  baseUrl: "https://wa.me/201098337262",
} as const;

/**
 * Builds an official wa.me link with international digits only in the path
 * and single-pass encodeURIComponent encoding on the message text.
 */
export function buildWhatsAppUrl(message?: string): string {
  const clean = message?.trim();
  if (!clean) {
    return CONTACT_WHATSAPP.baseUrl;
  }
  return `${CONTACT_WHATSAPP.baseUrl}?text=${encodeURIComponent(clean)}`;
}

export const SITE_CONFIG = {
  name: "Youssef Elmohamadi | The Forge",
  authorNameEn: "Youssef Elmohamadi",
  authorNameAr: "يوسف المحمدي",
  description:
    "Full-Stack Software Engineer & Computer Science graduate. Portfolio, engineering articles, and interactive courses by Youssef Elmohamadi.",
  url: SITE_URL,
  ogImage: `${SITE_URL}/seo/og-cover.png`,
  calculatorOgImageEn: `${SITE_URL}/seo/website-cost-calculator-en.png`,
  calculatorOgImageAr: `${SITE_URL}/seo/website-cost-calculator-ar.png`,
  twitterHandle: "@elmohamadidev",
  locale: "en_EG",
};
