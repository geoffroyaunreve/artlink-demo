import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { z } from "zod";

const directory = join(process.cwd(), "content", "guide");
const text = z.string().trim().min(1);
const articleBody = z.strictObject({
  title: text,
  summary: text,
  paragraphs: z.array(text).min(1),
  checklist: z.array(text).min(1).optional(),
});
const guideEntry = z.strictObject({
  kind: z.enum(["checklist", "article"]),
  zh: articleBody,
  en: articleBody,
}).refine((entry) => entry.kind === "article" || (entry.zh.checklist && entry.en.checklist), {
  message: "Checklist entries require checklist items in both languages.",
});

export function listGuideSlugs() {
  return readdirSync(directory)
    .filter((filename) => filename.endsWith(".json"))
    .sort()
    .map((filename) => {
      const slug = filename.slice(0, -5);
      if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
        throw new Error(`Invalid guide filename: ${filename}`);
      }
      return slug;
    });
}

export function getGuideEntry(slug: string) {
  if (!listGuideSlugs().includes(slug)) return null;

  const filename = `${slug}.json`;
  try {
    return { slug, ...guideEntry.parse(JSON.parse(readFileSync(join(directory, filename), "utf8"))) };
  } catch (error) {
    throw new Error(`Unable to read guide content from ${filename}.`, { cause: error });
  }
}
