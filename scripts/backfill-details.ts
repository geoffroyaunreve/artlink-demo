import { readFile, writeFile } from "node:fs/promises";
import { config } from "dotenv";
import type { Json } from "../src/lib/supabase/database.types";
import { createCollectionClient } from "./collect";
import { readPreparationInputs, recordCollectionItem, stageSourceListingDrafts } from "../src/modules/collection/repository";
import { collectionOverridesSchema, prepareSourceListings } from "../src/modules/collection/prepare";
import { enrichLinkedApplication } from "../src/modules/collection/linkedDetails";
import { extractOpportunityContacts, withOpportunityContactLines } from "../src/modules/collection/contacts";
import { findPublishedOpportunityRows } from "../src/modules/opportunities/repository";
import { mapOpportunityDetail, type OpportunityCatalogRow } from "../src/modules/opportunities/mapper";
import type { OpportunityDetail } from "../src/modules/opportunities/types";
import type { CatalogImportDraft } from "../src/modules/opportunities/import";

const unknown = (value: string) => !value || ["Not yet checked", "Not stated by the host"].includes(value);
function dimensions(d: OpportunityDetail) {
  return {
    country: d.countries.length > 0, city: !!d.city, category: d.category.code !== "unclassified",
    discipline: d.disciplines.length > 0, deadline: !!d.conservativeCloseAt || d.status === "rolling",
    exactDeadline: d.deadlinePrecision === "exact_timestamp", duration: !unknown(d.duration),
    applicationFee: d.applicationFee.code !== "unknown", applicationFeeAmount: d.applicationFee.amount !== null || d.applicationFee.code === "free",
    programFee: d.programFee.code !== "unknown", programFeeAmount: d.programFee.amount !== null || d.programFee.code === "free",
    accommodation: d.accommodation.code !== "unknown", funding: d.funding.code !== "unknown",
    studio: d.studio.code !== "unknown", stipend: d.stipend.code !== "unknown", travel: d.travelSupport.code !== "unknown",
    language: !!(d.applicationLanguages.length || d.programmeLanguages?.length || d.requiredSpokenLanguages?.length),
    applicationLanguage: !!d.applicationLanguages.length, workingLanguage: !!d.programmeLanguages?.length,
    spokenLanguage: !!d.requiredSpokenLanguages?.length,
    international: d.acceptsInternational !== null || !!d.internationalRestricted,
    student: d.acceptsStudents !== null || !!d.studentRestricted,
    emerging: d.suitableForEmergingArtists !== null || !!d.emergingRestricted,
    materials: d.requirements.length > 0, eligibility: d.eligibility.length > 0,
    cost: !unknown(d.costDetails), support: !unknown(d.supportDetails),
    organization: !unknown(d.organizationDescription), website: !!d.organizationWebsiteUrl,
    contactEmail: d.contacts.emails.length > 0, contactPhone: d.contacts.phones.length > 0,
  };
}

function activeRows(rows: OpportunityCatalogRow[], now: Date) {
  return rows.filter(row => mapOpportunityDetail(row, "en", now).status !== "closed"
    && (!row.application_open_at || Date.parse(row.application_open_at) <= +now));
}
function coverage(rows: OpportunityCatalogRow[], now: Date) {
  const records = rows.map(row => mapOpportunityDetail(row, "en", now));
  const counts = Object.fromEntries(Object.keys(dimensions(records[0])).map(key => [key,
    records.filter(d => dimensions(d)[key as keyof ReturnType<typeof dimensions>]).length]));
  const distribution = (key: "category" | "funding" | "applicationFee" | "programFee" | "accommodation" | "studio" | "stipend" | "travelSupport") =>
    Object.fromEntries([...new Set(records.map(d => d[key].code))].sort().map(code => [code, records.filter(d => d[key].code === code).length]));
  return { total: records.length, counts, verification: {
    verified: records.filter(d => d.verificationStatus === "verified").length,
    source_listed: records.filter(d => d.verificationStatus === "source_listed").length,
  }, distributions: Object.fromEntries((["category", "funding", "applicationFee", "programFee", "accommodation", "studio", "stipend", "travelSupport"] as const)
    .map(key => [key, distribution(key)])) };
}

