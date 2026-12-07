import { z } from "zod";
import { createHash } from "node:crypto";
import { buildCatalogImportDrafts, type CatalogImportDraft } from "@/modules/opportunities/import";
import { residencyDatasetSchema } from "@/modules/opportunities/schemas";
import { getConservativeCloseAt } from "@/modules/opportunities/mapper";
import { sourceDateOnly, type CollectionItem } from "@/modules/collection/schemas";
import { collectionSourceForUrl, collectionSources } from "@/modules/collection/sources";

const countries: Record<string, [string, string]> = {
  Argentina: ["AR", "south_america"], Australia: ["AU", "oceania"], Austria: ["AT", "europe"], Belgium: ["BE", "europe"], Brazil: ["BR", "south_america"],
  Canada: ["CA", "north_america"], China: ["CN", "asia"],
  Chile: ["CL", "south_america"], "Costa Rica": ["CR", "north_america"], Croatia: ["HR", "europe"], Estonia: ["EE", "europe"],
  Finland: ["FI", "europe"], France: ["FR", "europe"], Germany: ["DE", "europe"], Ghana: ["GH", "africa"],
  Greece: ["GR", "europe"], Ireland: ["IE", "europe"], Italy: ["IT", "europe"],
  Japan: ["JP", "asia"], Mexico: ["MX", "north_america"], Morocco: ["MA", "africa"], Netherlands: ["NL", "europe"],
  "New Zealand": ["NZ", "oceania"], Norway: ["NO", "europe"], Poland: ["PL", "europe"], Portugal: ["PT", "europe"],
  Serbia: ["RS", "europe"], Slovenia: ["SI", "europe"], Spain: ["ES", "europe"],
  Sweden: ["SE", "europe"], Switzerland: ["CH", "europe"], "United Kingdom": ["GB", "europe"],
  Colombia: ["CO", "south_america"], "Czech Republic": ["CZ", "europe"], Czechia: ["CZ", "europe"], Denmark: ["DK", "europe"],
  "Dominican Republic": ["DO", "north_america"], Fiji: ["FJ", "oceania"], Georgia: ["GE", "asia"], Guatemala: ["GT", "north_america"],
  Hungary: ["HU", "europe"], Iceland: ["IS", "europe"], India: ["IN", "asia"], Indonesia: ["ID", "asia"],
  Latvia: ["LV", "europe"], Nepal: ["NP", "asia"], Taiwan: ["TW", "asia"], Thailand: ["TH", "asia"],
  "United States": ["US", "north_america"],
  "United States of America": ["US", "north_america"],
};

export const collectionOverridesSchema = z.record(z.string(), z.object({
  editorialOpportunitySlug: z.string().optional(),
  hostName: z.string().optional(),
  titleEn: z.string().optional(),
  applicationUrl: z.url().refine((value) => value.startsWith("https://"), "Application URL must use HTTPS").optional(),
  destinationCountries: z.array(z.string()).optional(),
  deadline: z.object({ date: z.iso.date(), rawText: z.string(), evidenceUrl: z.url(),
    at: z.iso.datetime({ offset: true }).optional(), timezone: z.string().optional(),
  }).refine((value) => Boolean(value.at) === Boolean(value.timezone), "Exact deadline requires a timezone").optional(),
  noteZh: z.string().optional(),
  noteEn: z.string().optional(),
}));
export type CollectionOverrides = z.infer<typeof collectionOverridesSchema>;
export type CollectionObservation = { item: CollectionItem; fetchedAt: string; contentHash: string };
export type ExistingCollectedOpportunity = {
  slug: string; publication_status: string; verification_status: string;
  collection_source_url: string | null; collection_content_hash: string | null;
  preparation_fingerprint: string | null;
  title_en?: string | null; application_url?: string | null; source_url?: string | null;
  deadline_date?: string | null; deadline_at?: string | null;
};

function comparableUrl(value: string) {
  const url = new URL(value);
  for (const key of [...url.searchParams.keys()]) if (key.startsWith("utm_")) url.searchParams.delete(key);
  url.searchParams.sort();
  // Preserve hash routes (e.g. SlideRoom application IDs).
  return `${url.origin}${url.pathname.replace(/\/$/u, "")}${url.search}${url.hash}`;
}

function comparableName(value: string) { return value.normalize("NFKC").toLowerCase().replace(/\s+/gu, " ").trim(); }

