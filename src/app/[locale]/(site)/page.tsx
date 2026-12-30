import type { Metadata } from "next";
import { generateWebsiteSchema } from "@/lib/schema-generator";
import Blogs from "./components/Blogs";
import Hero from "./components/Hero";
import Newsletter from "./components/Newsletter";
import Projects from "./components/Projects";
import { generateSEO } from "@/utils/seo";
import { SITE_CONFIG } from "@/lib/constants";
import { getHomeData, type Profile, type SocialLink, type HomeProject, type HomeArticle } from "@/lib/api/home";
import JsonLd from "./components/JsonLd";

interface HomePageProps {
  params: Promise<{ locale: string }>;
}

export async function generateMetadata({ params }: HomePageProps): Promise<Metadata> {
  const { locale } = await params;
  const isAr = locale === "ar";

  const homePageTitle = isAr
    ? "يوسف المحمدي | مهندس برمجيات ومطور Full-Stack | The Forge"
    : "Youssef Elmohamadi | Full-Stack Software Engineer | The Forge";
  const homePageDescription = isAr
    ? "مرحباً بك في موقع يوسف المحمدي (The Forge)، مهندس برمجيات ومطور Full-Stack وخريج علوم حاسب. استعرض مشاريعي، مقالاتي التقنية، وكورساتي في React و Next.js و .NET و Laravel."
    : "Welcome to The Forge, the portfolio of Youssef Elmohamadi — Full-Stack Software Engineer and Computer Science graduate. Explore my projects, technical articles, and courses on React, Next.js, .NET, and Laravel.";
  const homePageImage = SITE_CONFIG.ogImage;

  return generateSEO({
    title: homePageTitle,
    description: homePageDescription,
    image: homePageImage,
    type: "website",
    locale,
    asPath: "/",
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
          "TypeScript",
          "تطوير الويب",
          "بورتفوليو",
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
          "TypeScript",
          "web development",
          "portfolio",
        ],
  });
}

export default async function Home({ params }: HomePageProps) {
  const { locale } = await params;
  const jsonLD = generateWebsiteSchema(locale);

  let projects: HomeProject[] = [];
  let articles: HomeArticle[] = [];
  let profile: Profile | null = null;
  let socialLinks: SocialLink[] = [];

  try {
    const homeData = await getHomeData(locale);
    profile = homeData.profile ?? null;
    socialLinks = homeData.SocialLink ?? [];
    projects = homeData.Project ?? [];
    articles = homeData.Article ?? [];
  } catch (error) {
    console.error("Failed to fetch home data", error);
  }

  return (
    <>
      <JsonLd data={jsonLD} />
      <Hero profile={profile} socialLinks={socialLinks} />
      <Projects projects={projects} />
      <Blogs articles={articles} />
      <Newsletter />
    </>
  );
}
