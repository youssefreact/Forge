export type EstimatorLocale = "ar" | "en";

export type ProjectTypeId = "landing" | "company" | "store" | "portal" | "unknown";

export type PackageChoice = "custom" | "ready_made";

export type StoreBuild = "any" | "platform" | "bespoke";

export interface PriceStats {
  n: number;
  mean: number;
  median: number;
  q25: number;
  q75: number;
  minimum: number;
  maximum: number;
}

export interface OfferSource {
  id: string;
  url: string;
  noteAr: string | null;
  storeBuild: string | null;
  documented: string[];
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

export interface LocalEstimatedResult {
  status: "estimated";
  basis: "category" | "documented_subset";
  version: string;
  snapshot: string;
  market: string;
  marketName: string;
  currency: string;
  type: string;
  storeBuild: StoreBuild;
  packageChoice: PackageChoice;
  included: string[];
  items: string[];
  matchedN: number;
  selected: PriceStats;
  base: null;
  sources: OfferSource[];
  methodology: {
    population: string;
    documentedMeaning: string;
    snapshot: string;
  };
  exclusions: string[];
}

export interface BenchmarkOnlyResult {
  status: "benchmark_only";
  basis: "benchmark_only";
  version: string;
  snapshot: string;
  market: string;
  marketName: string;
  currency: string;
  type: string;
  storeBuild: StoreBuild;
  packageChoice: PackageChoice;
  included: string[];
  items: string[];
  matchedN: number;
  selected: null;
  base: PriceStats;
  sources: OfferSource[];
  methodology: {
    population: string;
    documentedMeaning: string;
    snapshot: string;
  };
  exclusions: string[];
}

export interface ManualReviewResult {
  status: "manual_review";
  basis: "manual_review";
  version: string;
  snapshot: string;
  market: string;
  marketName: string;
  currency: string | null;
  type: string | null;
  storeBuild: StoreBuild;
  packageChoice: PackageChoice;
  included: string[];
  items: string[];
  matchedN: null;
  selected: null;
  base: null;
  reasons: ReasonExplanation[];
  reasonCodes: string[];
  exclusions: string[];
}

export type EstimateResponse =
  | LocalEstimatedResult
  | BenchmarkOnlyResult
  | ManualReviewResult;
