// next-seo.config.ts
import { DefaultSeoProps } from "next-seo";

const siteUrl = (
  process.env.NEXT_PUBLIC_SITE_URL || "https://elmohamadi.site"
).replace(/\/+$/, "");

const config: DefaultSeoProps = {
  title: "Devfolio | Portfolio Website",
  description:
    "Devfolio is a portfolio website for developers to showcase their projects and skills.",
  canonical: `${siteUrl}/`,
  openGraph: {
    type: "website",
    locale: "en_US",
    url: `${siteUrl}/`,
    siteName: "Devfolio",
    images: [
      {
        url: `${siteUrl}/og-image.png`,
        width: 1200,
        height: 630,
        alt: "Devfolio",
      },
    ],
  },
  twitter: {
    handle: "@yourhandle",
    site: "@yourwebsite",
    cardType: "summary_large_image",
  },
};

export default config;
