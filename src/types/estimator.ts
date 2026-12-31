export type EstimatorLocale = "ar" | "en";

export type ProjectTypeId = "landing" | "company" | "store" | "portal" | "unknown";

export type PackageChoice = "custom" | "ready_made";

export interface HourTriple {
  low: number;
  reference: number;
  high: number;
}

export interface EstimatorMarket {
  code: string;
  name: string;
  nameAr: string;
  nameEn: string;
  currency: string;
  computable: boolean;
  source: "directory_sample" | "guide";
  storeProxy: boolean;
  sampleSize: number | null;
  sourceUrl: string | null;
  note: string | null;
}

export interface EstimatorBase {
  id: "landing" | "company" | "store" | "portal";
  name: string;
  description: string;
  includedSummary: string[];
  included: string[];
  hours: HourTriple;
}

export interface EstimatorFeature {
  id: string;
  group: "content_accounts" | "commerce" | "design_integrations" | string;
  name: string;
  help: string;
  onlyFor: string[] | null;
  hours: HourTriple;
}

export interface EstimatorExceptionOption {
  id: string;
  label: string;
}

export interface EstimatorQuestion {
  id: string;
  field: string;
  label: string;
}

export interface EstimatorCatalog {
  version: string;
  snapshot: string;
  rateCurrency: string;
  locale: EstimatorLocale;
  aiAvailable: boolean;
  sources: {
    web?: string;
    store?: string;
  };
  markets: EstimatorMarket[];
  bases: EstimatorBase[];
  features: EstimatorFeature[];
  exceptions: EstimatorExceptionOption[];
  questions: Record<string, EstimatorQuestion>;
  exclusions: string[];
  assumptions: {
    hoursProvisional: boolean;
    contentByClient: boolean;
    aiImpactOnPrice: boolean;
    marketScope: string;
  };
}

export interface ReasonExplanation {
  code: string;
  message: string;
}

export interface AnalyzeDraft {
  type: ProjectTypeId;
  items: string[];
  review: boolean;
  reviewReasons: string[];
  reviewExplanations: ReasonExplanation[];
  questionIds: string[];
  questions: EstimatorQuestion[];
}

export type AnalyzeResponse =
  | {
      status: "draft";
      requestId: string;
      version: string;
      draftToken: string;
      draft: AnalyzeDraft;
    }
  | {
      status: "fallback_manual";
      code: string;
      requestId: string;
      message: string;
    };

export interface FxInfo {
  available: boolean;
  currency: string;
  reason?: string;
  ratePerUsd?: number;
  convention?: string;
  source?: string;
  snapshotDate?: string;
  amount?: {
    low: number;
    reference: number;
    high: number;
  };
}

export interface EstimatedResult {
  status: "estimated";
  version: string;
  snapshot: string;
  market: string;
  marketName: string;
  localCurrency: string;
  type: string;
  packageChoice: PackageChoice;
  included: string[];
  items: string[];
  hours: HourTriple;
  rateUsd: {
    low: number;
    high: number;
  };
  usd: {
    low: number;
    reference: number;
    high: number;
  };
  fx: FxInfo;
  breakdown: {
    base: {
      id: string;
      name: string;
      hours: HourTriple;
    };
    included: Array<{ id: string; name: string }>;
    addons: Array<{ id: string; name: string; hours: HourTriple }>;
  };
  source: {
    kind: "sample" | "guide";
    storeProxy: boolean;
    snapshot: string;
    sampleSize: number | null;
    url: string;
  };
  exclusions: string[];
}

export interface ManualReviewResult {
  status: "manual_review";
  version: string;
  snapshot: string;
  market: string;
  marketName: string;
  type: string | null;
  packageChoice: PackageChoice;
  included: string[];
  items: string[];
  reasons: ReasonExplanation[];
  reasonCodes: string[];
  exclusions: string[];
}

export type EstimateResponse = EstimatedResult | ManualReviewResult;
