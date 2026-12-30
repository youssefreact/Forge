// lib/constants.ts
const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://elmohamadi.site"
).replace(/\/+$/, "");

export const SITE_CONFIG = {
  name: "Youssef Elmohamadi | The Forge",
  description:
    "Full-Stack Software Engineer & Computer Science graduate. Portfolio, engineering articles, and interactive courses by Youssef Elmohamadi.",
  url: SITE_URL,
  ogImage: `${SITE_URL}/seo/og-cover.png`,
  twitterHandle: "@elmohamadidev",
  locale: "en_EG",
};