function projectDetails(row: OpportunityCatalogRow, draft: CatalogImportDraft): OpportunityCatalogRow {
  const d = draft.opportunity;
  return { ...row, duration_en: d.durationEn, cost_details_en: d.costDetailsEn, support_details_en: d.supportDetailsEn,
    source_description_en: d.sourceDescriptionEn ?? null,
    requirements_en: d.requirementsEn, eligibility_en: d.eligibilityEn, risk_notes_en: d.riskNotesEn,
    application_fee_status: d.applicationFee.status, application_fee_amount: d.applicationFee.amount, application_fee_currency: d.applicationFee.currency,
    program_fee_status: d.programFee.status, program_fee_amount: d.programFee.amount, program_fee_currency: d.programFee.currency,
    accommodation_status: d.accommodationStatus, funding_type: d.fundingType, studio_status: d.studioStatus,
    stipend_status: d.stipendStatus, travel_support_status: d.travelSupportStatus,
    accepts_international: d.acceptsInternational, accepts_students: d.acceptsStudents, suitable_for_emerging_artists: d.suitableForEmergingArtists,
    application_languages: d.applicationLanguages };
}

async function main() {
  const publish = process.argv.includes("--publish");
  const reportPath = process.argv.find(arg => arg.startsWith("--report="))?.slice(9);
  if (!reportPath) throw new Error("Specify a report path");
  config({ path: ".env.local", quiet: true });
  const ref = process.argv.find(arg => arg.startsWith("--project-ref="))?.slice(14);
  if (!ref) throw new Error("Specify the production project reference");
  const client = createCollectionClient("production", ref)!;
  const now = new Date();
  const { data: running, error: runError } = await client.from("catalog_collection_runs").select("started_at")
    .eq("status", "running").gte("started_at", new Date(+now - 3 * 60 * 60 * 1000).toISOString());
  if (runError) throw runError;
  if (publish && running?.length) throw new Error("A current collection run is active");
  const [allRows, { observations, existing, organizations }] = await Promise.all([findPublishedOpportunityRows(), readPreparationInputs(client)]);
  const rows = activeRows(allRows, now);
  const before = coverage(rows, now);
  const resArtisBefore = coverage(rows.filter(row => row.source_name === "Res Artis"), now);
  const overrides = collectionOverridesSchema.parse(JSON.parse(await readFile("data/collection/on-the-move.json", "utf8")));
  const sourceFilter = process.argv.find(arg => arg.startsWith("--source="))?.slice(9);
  const candidates = rows.flatMap(row => {
    if (sourceFilter && !row.collection_source_url?.startsWith(sourceFilter)) return [];
    if (row.verification_status !== "source_listed") return [];
    const observation = observations.find(o => o.item.sourceUrl === row.collection_source_url && o.contentHash === row.collection_content_hash);
    return observation ? [{ row, observation }] : [];
  });
  const results: Record<string, unknown>[] = [];
  const updates: Array<{ row: OpportunityCatalogRow; draft: CatalogImportDraft; item: typeof candidates[number]["observation"]["item"]; observation: typeof candidates[number]["observation"] }> = [];
  for (let i = 0; i < candidates.length; i += 5) {
    await Promise.all(candidates.slice(i, i + 5).map(async ({ row, observation }) => {
      // This directory record has a known date discrepancy awaiting source review.
      if (row.slug === "resartis-brazza-2027-residencies") {
        results.push({ slug: row.slug, reason: "known_deadline_conflict" }); return;
      }
      const item = await enrichLinkedApplication(observation.item);
      const linked = item !== observation.item;
      const failure = item.reviewFlags.find(flag => ["linked_deadline_conflict", "linked_details_unavailable", "source_call_closed"].includes(flag));
      if (failure) { results.push({ slug: row.slug, linked, reason: failure }); return; }
      const generated = prepareSourceListings([{ ...observation, item }], overrides, existing, now, organizations);
      const draft = generated.drafts[0];
      if (!draft) { results.push({ slug: row.slug, linked, reason: generated.held[0]?.reason }); return; }
      const d = draft.opportunity;
      if (draft.residencyProgram.slug !== row.residency_programs.slug || draft.organization.slug !== row.residency_programs.organizations.slug
        || d.titleEn !== row.title_en || d.applicationUrl !== row.application_url || d.sourceUrl !== row.source_url
        || d.deadline.precision !== row.deadline_precision || d.deadline.date !== row.deadline_date || (d.deadline.at && Date.parse(d.deadline.at) !== Date.parse(row.deadline_at ?? ""))) {
        results.push({ slug: row.slug, linked, reason: "identity_or_deadline_changed" }); return;
      }
      // Only backfill detail fields, preserve existing editorial and scheduling values.
      d.titleZh = row.title_zh;
      d.applicationOpenAt = row.application_open_at ? new Date(row.application_open_at).toISOString() : null;
      d.residencyStartOn = row.residency_start_on;
      d.residencyEndOn = row.residency_end_on;
      d.durationZh = row.duration_zh;
      d.featuredRank = row.featured_rank;
      d.costDetailsZh = row.cost_details_zh;
      d.supportDetailsZh = row.support_details_zh;
      d.requirementsZh = row.requirements_zh;
      d.eligibilityZh = row.eligibility_zh;
      d.riskNotesZh = row.risk_notes_zh;
      d.riskNotesEn = [...new Set([...row.risk_notes_en, ...d.riskNotesEn])];
      d.sourceSummaryEn = row.source_summary_en;
      d.sourceDescriptionEn = withOpportunityContactLines(row.source_description_en, extractOpportunityContacts(
        [d.sourceDescriptionEn, row.source_description_en], row.source_url,
      ));
      d.deadline.rawText = row.deadline_raw_text;
      d.deadline.notesEn = row.deadline_notes_en;
      d.deadline.notesZh = row.deadline_notes_zh;
      // The original directory observation time remains the source collection date.
      d.sourceCollectedAt = row.source_collected_at ? new Date(row.source_collected_at).toISOString() : observation.fetchedAt;
      const a = mapOpportunityDetail(row, "en", now);
      const b = mapOpportunityDetail(projectDetails(row, draft), "en", now);
      const from = dimensions(a), to = dimensions(b);
      const gains = Object.keys(from).filter(key => !from[key as keyof typeof from] && to[key as keyof typeof to]);
      const losses = Object.keys(from).filter(key => from[key as keyof typeof from] && !to[key as keyof typeof to]);
      const statuses = ["applicationFee", "programFee", "accommodation", "funding", "studio", "stipend", "travelSupport"] as const;
      const conflicts = statuses.filter(key => a[key].code !== "unknown" && a[key].code !== b[key].code);
      const amountsConflict = (["applicationFee", "programFee"] as const).filter(key => a[key].amount !== null
        && (a[key].amount !== b[key].amount || a[key].currency !== b[key].currency));
      const eligibilityConflict = (["acceptsInternational", "acceptsStudents", "suitableForEmergingArtists"] as const)
        .filter(key => a[key] !== null && a[key] !== b[key]);
      const languageConflict = (["applicationLanguages", "programmeLanguages", "requiredSpokenLanguages"] as const)
        .filter(key => (a[key] ?? []).some(language => !(b[key] ?? []).some(next => next.code === language.code)));
      const newEvidence = item.details?.filter(section => section.sourceUrl !== item.sourceUrl
        && !(observation.item.details ?? []).some(old => old.sourceUrl === section.sourceUrl && old.text === section.text)) ?? [];
      const official = item.details?.filter(s => s.sourceUrl !== item.sourceUrl) ?? [];
      const reviewedTravelCorrection = row.slug === "aca-transforming-trash-artist-residence-open-call"
        && a.travelSupport.code === "combined" && b.travelSupport.code === "not_provided"
        && official.some(s => s.label === "Travel Support" && /^At this time, Transforming Trash does not offer travel stipends\./u.test(s.text));
      const reviewedInternationalCorrection = row.slug === "aca-houston-center-contemporary-crafts-call-resident-artists"
        && a.acceptsInternational === true && b.acceptsInternational === null && b.internationalRestricted
        && official.some(s => s.label === "Eligibility" && /International Applicants: With their application[^.]*proof of eligibility to work/iu.test(s.text));
      const reviewedLocalTravel = row.slug === "resartis-music-residency-fish-factory-creative-centre-of-stodvarfjordur-2027"
        && a.travelSupport.code === "not_provided" && b.travelSupport.code === "local_only"
        && official.some(s => s.sourceUrl === "https://fishfactory.is/music-residency/" &&
          s.label === "Travel Support" && /^Airport transfer: Pick-up on the first or second day/u.test(s.text));
      const remainingConflicts = conflicts.filter(k => k !== "travelSupport" || !(reviewedTravelCorrection || reviewedLocalTravel));
      const reviewedStudioHCorrection = row.slug.startsWith("resartis-") && row.slug.endsWith("studio-h-canada")
        && a.acceptsInternational === true && b.acceptsInternational === null && b.internationalRestricted
        && official.some(s => s.sourceUrl === "https://studiohcanadaresidency.ca/faq/" &&
          /If you require a visitor visa, apply to Studio H once the visa has been granted/u.test(s.text));
      const remainingEligibility = eligibilityConflict.filter(k => k !== "acceptsInternational" || !(reviewedInternationalCorrection || reviewedStudioHCorrection));
      if (losses.length || remainingConflicts.length || amountsConflict.length || remainingEligibility.length || languageConflict.length) {
        results.push({ slug: row.slug, linked, reason: "changed_known_fact", gains, losses, conflicts, amountsConflict, eligibilityConflict, languageConflict }); return;
      }
      const structuredGains = [
        ...(row.application_fee_status === "unknown" && d.applicationFee.status !== "unknown" ? ["applicationFee"] : []),
        ...(!row.application_languages.length && d.applicationLanguages.length ? ["applicationLanguage"] : []),
      ];
      if (!gains.length && !newEvidence.length && !structuredGains.length) { results.push({ slug: row.slug, linked, reason: "no_new_fact" }); return; }
      results.push({ slug: row.slug, linked, reason: "ready", gains, structuredGains, sections: newEvidence.length, corrected: [...((reviewedTravelCorrection || reviewedLocalTravel) ? ["travelSupport"] : []), ...((reviewedInternationalCorrection || reviewedStudioHCorrection) ? ["international"] : [])] });
      updates.push({ row, draft, item, observation });
    }));
  }
  console.log(JSON.stringify({ before, candidates: candidates.length, ready: updates.length,
    results: results.filter(r => r.reason !== "no_new_fact" && r.reason !== "unchanged") }, null, 2));
  const published: string[] = [];
  if (publish) {
    for (const { row, draft, item, observation } of updates) {
      const current = await client.from("opportunities").select("updated_at,collection_content_hash,verification_status,publication_status")
        .eq("slug", row.slug).single();
      if (current.error) throw current.error;
      if (current.data.updated_at !== row.updated_at || current.data.collection_content_hash !== observation.contentHash
        || current.data.verification_status !== "source_listed" || current.data.publication_status !== "published") continue;
      if (JSON.stringify(item) !== JSON.stringify(observation.item)) {
        await recordCollectionItem(client, observation.channel, item);
        const saved = await client.from("catalog_collection_items").select("observations").eq("source_url", item.sourceUrl).single();
        if (saved.error) throw saved.error;
        const evidence = (saved.data.observations as Record<string, { contentHash: string; payload: unknown }>)[observation.channel];
        draft.opportunity.collectionContentHash = evidence.contentHash;
        // Fingerprint must correspond to the new stored hash.
        const refreshed = prepareSourceListings([{ ...observation, item, contentHash: evidence.contentHash }], overrides, existing, now, organizations).drafts[0];
        if (!refreshed) continue;
        draft.opportunity.preparationFingerprint = refreshed.opportunity.preparationFingerprint;
      }
      await stageSourceListingDrafts(client, [draft]);
      const result = await client.rpc("publish_source_listing_draft", { target_slug: row.slug, expected_payload: draft as unknown as Json });
      if (result.error) throw result.error;
      if (result.data) published.push(row.slug);
      console.log(JSON.stringify({ slug: row.slug, published: result.data }));
    }
  }
  const afterRows = activeRows(await findPublishedOpportunityRows(), now).filter(row => rows.some(old => old.slug === row.slug));
  const after = coverage(afterRows, now);
  const resArtisAfter = coverage(afterRows.filter(row => row.source_name === "Res Artis"), now);
  await writeFile(reportPath, JSON.stringify({ asOf: now.toISOString(), before, after, resArtisBefore, resArtisAfter, published, results }, null, 2) + "\n");
  console.log(JSON.stringify({ published: published.length, after }));
}

main().catch(error => { console.error(error instanceof Error ? error.message : "Detail backfill stopped"); process.exitCode = 1; });
