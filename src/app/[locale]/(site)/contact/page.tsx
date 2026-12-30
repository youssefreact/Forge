import React from "react";
import type { Metadata } from "next";
import ContactClientPage from "./ContactClientPage";
import { generateSEO } from "@/utils/seo";
import { SITE_CONFIG } from "@/lib/constants";

interface ContactPageProps {
  params: Promise<{
    locale: string;
  }>;
}

export async function generateMetadata({ params }: ContactPageProps): Promise<Metadata> {
  const { locale } = await params;
  const isAr = locale === "ar";

  const contactPageTitle = isAr
    ? "تواصل معي | يوسف المحمدي | The Forge"
    : "Contact | Youssef Elmohamadi | Full-Stack Software Engineer | The Forge";
  const contactPageDescription = isAr
    ? "تواصل مع يوسف المحمدي لبحث فرص العمل، التعاون، المشاريع البرمجية، أو الاستشارات التقنية. لنبني شيئاً رائعاً معاً!"
    : "Get in touch with Youssef Elmohamadi for full-stack development, collaborations, projects, or technical inquiries. Let's build something great together!";
  const contactPageImage = SITE_CONFIG.ogImage;

  return generateSEO({
    title: contactPageTitle,
    description: contactPageDescription,
    image: contactPageImage,
    type: "website",
    locale,
    asPath: "/contact",
    keywords: isAr
      ? [
          "يوسف المحمدي",
          "تواصل معي",
          "مهندس برمجيات",
          "مطور Full-Stack",
          "React",
          "Next.js",
          ".NET",
          "Laravel",
          "تعاون برمجي",
          "فريلانس",
          "بورتفوليو",
        ]
      : [
          "Youssef Elmohamadi",
          "contact",
          "Full-Stack Developer",
          "Software Engineer",
          "React",
          "Next.js",
          ".NET",
          "Laravel",
          "collaboration",
          "freelance",
          "portfolio",
        ],
  });
}

export default function Contact() {
  return <ContactClientPage />;
}
