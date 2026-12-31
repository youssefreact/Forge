export type EstimatorLocale = "ar" | "en";

export type ProjectTypeId = "landing" | "company" | "store" | "portal" | "unknown";

export type PackageChoice = "custom" | "ready_made";

export type StoreBuild = "any" | "platform" | "bespoke";

export type ContactIntent = "quote" | "consultation";

export interface EstimatorMarket {
  code: string;
  name: string;
  nameAr: string;
  nameEn: string;
  currency: string;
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
  revision: string;
  locale: EstimatorLocale;
  aiAvailable: boolean;
  markets: EstimatorMarket[];
  bases: EstimatorBase[];
  features: EstimatorFeature[];
  storeBuilds: EstimatorStoreBuildOption[];
  exceptions: EstimatorExceptionOption[];
  questions: Record<string, EstimatorQuestion>;
  exclusions: string[];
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
      revision: string;
      draftToken: string;
      draft: AnalyzeDraft;
    }
  | {
      status: "fallback_manual";
      code: string;
      requestId: string;
      message: string;
    };

export interface EstimateLineItem {
  code: string;
  state: "priced" | "included";
  amount: number;
}

export interface ClientEstimatedResult {
  status: "estimated";
  revision: string;
  requestId: string;
  market: string;
  marketName: string;
  type: "landing" | "company" | "store";
  storeBuild: StoreBuild;
  selected: string[];
  currency: string;
  total: number;
  lines: EstimateLineItem[];
  reasonCodes: string[];
}

export interface ClientNeedsScopeResult {
  status: "needs_scope";
  revision: string;
  requestId: string;
  market: string;
  marketName: string;
  type: string | null;
  storeBuild: StoreBuild;
  selected: string[];
  currency: null;
  total: null;
  lines: [];
  reasonCodes: string[];
}

export type EstimateResponse = ClientEstimatedResult | ClientNeedsScopeResult;
