import type { Metadata } from "next";
import { generateSEO } from "@/utils/seo";
import { SITE_CONFIG } from "@/lib/constants";
import { getAboutData } from "@/lib/api/aboutPage";
import { getTranslations } from "next-intl/server";
import AboutClient from "./AboutClientPage";

interface AboutPageProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: AboutPageProps): Promise<Metadata> {
  const { locale } = await params;
  const isAr = locale === "ar";

  const aboutPageTitle = isAr
    ? "نبذة عن يوسف المحمدي | مهندس برمجيات ومطور Full-Stack | The Forge"
    : "About Youssef Elmohamadi | Full-Stack Software Engineer | The Forge";
  const aboutPageDescription = isAr
    ? "تعرّف على يوسف المحمدي، مهندس برمجيات ومطور Full-Stack وخريج علوم حاسب. اطلع على مهاراتي، خبراتي العملية، ومسيرتي الأكاديمية في بناء تطبيقات الويب الحديثة."
    : "Learn more about Youssef Elmohamadi, a Full-Stack Software Engineer and Computer Science graduate. View my skills, professional experience, and academic background.";
  const aboutPageImage = SITE_CONFIG.ogImage;

  return generateSEO({
    title: aboutPageTitle,
    description: aboutPageDescription,
    image: aboutPageImage,
    type: "profile",
    locale,
    asPath: "/about",
    keywords: isAr
      ? [
          "يوسف المحمدي",
          "مهندس برمجيات",
          "مطور Full-Stack",
          "خريج علوم حاسب",
          "React",
          "Next.js",
          ".NET",
          "Laravel",
          "بورتفوليو",
          "مهارات",
          "خبرات",
          "نبذة عني",
        ]
      : [
          "Youssef Elmohamadi",
          "Full-Stack Developer",
          "Software Engineer",
          "Computer Science Graduate",
          "React",
          "Next.js",
          ".NET",
          "Laravel",
          "portfolio",
          "skills",
          "experience",
          "about",
        ],
  });
}

export default async function AboutPage({ params }: AboutPageProps) {
  const { locale } = await params;
  const t = await getTranslations("about");
  let aboutData = null;

  try {
    const response = await getAboutData(locale);
    if (response && response.data) {
      aboutData = response.data;
    }
  } catch (error) {
    console.error("Failed to fetch about data:", error);
  }

  // Handle case where data might be missing (e.g., API error)
  if (!aboutData) {
    return (
      <div className="container max-w-7xl mx-auto py-20 text-center">
        <h2 className="text-2xl font-bold text-red-500">
          {t("failedLoad")}
        </h2>
        <p className="text-gray-500">{t("tryAgain")}</p>
      </div>
    );
  }

  return <AboutClient data={aboutData} />;
}