export function prepareSourceListings(
  observations: CollectionObservation[],
  overrides: CollectionOverrides,
  existing: ExistingCollectedOpportunity[],
  now: Date,
  organizations: Array<{ slug: string; name_en: string | null; publication_status: string }> = [],
) {
  const drafts: CatalogImportDraft[] = [];
  const held: Array<{ sourceUrl: string; reason: string }> = [];
  const batchCalls = new Set<string>();
  const batchOrganizations = new Map<string, string>();
  for (const observation of [...observations].sort((a, b) => a.item.sourceUrl.localeCompare(b.item.sourceUrl))) {
    const { item, fetchedAt, contentHash } = observation;
    const override = overrides[item.sourceUrl] ?? {};
    const fingerprint = createHash("md5").update(JSON.stringify({ version: 1, contentHash, override })).digest("hex");
    const title = override.titleEn ?? item.title;
    const source = collectionSourceForUrl(item.sourceUrl);
    const { name: sourceName, prefix } = collectionSources[source];
    const hold = (reason: string) => held.push({ sourceUrl: item.sourceUrl, reason });
    if (item.kind === "program_profile") { hold("program_profile_not_open_call"); continue; }
    if (item.reviewFlags.includes("example_listing_not_a_real_call")) { hold("example_listing_not_a_real_call"); continue; }
    if (item.reviewFlags.includes("source_call_closed")) { hold("source_call_closed"); continue; }
    if (item.reviewFlags.includes("source_detail_unavailable")) { hold("source_detail_unavailable"); continue; }
    if (override.editorialOpportunitySlug) { hold("editorial_managed"); continue; }
    const prior = existing.find((row) => row.collection_source_url === item.sourceUrl);
    if (prior?.publication_status === "archived") { hold("archived_requires_explicit_reactivation"); continue; }
    if (prior?.verification_status === "verified") { hold("officially_checked_requires_editorial_update"); continue; }
    if (prior?.preparation_fingerprint === fingerprint) { hold("unchanged"); continue; }
    if (source === "nyfa") { hold("nyfa_live_contract_not_verified"); continue; }
    const explicitResidency = (source === "artist_communities" && item.programName)
      || (["artconnect", "artrabbit", "air_j", "creative_west"].includes(source) && item.sourceCategories.includes("Residencies"));
    if ((!/\bresiden(?:cy|cies|ce)\b/iu.test(item.title) && !explicitResidency)
      || item.reviewFlags.includes("host_call_not_artist_application")
      || /\b(?:technician|employment|staff vacancy)\b/iu.test(item.title)) {
      hold("not_a_direct_artist_residency"); continue;
    }
    if (item.reviewFlags.includes("source_deadline_conflict") && !override.deadline) {
      hold("source_deadline_conflict_needs_review"); continue;
    }
    const openingDates = new Set([
      ...(item.applicationStartDate ? [item.applicationStartDate] : []),
      ...[...item.bodyText.matchAll(/\bapplications? (?:will )?opens?(?: on)?\s*:?\s*([A-Za-z]+\.?\s+\d{1,2},\s+\d{4}|\d{1,2}\s+[A-Za-z]+\s+\d{4})/giu)]
        .flatMap((match) => { const date = sourceDateOnly(match[1]); return date ? [date] : []; }),
    ]);
    if (openingDates.size > 1) { hold("source_opening_date_conflict_needs_review"); continue; }
    // Do not announce an open application while a date-only opening may still be
    // in the future in UTC-12. This does not assert an official opening timestamp.
    if ([...openingDates].some((date) => now < new Date(`${date}T12:00:00Z`))) {
      hold("application_not_started"); continue;
    }
    const deadline = override.deadline ?? item.deadline;
    if (!deadline?.date) { hold("deadline_needs_review"); continue; }
    // Reuse the catalog's conservative UTC-12 date-only boundary.
    const exact = override.deadline?.at;
    const closesAt = getConservativeCloseAt({ deadline_precision: exact ? "exact_timestamp" : "date_only",
      deadline_date: exact ? null : deadline.date, deadline_at: exact ?? null });
    if (!closesAt || now >= closesAt) {
      hold("source_deadline_elapsed"); continue;
    }
    const applicationUrl = override.applicationUrl ?? item.officialLinkCandidates.find((url) => url.startsWith("https://"));
    const applicationKeys = [...item.officialLinkCandidates, ...(applicationUrl ? [applicationUrl] : [])].map(comparableUrl);
    const titleKey = `${comparableName(title)}|${deadline.date}`;
    const duplicate = existing.some((row) => row.slug !== prior?.slug && (
      row.source_url === item.sourceUrl || (deadline.date === (row.deadline_date ?? row.deadline_at?.slice(0, 10)) && (
        (row.title_en && comparableName(row.title_en) === comparableName(title))
        || (row.application_url && applicationKeys.includes(comparableUrl(row.application_url)))
        || (row.source_url && applicationKeys.includes(comparableUrl(row.source_url)))
      ))
    ));
    if (duplicate || batchCalls.has(titleKey) || applicationKeys.some((url) => batchCalls.has(`${url}|${deadline.date}`))) {
      hold("possible_cross_source_duplicate_requires_review"); continue;
    }
    const destinations = [...new Set(override.destinationCountries ?? item.destinationCountries)];
    if (!destinations.length || destinations.some((name) => !countries[name])) {
      hold("destination_needs_mapping"); continue;
    }
    const hostName = override.hostName ?? item.hostName
      ?? (prefix === "otm" && item.title.includes(":") ? item.title.split(":")[0].trim() : null);
    if (!hostName || !applicationUrl) { hold("host_or_application_link_needs_review"); continue; }
    const url = new URL(item.sourceUrl);
    const identifier = source === "creative_west" ? url.pathname.split("/").slice(-2).join("-").toLowerCase()
      : url.searchParams.get("id") ?? url.pathname.replace(/\/$/u, "").split("/").at(-1)!;
    const sourceSlug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/u.test(identifier) ? identifier
      : `id-${createHash("sha256").update(item.sourceUrl).digest("hex").slice(0, 20)}`;
    const slug = prior?.slug ?? `${prefix}-${sourceSlug}`;
    const hostSlug = hostName.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/gu, "-").replace(/^-|-$/gu, "");
    const organizationSlug = `${prefix}-${hostSlug || createHash("sha256").update(hostName).digest("hex").slice(0, 12)}`;
    const hostKey = comparableName(hostName);
    const countryCodes = destinations.map((name) => countries[name][0]);
    const regions = [...new Set(destinations.map((name) => countries[name][1]))];
    const hosts = organizations.filter((row) => row.name_en && comparableName(row.name_en) === comparableName(hostName));
    if ((!prior && hosts.length) || hosts.length > 1 || hosts.some((row) => row.publication_status !== "published")
      || (batchOrganizations.has(hostKey) && batchOrganizations.get(hostKey) !== organizationSlug)) {
      hold("organization_requires_review"); continue;
    }
    batchCalls.add(titleKey);
    for (const url of applicationKeys) batchCalls.add(`${url}|${deadline.date}`);
    // Publish factual source fields, not a copied article or invented translation.
    const summary = `Artist residency listed by ${sourceName}. Destination: ${destinations.join(", ")}.`;
    const description = [summary, `Creative fields: ${item.sourceDisciplines.join(", ")}.`,
      `Applicant types reported by source: ${item.applicantTypes.join(", ")}.`,
      `Participation: ${item.mobility.join(", ")}.`,
      `Deadline reported by source: ${deadline.rawText}.`,
      "Use the linked call for the full programme, financial support and eligibility conditions."].join("\n\n");
    const dataset = residencyDatasetSchema.parse({ schemaVersion: 1, organizations: [{
      slug: organizationSlug, officialName: null, nameZh: null, nameEn: hostName,
      descriptionZh: null, descriptionEn: null, websiteUrl: null, countryCode: null,
      cityZh: null, cityEn: null, publicationStatus: "published",
      residencyPrograms: [{
        slug: `${prefix}-program-${sourceSlug.replace(/-20\d\d(?=-|$)/gu, "")}`,
        nameZh: null, nameEn: item.programName ?? title.replace(/\b20\d\d(?:[–-]20\d\d)?\b/gu, "").replace(/\s+/gu, " ").trim(),
        summaryZh: null, summaryEn: `Artist residency programme listed by ${sourceName}.`,
        descriptionZh: null, descriptionEn: "Programme details and application conditions are available in each linked call.",
        categoryCode: item.suggestions.categories[0]?.code ?? "interdisciplinary",
        regionCode: regions.length === 1 ? regions[0] : null,
        countryCode: countryCodes.length === 1 ? countryCodes[0] : null,
        cityZh: null, cityEn: null,
        disciplineCodes: item.suggestions.disciplines.map((entry) => entry.code),
        mediumCodes: [], themeCodes: [], publicationStatus: "published",
        opportunities: [{
          slug, titleZh: null, titleEn: title,
          sourceSummaryEn: summary, sourceDescriptionEn: description,
          deadline: { type: "fixed", precision: exact ? "exact_timestamp" : "date_only",
            date: exact ? null : deadline.date, at: exact ?? null, timezone: override.deadline?.timezone ?? null,
            rawText: deadline.rawText, sourceLanguage: "en",
            notesEn: override.deadline ? `Deadline evidence: ${override.deadline.evidenceUrl}` : null },
          durationZh: null, durationEn: null, applicationUrl,
          sourceName, sourceUrl: item.sourceUrl, sourceCheckedAt: null,
          verificationStatus: "source_listed", verifiedAt: null, publicationStatus: "published",
          sourceCollectedAt: fetchedAt, collectionSourceUrl: item.sourceUrl,
          collectionContentHash: contentHash, destinationCountryCodes: countryCodes,
          preparationFingerprint: fingerprint,
          fundingType: "unknown", applicationFee: { status: "unknown" }, programFee: { status: "unknown" },
          accommodationStatus: "unknown", studioStatus: "unknown", stipendStatus: "unknown", travelSupportStatus: "unknown",
          costDetailsZh: null, costDetailsEn: null, supportDetailsZh: null, supportDetailsEn: null,
          requirementsZh: [], requirementsEn: [], eligibilityZh: [], eligibilityEn: [],
          riskNotesZh: override.noteZh ? [override.noteZh] : [],
          riskNotesEn: override.noteEn ? [override.noteEn] : [],
          applicationLanguages: [], acceptsInternational: null, acceptsStudents: null, suitableForEmergingArtists: null,
        }],
      }],
    }] });
    drafts.push(...buildCatalogImportDrafts(dataset));
    batchOrganizations.set(hostKey, organizationSlug);
  }
  return { drafts, held };
}
