import { z } from "zod";
import { isDeepStrictEqual } from "node:util";
import { categoryCodes } from "@/modules/opportunities/types";
import { getConservativeCloseAt } from "@/modules/opportunities/mapper";
import { collectionItemSchema } from "@/modules/collection/schemas";
import type { CollectionObservation } from "@/modules/collection/prepare";
import { selectSuggestedCategory, suggestDimensions } from "@/modules/collection/classify";

export const classificationDraftSchema = z.object({
  schemaVersion: z.literal(1), kind: z.literal("program_classification"),
  opportunitySlug: z.string().min(1), programSlug: z.string().min(1),
  expectedOpportunityUpdatedAt: z.iso.datetime({ offset: true }),
  expectedProgramUpdatedAt: z.iso.datetime({ offset: true }),
  expectedCollectionContentHash: z.string().regex(/^[a-f0-9]{32}$/u),
  categoryCode: z.enum(categoryCodes).nullable(), disciplineCodes: z.array(z.string().min(1)),
  evidence: z.object({
    rulesVersion: z.literal(1), sourceUrl: z.url(),
    algorithmVersion: z.union([z.literal(2), z.literal(3)]).optional(),
    editorialOverride: z.boolean().optional(),
    suggestions: collectionItemSchema.shape.suggestions,
  }),
});
export type ClassificationDraft = z.infer<typeof classificationDraftSchema>;
export type ClassificationCatalogRow = {
  slug: string; title_en: string; publication_status: string; verification_status: string;
  collection_source_url: string | null; collection_content_hash: string | null; updated_at: string;
  application_open_at: string | null; deadline_precision: "exact_timestamp" | "date_only" | "ambiguous" | "not_applicable";
  deadline_date: string | null; deadline_at: string | null;
  residency_programs: {
    slug: string; category_code: string | null; discipline_codes: string[]; updated_at: string;
    publication_status: string; classification_evidence?: unknown;
  };
};

export function planClassifications(observations: CollectionObservation[], rows: ClassificationCatalogRow[], now: Date) {
  const drafts: ClassificationDraft[] = [];
  const held: Array<{ slug: string; reason: string }> = [];
  const byUrl = new Map(observations.map((entry) => [entry.item.sourceUrl, entry]));
  for (const row of rows) {
    if (row.verification_status !== "source_listed" || row.publication_status !== "published") continue;
    const program = row.residency_programs;
    const hold = (reason: string) => held.push({ slug: row.slug, reason });
    const closeAt = getConservativeCloseAt(row);
    if ((row.deadline_precision !== "not_applicable" && (!closeAt || now >= closeAt))
      || (row.application_open_at && now < new Date(row.application_open_at))) { hold("not_currently_open"); continue; }
    const observation = row.collection_source_url ? byUrl.get(row.collection_source_url) : undefined;
    if (!observation || observation.contentHash !== row.collection_content_hash) { hold("published_source_evidence_not_available"); continue; }
    if (program.publication_status !== "published") { hold("program_not_published"); continue; }
    if (typeof program.classification_evidence === "object" && program.classification_evidence !== null
      && "editorialOverride" in program.classification_evidence && program.classification_evidence.editorialOverride === true) {
      hold("editorial_classification_preserved"); continue;
    }
    if (rows.some((other) => other.slug !== row.slug && other.residency_programs.slug === program.slug)) {
      hold("shared_program_requires_review"); continue;
    }
    const item = observation.item;
    const suggestions = suggestDimensions(item.title, item.sourceDisciplines, item.bodyText, item.sourceCategories, item.sourceUrl);
    const categoryCode = selectSuggestedCategory(suggestions.categories);
    if (program.category_code && !categoryCode) { hold("existing_category_needs_review"); continue; }
    const disciplineCodes = [...new Set(suggestions.disciplines.map((entry) => entry.code))].sort();
    const evidence = { rulesVersion: 1 as const, algorithmVersion: 3 as const, sourceUrl: item.sourceUrl, suggestions };
    if (categoryCode === program.category_code
      && JSON.stringify(disciplineCodes) === JSON.stringify([...program.discipline_codes].sort())
      && isDeepStrictEqual(evidence, program.classification_evidence)) { hold("unchanged"); continue; }
    drafts.push(classificationDraftSchema.parse({ schemaVersion: 1, kind: "program_classification",
      opportunitySlug: row.slug, programSlug: program.slug,
      expectedOpportunityUpdatedAt: row.updated_at, expectedProgramUpdatedAt: program.updated_at,
      expectedCollectionContentHash: row.collection_content_hash, categoryCode, disciplineCodes, evidence,
    }));
  }
  return { drafts, held };
}
