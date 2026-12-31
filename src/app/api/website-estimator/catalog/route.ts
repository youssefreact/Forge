export const runtime = "nodejs";

import { NextResponse } from "next/server";

function getApiBase(): string {
  return (
    process.env.ESTIMATOR_API_BASE_URL ||
    process.env.NEXT_PUBLIC_API_URL ||
    "https://khaled67.alwaysdata.net"
  ).replace(/\/+$/, "");
}

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const lang = searchParams.get("lang") || req.headers.get("accept-language") || "en";
    const normalizedLang = lang.toLowerCase().startsWith("ar") ? "ar" : "en";

    const res = await fetch(
      `${getApiBase()}/api/website-estimator/catalog?lang=${encodeURIComponent(normalizedLang)}`,
      {
        method: "GET",
        headers: {
          Accept: "application/json",
          "Accept-Language": normalizedLang,
        },
        signal: AbortSignal.timeout(15000),
        next: { revalidate: 300 },
      }
    );

    const data = await res.json();
    return NextResponse.json(data, {
      status: res.status,
      headers: {
        "Cache-Control": "public, max-age=300",
      },
    });
  } catch (error) {
    console.error("Estimator catalog proxy error:", error);
    return NextResponse.json(
      {
        status: "error",
        code: "backend_unavailable",
        message: "Estimator catalog is temporarily unavailable.",
      },
      { status: 503 }
    );
  }
}
