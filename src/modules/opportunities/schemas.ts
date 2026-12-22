import { z } from "zod";
import { categoryCodes, fundingTypes, regionCodes } from "@/modules/opportunities/types";

const slugSchema = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/u);
const nonEmptyText = z.string().trim().min(1);
const httpsUrl = z.url().refine((value) => value.startsWith("https://"), "URL must use HTTPS");
const dateSchema = z.iso.date();
const timestampSchema = z.iso.datetime({ offset: true });
const countryCodeSchema = z.string().regex(/^[A-Z]{2}$/u);
const currencySchema = z.string().regex(/^[A-Z]{3}$/u);
const languageCodeSchema = z.string().regex(/^[a-z]{2}(?:-[A-Z]{2})?$/u);

const deadlineBaseSchema = z.object({
  rawText: nonEmptyText,
  sourceLanguage: languageCodeSchema,
  notesZh: nonEmptyText.nullable().default(null),
  notesEn: nonEmptyText.nullable().default(null),
});

export const deadlineSchema = z.discriminatedUnion("precision", [
  deadlineBaseSchema.extend({
    type: z.literal("fixed"),
    precision: z.literal("exact_timestamp"),
    at: timestampSchema,
    date: z.null().default(null),
    timezone: nonEmptyText,
  }),
  deadlineBaseSchema.extend({
    type: z.literal("fixed"),
    precision: z.literal("date_only"),
    at: z.null().default(null),
    date: dateSchema,
    timezone: nonEmptyText.nullable().default(null),
  }),
  deadlineBaseSchema.extend({
    type: z.literal("fixed"),
    precision: z.literal("ambiguous"),
    at: z.null().default(null),
    date: dateSchema,
    timezone: nonEmptyText.nullable().default(null),
  }),
  deadlineBaseSchema.extend({
    type: z.literal("rolling"),
    precision: z.literal("not_applicable"),
    at: z.null().default(null),
    date: z.null().default(null),
    timezone: z.null().default(null),
  }),
]);

const feeSchema = z.object({
  status: z.enum(["free", "paid", "unknown"]),
  amount: z.number().nonnegative().nullable().default(null),
  currency: currencySchema.nullable().default(null),
}).superRefine((fee, context) => {
  if ((fee.amount === null) !== (fee.currency === null)) {
    context.addIssue({ code: "custom", message: "Amount and currency must be supplied together" });
  }
  if (fee.status === "free" && fee.amount !== null && fee.amount !== 0) {
    context.addIssue({ code: "custom", message: "A free fee cannot have a positive amount" });
  }
});

export const opportunityImportSchema = z.object({
  slug: slugSchema,
  titleZh: nonEmptyText.nullable().default(null),
  titleEn: nonEmptyText,
  applicationOpenAt: timestampSchema.nullable().default(null),
  deadline: deadlineSchema,
  residencyStartOn: dateSchema.nullable().default(null),
  residencyEndOn: dateSchema.nullable().default(null),
  durationZh: nonEmptyText.nullable().default(null),
  durationEn: nonEmptyText.nullable().default(null),
  applicationUrl: httpsUrl,
  sourceName: nonEmptyText,
  sourceUrl: httpsUrl,
  sourceCheckedAt: dateSchema.nullable().default(null),
  verificationStatus: z.enum(["draft", "verified", "source_listed", "rejected"]),
  verifiedAt: timestampSchema.nullable().default(null),
  sourceCollectedAt: timestampSchema.nullable().optional(),
  sourceSummaryEn: nonEmptyText.nullable().optional(),
  sourceDescriptionEn: nonEmptyText.nullable().optional(),
  collectionSourceUrl: httpsUrl.nullable().optional(),
  collectionContentHash: z.string().regex(/^[a-f0-9]{32}$/u).nullable().optional(),
  preparationFingerprint: z.string().regex(/^[a-f0-9]{32}$/u).nullable().optional(),
  destinationCountryCodes: z.array(countryCodeSchema).optional(),
  publicationStatus: z.enum(["draft", "published", "archived"]),
  featuredRank: z.number().int().positive().nullable().default(null),
  fundingType: z.enum(fundingTypes),
  applicationFee: feeSchema,
  programFee: feeSchema,
  accommodationStatus: z.enum(["provided", "subsidized", "self_arranged", "unknown"]),
  studioStatus: z.enum(["provided", "shared", "not_provided", "unknown"]),
  stipendStatus: z.enum(["provided", "not_provided", "unknown"]),
  travelSupportStatus: z.enum(["provided", "partial", "not_provided", "unknown"]),
  costDetailsZh: nonEmptyText.nullable().default(null),
  costDetailsEn: nonEmptyText.nullable().default(null),
  supportDetailsZh: nonEmptyText.nullable().default(null),
  supportDetailsEn: nonEmptyText.nullable().default(null),
  requirementsZh: z.array(nonEmptyText),
  requirementsEn: z.array(nonEmptyText),
  eligibilityZh: z.array(nonEmptyText),
  eligibilityEn: z.array(nonEmptyText),
  riskNotesZh: z.array(nonEmptyText),
  riskNotesEn: z.array(nonEmptyText),
  applicationLanguages: z.array(languageCodeSchema),
  acceptsInternational: z.boolean().nullable(),
  acceptsStudents: z.boolean().nullable(),
  suitableForEmergingArtists: z.boolean().nullable(),
}).superRefine((opportunity, context) => {
  if (opportunity.verificationStatus === "verified" && (!opportunity.verifiedAt || !opportunity.sourceCheckedAt)) {
    context.addIssue({ code: "custom", path: ["verifiedAt"], message: "Verified records require verifiedAt" });
  }
  if (opportunity.publicationStatus === "published" && !["verified", "source_listed"].includes(opportunity.verificationStatus)) {
    context.addIssue({ code: "custom", path: ["publicationStatus"], message: "Published records require a public verification tier" });
  }
  if (opportunity.verificationStatus === "source_listed" && (
    opportunity.verifiedAt || opportunity.sourceCheckedAt || !opportunity.sourceCollectedAt
    || !opportunity.collectionSourceUrl || !opportunity.collectionContentHash
    || opportunity.sourceUrl !== opportunity.collectionSourceUrl || !opportunity.destinationCountryCodes?.length
  )) {
    context.addIssue({ code: "custom", path: ["verificationStatus"], message: "Source listings require collection evidence without official verification claims" });
  }
  if (
    opportunity.residencyStartOn
    && opportunity.residencyEndOn
    && opportunity.residencyStartOn > opportunity.residencyEndOn
  ) {
    context.addIssue({ code: "custom", path: ["residencyEndOn"], message: "Residency end must not precede its start" });
  }
});

