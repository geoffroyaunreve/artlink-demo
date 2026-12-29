import { applicationDetails } from "@/app/applications/opportunities";
import { getBrowserSupabase } from "@/lib/supabase/browser";
import type { Locale } from "@/i18n/config";
import { withCustomItems } from "./groups";
import { resolveAttachments } from "./reuse";
import type { Material } from "./types";

async function pages<T>(fetch: (from: number, to: number) => PromiseLike<{ data: T[] }>) {
  const rows: T[] = [];
  const size = 500;
  for (let start = 0; ; start += size) {
    const { data } = await fetch(start, start + size - 1);
    rows.push(...data);
    if (data.length < size) return rows;
  }
}

type Detail = Awaited<ReturnType<typeof applicationDetails>>[number];

export async function readWorkspace(userId: string, locale: Locale, previous?: Detail[]) {
  const db = getBrowserSupabase();
  const [applications, customItems, steps, choices, materials] = await Promise.all([
    pages((from, to) => db.from("applications").select("id,opportunity_slug")
      .eq("user_id", userId).order("created_at", { ascending: false }).order("id").range(from, to).throwOnError()),
    pages((from, to) => db.from("application_custom_items").select("application_id,item_id,group_id,kind,label")
      .eq("user_id", userId).order("created_at").order("item_id").range(from, to).throwOnError()),
    pages((from, to) => db.from("application_steps").select("application_id,item_id,state")
      .eq("user_id", userId).order("application_id").order("item_id").range(from, to).throwOnError()),
    pages((from, to) => db.from("application_attachments").select("application_id,item_id,material_id,linked")
      .eq("user_id", userId).order("application_id").order("item_id").order("material_id").range(from, to).throwOnError()),
    pages<Material>((from, to) => db.from("material_library").select("id,name,size,category,reusable,created_at")
      .eq("user_id", userId).order("created_at", { ascending: false }).order("id").range(from, to).throwOnError()),
  ]);
  const details = new Map(previous?.map(item => [item.slug, item]));
  const needed = applications.map(app => app.opportunity_slug).filter(slug => !details.has(slug));
  for (let i = 0; i < needed.length; i += 30) {
    for (const item of await applicationDetails(needed.slice(i, i + 30), locale)) details.set(item.slug, item);
  }
  const projects = applications.map(({ id, opportunity_slug: slug }) => {
    const info = details.get(slug);
    const progress = steps.filter(step => step.application_id === id);
    const links = choices.filter(choice => choice.application_id === id);
    const groups = withCustomItems(info?.groups ?? [], customItems.filter(item => item.application_id === id));
    const attachments = resolveAttachments(groups, progress, links, materials);
    return { id, slug, info, groups, steps: progress, attachments };
  });
  return { projects, materials };
}
