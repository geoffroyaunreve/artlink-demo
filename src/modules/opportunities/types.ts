import type { Locale } from "@/i18n/config";

export const categoryCodes = [
  "community",
  "ecology",
  "exhibition",
  "interdisciplinary",
  "production",
  "research",
  "technology",
] as const;

export const regionCodes = [
  "africa",
  "asia",
  "europe",
  "north_america",
  "oceania",
  "online",
  "south_america",
] as const;

export const fundingTypes = [
  "fully_funded",
  "partially_funded",
  "self_funded",
  "unknown",
] as const;

export type CategoryCode = (typeof categoryCodes)[number];
export type RegionCode = (typeof regionCodes)[number];
export type FundingType = (typeof fundingTypes)[number];
export type PublicationStatus = "draft" | "published" | "archived";
export type VerificationStatus = "draft" | "verified" | "source_listed" | "rejected";
export type PublicVerificationStatus = "verified" | "source_listed";
export type DeadlinePrecision = "exact_timestamp" | "date_only" | "ambiguous" | "not_applicable";
export type OpportunityStatus = "open" | "closing" | "rolling" | "closed";

export type LocalizedLabel = {
  code: string;
  label: string;
};

export type FeeLabel = LocalizedLabel & {
  amount: number | null;
  currency: string | null;
};

export type MapLocation = {
  latitude: number;
  longitude: number;
};

export type GlobeOpportunity = MapLocation & {
  slug: string;
  title: string;
  city: string;
  country: string;
  category: LocalizedLabel;
  href: string;
};

export type OpportunityListItem = {
  slug: string;
  title: string;
  organizationSlug: string;
  organizationName: string;
  programSlug: string;
  programName: string;
  summary: string;
  category: LocalizedLabel;
  secondaryCategories?: LocalizedLabel[];
  region: LocalizedLabel;
  country: LocalizedLabel;
  countries: LocalizedLabel[];
  city: string;
  mapLocation: MapLocation | null;
  location: string;
  disciplines: LocalizedLabel[];
  focusedDiscipline?: LocalizedLabel | null;
  status: OpportunityStatus;
  statusLabel: string;
  deadlineDisplay: string;
  deadlineCompactDisplay: string;
  deadlineRawText: string;
  deadlinePrecision: DeadlinePrecision;
  deadlineUncertaintyNote: string | null;
  conservativeCloseAt: string | null;
  duration: string;
  funding: LocalizedLabel;
  applicationFee: FeeLabel;
  accommodation: LocalizedLabel;
  stipend: LocalizedLabel;
  applicationLanguages: LocalizedLabel[];
  programmeLanguages?: LocalizedLabel[];
  requiredSpokenLanguages?: LocalizedLabel[];
  acceptsInternational: boolean | null;
  acceptsStudents: boolean | null;
  suitableForEmergingArtists: boolean | null;
  featuredRank: number | null;
  applicationUrl: string;
  sourceUrl: string;
  sourceName: string;
  sourceCheckedAt: string | null;
  sourceCollectedAt: string | null;
  verificationStatus: PublicVerificationStatus | null;
  searchText: string;
};

export type OpportunityDetail = OpportunityListItem & {
  description: string;
  organizationDescription: string;
  contacts: { emails: string[]; phones: string[] };
  organizationWebsiteUrl: string | null;
  officialOrganizationName: string | null;
  costDetails: string;
  supportDetails: string;
  requirements: string[];
  eligibility: string[];
  internationalRestricted?: boolean;
  studentRestricted?: boolean;
  emergingRestricted?: boolean;
  riskNotes: string[];
  deadlineNotes: string | null;
  residencyStartOn: string | null;
  residencyEndOn: string | null;
  studio: LocalizedLabel;
  travelSupport: LocalizedLabel;
  programFee: FeeLabel;
};

export type OpportunityFilters = {
  query: string;
  category: CategoryCode | "unclassified" | "all";
  discipline: string;
  region: RegionCode | "unknown" | "all";
  country: string | "all";
  funding: FundingType | "scholarship_available" | "mixed" | "all";
  verification: PublicVerificationStatus | "all";
  noApplicationFee: boolean;
  applicationFeeLimit: { amount: number; currency: string } | null;
  accommodationProvided: boolean;
  stipendProvided: boolean;
  acceptsStudents: boolean;
  acceptsInternational: boolean;
};

export type OpportunityFacets = {
  categories: LocalizedLabel[];
  disciplines: LocalizedLabel[];
  regions: LocalizedLabel[];
  countries: LocalizedLabel[];
  fundingTypes: LocalizedLabel[];
};

export type CatalogSummary = {
  opportunityCount: number;
  organizationCount: number;
  latestSourceCheckedAt: string | null;
};

export type HomeCatalogStats = {
  opportunityCount: number;
  organizationCount: number;
  countryCount: number;
  newThisMonthCount: number;
};

export type CatalogRequest = {
  locale: Locale;
  now?: Date;
};
