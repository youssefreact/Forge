"use client";

export type EstimatorAnalyticsEvent =
  | "estimator_start"
  | "estimate_completed"
  | "quote_open"
  | "quote_sent"
  | "consultation_open"
  | "consultation_sent"
  | "whatsapp_click"
  | "pdf_export";

const firedInSession = new Set<string>();

/**
 * Privacy-preserving event tracker for the Website Cost Calculator.
 * Never transmits monetary amounts, project descriptions, visitor names,
 * phone numbers, or WhatsApp message query strings.
 */
export function trackEstimatorEvent(
  event: EstimatorAnalyticsEvent,
  options?: { locale?: string; dedupeKey?: string }
): void {
  if (typeof window === "undefined") return;

  const key = options?.dedupeKey ? `${event}:${options.dedupeKey}` : event;
  if (firedInSession.has(key)) return;

  // Respect explicit analytics opt-out if present
  try {
    const consent = window.localStorage?.getItem("analytics_consent");
    if (consent === "denied" || consent === "false") {
      return;
    }
  } catch {
    // ignore storage access errors
  }

  firedInSession.add(key);

  const safeProps: Record<string, string> = {};
  if (options?.locale === "ar" || options?.locale === "en") {
    safeProps.locale = options.locale;
  }

  const w = window as unknown as {
    gtag?: (cmd: string, name: string, params?: Record<string, string>) => void;
    plausible?: (name: string, opts?: { props?: Record<string, string> }) => void;
    umami?: { track?: (name: string, data?: Record<string, string>) => void };
  };

  try {
    if (typeof w.gtag === "function") {
      w.gtag("event", event, safeProps);
    }
    if (typeof w.plausible === "function") {
      w.plausible(event, { props: safeProps });
    }
    if (w.umami && typeof w.umami.track === "function") {
      w.umami.track(event, safeProps);
    }
  } catch {
    // Never break UX on analytics failure
  }
}