export const residencyProgramImportSchema = z.object({
  slug: slugSchema,
  nameZh: nonEmptyText.nullable().default(null),
  nameEn: nonEmptyText,
  summaryZh: nonEmptyText.nullable().default(null),
  summaryEn: nonEmptyText,
  descriptionZh: nonEmptyText.nullable().default(null),
  descriptionEn: nonEmptyText,
  categoryCode: z.enum(categoryCodes).nullable(),
  regionCode: z.enum(regionCodes).nullable(),
  countryCode: countryCodeSchema.nullable(),
  cityZh: nonEmptyText.nullable(),
  cityEn: nonEmptyText.nullable(),
  mapLocation: z.object({
    latitude: z.number().min(-90).max(90),
    longitude: z.number().min(-180).max(180),
    sourceUrl: httpsUrl,
  }).nullable().optional(),
  disciplineCodes: z.array(slugSchema),
  mediumCodes: z.array(slugSchema),
  themeCodes: z.array(slugSchema),
  publicationStatus: z.enum(["draft", "published", "archived"]),
  opportunities: z.array(opportunityImportSchema).min(1),
}).superRefine((program, context) => {
  if (program.mapLocation && (!program.cityZh || !program.cityEn)) {
    context.addIssue({
      code: "custom",
      path: ["mapLocation"],
      message: "Mapped programs require a verified city in both languages",
    });
  }
});

export const organizationImportSchema = z.object({
  slug: slugSchema,
  officialName: nonEmptyText.nullable().default(null),
  nameZh: nonEmptyText.nullable().default(null),
  nameEn: nonEmptyText,
  descriptionZh: nonEmptyText.nullable().default(null),
  descriptionEn: nonEmptyText.nullable().default(null),
  websiteUrl: httpsUrl.nullable().default(null),
  countryCode: countryCodeSchema.nullable(),
  cityZh: nonEmptyText.nullable(),
  cityEn: nonEmptyText.nullable(),
  publicationStatus: z.enum(["draft", "published", "archived"]),
  residencyPrograms: z.array(residencyProgramImportSchema).min(1),
});

export const residencyDatasetSchema = z.object({
  schemaVersion: z.literal(1),
  organizations: z.array(organizationImportSchema).min(1),
}).superRefine((dataset, context) => {
  const seen = new Set<string>();
  for (const organization of dataset.organizations) {
    for (const program of organization.residencyPrograms) {
      for (const opportunity of program.opportunities) {
        if (seen.has(opportunity.slug)) {
          context.addIssue({ code: "custom", message: `Duplicate opportunity slug: ${opportunity.slug}` });
        }
        seen.add(opportunity.slug);
      }
    }
  }
});

export type ResidencyDataset = z.infer<typeof residencyDatasetSchema>;
export type OpportunityImport = z.infer<typeof opportunityImportSchema>;
