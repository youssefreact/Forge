export type EstimatorLocale = "ar" | "en";

export type ProjectTypeId = "landing" | "company" | "store" | "portal" | "unknown";

export type PackageChoice = "custom" | "ready_made";

export type StoreBuild = "any" | "platform" | "bespoke";

export type EstimateBasis =
  | "category"
  | "documented_subset"
  | "hybrid"
  | "limited_sample"
  | "general_context"
  | "manual_review";

export type EstimateInterval = "middle_half" | "inclusion_scenarios" | "none";

export type PriceTag = "published" | "estimated" | "context" | null;

export type FeeBasis = "local" | "ratio" | "effort" | "included";

export interface OfferSource {
  id: string;
  url: string;
  storeBuild: string | null;
}

export interface FeeBreakdownItem {
  id: string;
  amount: number;
  basis: FeeBasis;
  sources: number;
  unknownCount: number;
  sampleN: number;
}

export interface EstimatorMarket {
  code: string;
  name: string;
  nameAr: string;
  nameEn: string;
  currency: string;
  computable: boolean;
  offerCounts: {
    landing: number;
    company: number;
    store: number;
  };
}

export interface EstimatorBase {
  id: "landing" | "company" | "store" | "portal";
  name: string;
  description: string;
  includedSummary: string[];
  included: string[];
  manualReviewOnly?: boolean;
}

export interface EstimatorFeature {
  id: string;
  group: "content_accounts" | "commerce" | "design_integrations" | string;
  name: string;
  help: string;
  onlyFor: string[] | null;
}

export interface EstimatorStoreBuildOption {
  id: StoreBuild;
  label: string;
  help: string;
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
  locale: EstimatorLocale;
  aiAvailable: boolean;
  markets: EstimatorMarket[];
  bases: EstimatorBase[];
  features: EstimatorFeature[];
  storeBuilds: EstimatorStoreBuildOption[];
  exceptions: EstimatorExceptionOption[];
  questions: Record<string, EstimatorQuestion>;
  exclusions: string[];
  methodology: {
    unit: string;
    population: string;
    documentedMeaning: string;
    snapshot: string;
  };
  assumptions: {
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

export interface LocalV3EstimatedResult {
  status: "estimated";
  basis: "category" | "documented_subset" | "hybrid" | "limited_sample" | "general_context";
  priceTag: "published" | "estimated" | "context";
  version: string;
  snapshot: string;
  requestId: string;
  market: string;
  marketName: string;
  currency: string;
  type: string;
  storeBuild: StoreBuild;
  packageChoice: PackageChoice;
  included: string[];
  items: string[];
  sampleN: number;
  matchedN: number;
  baseMean: number;
  unpricedBuild: boolean;
  estimate: number;
  median: number | null;
  interval: EstimateInterval;
  low: number | null;
  high: number | null;
  unknown: Record<string, number>;
  feeBreakdown: FeeBreakdownItem[];
  sources: OfferSource[];
  methodology: {
    unit: string;
    population: string;
    documentedMeaning: string;
    snapshot: string;
  };
  exclusions: string[];
  disclaimer: string;
}

export interface ManualReviewResult {
  status: "manual_review";
  basis: "manual_review";
  priceTag: null;
  version: string;
  snapshot: string;
  requestId: string;
  market: string;
  marketName: string;
  currency: string | null;
  type: string | null;
  storeBuild: StoreBuild;
  packageChoice: PackageChoice;
  included: string[];
  items: string[];
  sampleN: null;
  matchedN: null;
  baseMean: null;
  unpricedBuild: boolean;
  estimate: null;
  median: null;
  interval: "none";
  low: null;
  high: null;
  unknown: Record<string, number>;
  feeBreakdown: FeeBreakdownItem[];
  sources: OfferSource[];
  reasons: string[];
  reasonCodes: string[];
  exclusions: string[];
  methodology: {
    unit: string;
    population: string;
    documentedMeaning: string;
    snapshot: string;
  };
  disclaimer: string;
}

export type EstimateResponse = LocalV3EstimatedResult | ManualReviewResult;
