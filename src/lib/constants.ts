// lib/constants.ts
const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://elmohamadi.site"
).replace(/\/+$/, "");

export const SITE_CONFIG = {
  name: "Youssef Elmohamadi | The Forge",
  description: "Full-stack developer portfolio and blog of Youssef Elmohamadi.",
  url: SITE_URL,
  ogImage: `${SITE_URL}/elmohammadi.jpg`,
  twitterHandle: "@elmohamadidev",
  locale: "en_EG",
};