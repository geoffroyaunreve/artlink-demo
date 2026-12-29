import { AccountProvider } from "@/components/AccountProvider";
import { OpportunityExplorer } from "@/components/OpportunityExplorer";
import type { Locale } from "@/i18n/config";
import { listPublishedOpportunities } from "@/modules/opportunities/service";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "驻留机会 | Residency Lab 驻留实验室",
};

export async function OpportunitiesPageView({ locale }: { locale: Locale }) {
  const opportunities = await listPublishedOpportunities(locale);
  return (
    <AccountProvider>
      <OpportunityExplorer opportunities={opportunities} locale={locale} />
    </AccountProvider>
  );
}

export default async function OpportunitiesPage() {
  return <OpportunitiesPageView locale="zh" />;
}
