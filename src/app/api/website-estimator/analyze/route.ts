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

    const forwardedFor = req.headers.get("x-forwarded-for");

    const res = await fetch(
      `${getApiBase()}/api/website-estimator/analyze?lang=${encodeURIComponent(normalizedLang)}`,
      {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
          "Accept-Language": normalizedLang,
          ...(forwardedFor ? { "X-Forwarded-For": forwardedFor } : {}),
        },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(20000),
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
    console.error("Estimator analyze proxy error:", error);
    return NextResponse.json(
      {
        status: "fallback_manual",
        code: "proxy_error",
        message:
          "Could not reach the analysis service right now. You can continue manually.",
      },
      { status: 200, headers: { "Cache-Control": "no-store, private" } }
    );
  }
}
