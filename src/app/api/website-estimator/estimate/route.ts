export const runtime = "nodejs";

import { NextResponse } from "next/server";

function getApiBase(): string {
  return (
    process.env.ESTIMATOR_API_BASE_URL ||
    process.env.NEXT_PUBLIC_API_URL ||
    "https://khaled67.alwaysdata.net"
  ).replace(/\/+$/, "");
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const reqLang =
      body?.locale || req.headers.get("accept-language") || "en";
    const normalizedLang = String(reqLang).toLowerCase().startsWith("ar")
      ? "ar"
      : "en";

    const res = await fetch(
      `${getApiBase()}/api/website-estimator/estimate?lang=${encodeURIComponent(normalizedLang)}`,
      {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          "Accept-Language": normalizedLang,
        },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(15000),
        cache: "no-store",
      }
    );

    const data = await res.json();
    return NextResponse.json(data, {
      status: res.status,
      headers: {
        "Cache-Control": "no-store, private",
      },
    });
  } catch (error) {
    console.error("Estimator estimate proxy error:", error);
    return NextResponse.json(
      {
        status: "error",
        code: "backend_unavailable",
        message: "Could not calculate the estimate right now. Please try again.",
      },
      { status: 503, headers: { "Cache-Control": "no-store, private" } }
    );
  }
}
