import { ArrowRight, ChevronDown } from "lucide-react";
import { ApplicationWorkspace } from "@/components/ApplicationWorkspace";
import Link from "@/components/NavigationLink";
import { materialGuides } from "@/data/mockData";
import { localizeHref, type Locale } from "@/i18n/config";

export const metadata = {
  title: "我的材料 | Residency Lab 驻留实验室",
  description: "登记和分类申请材料，查看关联的驻留项目和材料准备指南。文件原件保留在自己的设备上。",
};

const guidesEn = [
  { title: "Portfolio", description: "Use 10–15 pages to show the work most relevant to the residency rather than including everything.", tips: ["For research residencies, foreground process, writing and lines of enquiry.", "For production residencies, explain dimensions, materials and installation needs.", "For international applications, include English titles, media, dates and concise captions."] },
  { title: "Artist Statement", description: "Explain the questions that sustain your practice, why a residency matters now and how it could move the work forward.", tips: ["Describe the artistic question, not only the visual style.", "Keep the English version direct and avoid unnecessarily complex abstractions.", "Let the statement cover your long-term practice; use the proposal for this specific project."] },
  { title: "CV", description: "Keep it to one or two pages and prioritise education, projects, publications, residencies and public presentations.", tips: ["Recent graduates can include workshops, research projects and substantial course outcomes.", "Keep the Chinese and English versions structurally consistent.", "Do not lead with unrelated part-time work."] },
  { title: "Project Proposal", description: "Set out the research question, method, local context, schedule and intended outcomes.", tips: ["Research programmes need a clear question, method and relationship to place.", "Community programmes benefit from evidence of workshops or collaborative practice.", "Technology-led residencies need realistic equipment and production requirements."] },
  { title: "Work Description", description: "For each work, state the medium, dimensions, year, display format and relationship to your wider enquiry.", tips: ["Be specific and avoid repeating the artist statement.", "For moving-image work, include duration, link and password."] },
  { title: "Budget", description: "Include travel, accommodation gaps, visas, insurance, production materials and everyday living costs.", tips: ["For high-cost programmes, identify a funding route early.", "Do not overlook insurance, local transport or shipping work."] },
  { title: "Recommendation Letter", description: "Approach a tutor, curator or collaborator early and share the programme and deadline clearly.", tips: ["Give your referee the portfolio and a short project summary.", "Allow at least two weeks for international applications."] },
];

export function MaterialsPageView({ locale }: { locale: Locale }) {
  const en = locale === "en";
  return (
    <>
      <section className="border-b border-black/25 bg-[var(--color-sage)]">
        <div className="editorial-band-inner flex flex-wrap items-end justify-between gap-6">
          <div>
            <h1 className="text-5xl font-bold leading-[1.05] tracking-tight sm:text-6xl">
              {en ? "My materials" : "我的材料"}
            </h1>
            <p className="mt-5 max-w-2xl leading-7 text-black/75">
              {en ? "Your account syncs file names, sizes and material tags across devices. The original files stay on your device. We never read or upload their contents."
                : "文件名、大小和材料标签随账号同步。原件只保留在你的设备上，网站不会读取或上传文件内容。"}
            </p>
          </div>
          <Link href={localizeHref("/applications", locale)} className="text-arrow-action">
            {en ? "Applications" : "申请清单"}<ArrowRight />
          </Link>
        </div>
      </section>

      <ApplicationWorkspace locale={locale} view="materials" />

      <details className="group editorial-band-inner">
        <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-4 text-2xl font-bold sm:text-3xl [&::-webkit-details-marker]:hidden">
          {en ? "Material preparation guide" : "材料准备指南"}
          <ChevronDown aria-hidden className="size-6 shrink-0 group-open:rotate-180" />
        </summary>
        <div className="mt-8 grid gap-x-8 gap-y-6 md:grid-cols-2 xl:grid-cols-3">
          {materialGuides.map((guide, index) => {
            const displayGuide = en ? guidesEn[index] : guide;
            return (
              <article key={guide.key} className="border-t border-black/25 py-6">
                {!en && <p className="text-xs font-bold uppercase tracking-[0.12em] text-zinc-600">{guide.englishTitle}</p>}
                <h2 className="mt-4 text-2xl font-bold">{displayGuide.title}</h2>
                <p className="mt-4 text-sm leading-7 text-zinc-600">{displayGuide.description}</p>
                <ul className="mt-6 text-sm leading-6 text-zinc-700">
                  {displayGuide.tips.map((tip) => (
                    <li key={tip} className="border-t border-black/15 py-3">{tip}</li>
                  ))}
                </ul>
              </article>
            );
          })}
        </div>
      </details>
    </>
  );
}

export default function MaterialsPage() {
  return <MaterialsPageView locale="zh" />;
}
