import type { SourceDetailSection } from "@/modules/collection/schemas";
import type { ResidencyDataset } from "@/modules/opportunities/schemas";
import { sourceFundingType } from "@/modules/collection/eligibilityFacts";

type Opportunity = ResidencyDataset["organizations"][number]["residencyPrograms"][number]["opportunities"][number];
type Fee = Opportunity["programFee"];

const currencyNames: Record<string, string> = {
  "US Dollar": "USD", Euro: "EUR", "Canadian Dollar": "CAD", "Australian Dollar": "AUD",
  "Pound Sterling": "GBP", "Japanese Yen": "JPY", "Yuan Renminbi": "CNY",
};
const currencyCodes = "USD|EUR|GBP|CAD|AUD|NZD|JPY|CNY|HKD|SGD|CHF|SEK|NOK|DKK|CZK|PLN|MXN|INR|KRW|ZAR|BRL|ISK|MAD";
const currencies = new RegExp(`^(?:${currencyCodes})$`, "u");
const numberPattern = "(?:\\d{1,3}(?:,\\d{3})+|\\d+)(?:\\.\\d{1,2})?";
const moneyPattern = new RegExp(`^(?:([A-Z]{3}|[€£])\\s*(${numberPattern})|(${numberPattern})\\s*(?:([A-Z]{3}|[€£])|([A-Za-z ]+?)\\s*\\(([A-Z]{3})\\)))$`, "u");

function singleMoney(text: string) {
  const match = text.trim().match(moneyPattern);
  if (!match) return null;
  const currencyText = match[1] ?? match[4] ?? match[6];
  if (match[5] && currencyNames[match[5]] !== currencyText) return null;
  const currency = currencyText === "€" ? "EUR" : currencyText === "£" ? "GBP" : currencyText;
  const amount = Number((match[2] ?? match[3]).replaceAll(",", ""));
  return currencies.test(currency) && Number.isFinite(amount) && amount < 10_000_000_000 ? { amount, currency } : null;
}

const monetaryMention = new RegExp(`(?:\\d[\\d,.]*\\s*(?:\\b(?:${currencyCodes})\\b|[$€£¥]|US Dollar|Euro|Japanese Yen)|(?:\\b(?:${currencyCodes})\\b\\s*|[$€£¥]\\s*)\\d)`, "iu");

function feeFact(sections: SourceDetailSection[], type: "application" | "program"): Fee {
  const label = type === "application" ? /^Application Fee$/iu : /^(?:Residency Fees?|Program(?:me)? Fees?)$/iu;
  const subject = type === "application" ? "application fee" : "(?:(?:total )?(?:program(?:me)?|residency|participation) fees?)";
  const cost = sections.filter((section) => section.kind === "cost" || (type === "application" && ["requirements", "eligibility"].includes(section.kind)));
  const direct = cost.filter((section) => label.test(section.label) || (type === "application"
    && /^Entry Fee$/iu.test(section.label) && section.sourceUrl.startsWith("https://opportunities.wearecreativewest.org/")))
    .map((section) => section.text.trim().replace(/^[:：]\s*|^is\s+/iu, "").replace(/\s+Apply on CaFÉ™?$/iu, ""));
  const sentences = cost.flatMap((section) => section.text.split(/(?<=[.!?])\s+|\n+/u).map((sentence) => sentence.trim().replace(/[.!?]$/u, "")));
  const explicit = new RegExp(`^(?:The )?${subject}\\s*(?:is|:|of)\\s*(.+)$`, "iu");
  const free = new RegExp(`^(?:(?:There is )?no ${subject}|(?:The )?${subject} (?:is )?free)$`, "iu");
  const values = [...direct.filter(value => !/^Thank you for your interest in residencies at Green Olive Arts/iu.test(value)), ...sentences.flatMap((sentence) => {
    const value = sentence.match(explicit)?.[1];
    if (!value) return [];
    // A primary amount followed by an explicitly equivalent currency stays in
    // the named primary currency, with the original terms in the source note.
    return [value.replace(/^(£[\d,.]+)\/US equivalent$/iu, "$1")];
  })];
  if (type === "application") {
    for (const value of direct) {
      const match = value.match(/\bnon-refundable (\d[\d,.]* MAD) application fee\b/iu);
      if (match) values.push(match[1]);
    }
    for (const sentence of sentences) {
      // A clause may follow an introduction, e.g. "To apply, the application fee is €25".
      const value = sentence.match(/(?:^|,\s+)(?:the )?application fee (?:is|of)\s+([^.;!?]+)$/iu)?.[1];
      if (value && singleMoney(value)) values.push(value);
      const preceding = sentence.match(/\b((?:[A-Z]{3}|[€£])\s*\d[\d,.]*|\d[\d,.]*\s*[A-Z]{3}) application fee (?:is collected|is required|applies|is charged)\b/u)?.[1];
      if (preceding && singleMoney(preceding)) values.push(preceding);
    }
  }
  const amounts = values.map(singleMoney).filter((money) => money !== null);
  const generalCostSections = type === "program" ? cost.filter((section) => /^(?:Fees and support|Pay by artists \/ Support for artists)$/iu.test(section.label)) : [];
  const freeProgram = type === "program" && sentences.some((sentence) =>
    /^(?:No participation fee|There is no fee to attend|No fees?|(?:The )?(?:[\w-]+ )?residency is free(?: for (?:all participants|successful applicants))?(?: and (?:covers|includes) .*)?)$/iu.test(sentence));
  const freeApplication = type === "application" && sentences.some((sentence) =>
    /^(?:There is no fee to apply(?: for (?:this|the) residency)?|It is free to apply|There is no application fee(?:,? and (?:no fee to attend|artists (?:may apply[^.!?]*at no cost|from all disciplines and locations are welcome to apply)))?|No application fee|Open competition; no application fee)$/iu.test(sentence)
    || /^(?:There is )?no application fee,? (?:and no fee to attend|no demands)\b/iu.test(sentence)
    || /^(?:The application process is free and open to all|Applying is free and takes a few minutes|Applications are free(?: and will remain free)?)$/iu.test(sentence)
    || /^(?:Applications? (?:must|can|may) be submitted through the online application form[^.!?]*? or )?apply for free via:\s*https:\/\/(?:forms\.gle\/[A-Za-z0-9]+|docs\.google\.com\/forms\/[^\s]+)$/iu.test(sentence));
  const zero = values.some((value) => /^(?:free|no fees?|[$€£¥]?\s*0(?:\.00)?)$/iu.test(value)) || sentences.some((sentence) => free.test(sentence))
    || freeApplication
    || (type === "application" && sentences.some(sentence => /^There is no application fee to apply for (?:this|the) residency$/iu.test(sentence)))
    || freeProgram || (type === "program" && sentences.some(sentence => /^There is no fee for artists to stay at the retreat, but artists are responsible for their travel expenses and for their meals$/iu.test(sentence))) || amounts.some((money) => money.amount === 0);
  const pricedValue = values.some((value) => {
    if (!monetaryMention.test(value) || singleMoney(value) || /^[$€£¥]?\s*0(?:\.00)?$/u.test(value)) return false;
    const dollar = value.match(/^\$([\d,.]+)$/u);
    // A separate explicit currency field can corroborate a bare dollar price.
    return !dollar || !amounts.some((money) => money.amount === Number(dollar[1].replaceAll(",", ""))
      && ["USD", "CAD", "AUD", "NZD", "HKD", "SGD"].includes(money.currency));
  });
  // A clearly named price may still be a rate, range, or tier. Only mark the
  // fee as paid; a scalar amount requires a single explicit price and currency.
  const namedPrice = type === "program" && generalCostSections.some(({ text }) =>
    /^(?:Programme Fee\s+)?Shared twin room USD [\d,.]+ per artist\s+Private single room USD [\d,.]+ per artist\b/u.test(text)
    || /^(?:\[Fees\]|(?:The )?(?:cost|price|fee)(?: is|:)|(?:program(?:me)?|residency|participation) fees?\b|(?:The )?residency investment\b)/iu.test(text)
      && monetaryMention.test(text)
    || /^(?:[A-Z]{3}\s*)?[$€£¥]?\s*\d[\d,.]*\s*(?:[A-Z]{3}\b|[$€£¥]|[–-]|\s*per\b|pm\b)/iu.test(text)
      && monetaryMention.test(text)
    || /^(?:[€£]\s*\d[\d,.]*\s*(?:\/|pm\b)|Fees? range from\b|Prices? for the duration\b|Fees?:\s*\d)/iu.test(text)
      && monetaryMention.test(text)
    || /\b(?:residency fees? range from|(?:the )?(?:full|total) (?:program(?:me)? |residency )?fee[^.!?]{0,100}(?:depends on|varies)|participation fee for the [^.!?]{0,70}residency:)\b/iu.test(text)
      && monetaryMention.test(text)
    || /^(?:This is a self-funded residency\b|(?:The )?residency fees? range from\b)/iu.test(text)
      && (/^This is a self-funded residency\b/iu.test(text) || monetaryMention.test(text)));
  const explicitApplicationCharge = type === "application" && sentences.some((sentence) =>
    /^(?:An application fee (?:is required|applies|is charged)|Applicants must pay an application fee)$/iu.test(sentence)
    || /\b(?:pay the \$[\d,.]+ application fee|There is a \$[\d,.]+ application fee)\b/iu.test(sentence)
    || /\b(?:a |an )?[$€£]\s*\d[\d,.]* application fee (?:is collected|is required|applies|is charged)\b|\bapplicants must (?:submit|pay|include) [^.!?\n]{0,140}\bapplication fee\b|\b(?:USD|EUR|GBP|Euro) application fee\b/iu.test(sentence));
  const explicitProgramCharge = type === "program" && sentences.some((sentence) =>
    /^(?:Accepted artists|Selected artists|Residents|Participants) pay (?:a |the )?(?:flat )?(?:residency|programme?|participation) fee of\s+[$€£]\s*\d/iu.test(sentence));
  const paid = amounts.some((money) => money.amount > 0) || pricedValue || namedPrice || explicitApplicationCharge || explicitProgramCharge;
  if (zero && paid) return { status: "unknown", amount: null, currency: null };
  const distinct = [...new Map(amounts.map((money) => [`${money.currency}:${money.amount}`, money])).values()];
  const refundableOnly = type === "program" && cost.some(({ label, text }) =>
    /^Fee Details$/iu.test(label) && /^(?:[\w-]+ ){0,5}(?:provide|pay|leave|submit) a refundable [^.!?]+ deposit\b/iu.test(text));
  const status = zero ? "free" : paid && !refundableOnly ? "paid" : "unknown";
  const explicitTotal = sentences.some((sentence) => {
    const total = sentence.match(/^(?:The )?total (?:program(?:me)?|residency) fee (?:is |of )(.+)$/iu);
    const value = total && singleMoney(total[1]);
    return Boolean(value && distinct.length === 1 && value.amount === distinct[0].amount && value.currency === distinct[0].currency);
  });
  const variablePrice = type === "program" && !explicitTotal && cost.some(({ text }) =>
    /\b(?:refundable deposit|refundable [^.!?]{0,40}deposit|minimum fee|fee (?:starts at|tiers?)|fees? (?:range|vary)|fees? depend|per (?:artist\/per )?(?:day|night|week|month)|different (?:fees|prices)|other time options and prices)\b/iu.test(text)
    || /\b\d+ weeks?\s*[-–:]\s*\d+\s*€[^.!?]{0,100}\b\d+ weeks?\s*[-–:]\s*\d+\s*€/iu.test(text)
    || /\b(?:contract & deposit|precise quotation)\b/iu.test(text));
  const money = status !== "unknown" && distinct.length === 1 && !pricedValue && !variablePrice ? distinct[0] : null;
  return { status, amount: money?.amount ?? null, currency: money?.currency ?? null };
}

type FeeAndSupportFacts = Pick<Opportunity, "applicationFee" | "programFee" | "accommodationStatus" | "studioStatus" | "stipendStatus" | "travelSupportStatus"> & {
  programFeeTerms: string | null;
  mixedProgramFee: boolean;
  accommodationOptional: boolean;
  accommodationCost: "free" | "included" | null;
  studioBoth: boolean;
  scholarshipAvailable: boolean;
  mixedFunding: boolean;
  localTravel: boolean;
  combinedTravelMaterial: boolean;
  stipendAmount: { amount: number; currency: string } | null;
  travelAmount: { amount: number; currency: string } | null;
};

export function sourceFeeAndSupportFacts(sections: SourceDetailSection[]): FeeAndSupportFacts {
  const text = (label: RegExp) => sections.filter((section) => label.test(section.label)).map((section) => section.text);
  // Only explicit evidence from a relevant source section is eligible. Do not
  // infer free lodging from a room type, or funding from a paid programme.
  const housing = text(/^Type of Housing$/iu);
  const studio = text(/^Studios\/Special Equipment$/iu);
  const stipend = text(/^Artist Stipend$/iu).map(singleMoney).filter((value) => value !== null);
  const terms = sections.filter((section) => section.kind === "support" || section.kind === "cost")
    .map((section) => `${section.label}: ${section.text}`).join("\n");
  const housingType = sections.some(({ label, text, sourceUrl }) => /^Type of Housing$/iu.test(label)
    && sourceUrl.startsWith("https://artistcommunities.org/")
    && /^(?:(?:Private housing (?:on|off) campus \(individual apartment\/cabin\/house\)|Private bedroom in a shared housing facility on campus|Shared bedroom)\s*)+$/iu.test(text.trim()));
  const housingDescriptions = text(/^Accommodation$/iu);
  const namedRoom = housingDescriptions.some((value) => /^(?:(?:a |an |\d+ )?(?:private|shared|individual) (?:bedrooms?|rooms?|apartments?|housing|accommodations?)|(?:studio\s*)?private room|different bedrooms|each (?:artist|resident) has (?:a |an )?(?:private|shared|individual) (?:bedroom|room|apartment)|(?:we offer|you will have) (?:a range of |a )?(?:private|shared|individual) (?:rooms?|bedrooms?|accommodation))\b/iu.test(value.trim()));
  const accommodationProvided = housingType || namedRoom
    || housingDescriptions.some(value => /^(?:Accommodation: private bedroom|Residents have private accommodation|Individual artists have private accommodations)\b/iu.test(value))
    || housingDescriptions.some(value => /^(?:Two months of free housing|Your program fee includes a single bedroom|Food, accommodation and access to facilities|The Woodstock AIR residential housing is located)\b/iu.test(value))
    || sections.some(({ kind, text }) => kind === "support" && /^The residency includes:\s*[\s\S]{0,160}Accommodation for the duration of the residency\./iu.test(text))
    || housingDescriptions.some((value) => /^(?:free accommodation at the guest room|Double rooms \(two single beds\) inside the monastery complex)\b/iu.test(value))
    || housingDescriptions.some((value) => /^(?:is )?offered in (?:a |an |the )?[^.!?]{1,100}\b(?:barn|house|apartment|room|building)\b/iu.test(value))
    || housingDescriptions.some((value) => /^(?:Resident )?artists? are accommodated in|^(?:Residents|Artists) will stay in (?:the |a )?(?:self contained |self-contained )?(?:studio house|house|apartment)|^The writer occupies the apartment/iu.test(value))
    || housingDescriptions.some((value) => /^Covered by the [^:]{1,60}:\s*(?:a )?(?:private|shared) (?:bedroom|room|accommodation)\b/iu.test(value))
    || /\b(?<!no )(?<!without )(?:accommodations?|housing|lodging|living quarters) (?:is |are )?(?:provided|included)\b|\b(?:provides?|will provide|offers?|will offer|includes?|covers?)\s*:?[\s-]*(?:(?:full|free|private|shared|comfortable|affordable|off-site|on-site|rented)\s+)*(?:accommodations?|housing|lodging)\b|\b(?:fee|price) (?:includes|covers) the costs:\s*accommodation\b|\b(?:artists|residents|participants) (?:live|stay) (?:in|at) [^.!?\n]{0,100}\b(?:accommodation|apartments?|rooms?|house)\b/iu.test(terms);
  const noHousing = housingDescriptions.some(value => /^(?:Currently, we don’t provide an accomodation|Green Olive Arts does not provide housing|Housing Preference - .*Housing is not included in the Residency Fee and is booked independently)/iu.test(value))
    || housing.some((value) => /^No housing provided$/iu.test(value))
    || /\b(?:accommodation|housing|lodging) (?:is |are )?not (?:provided|included)\b|\b(?:no|without) (?:accommodation|housing|lodging)\b|\b(?:arrange|find|organize|organise) (?:their|your|one's) own (?:accommodation|housing)\b/iu.test(terms);
  const conditionalHousing = /\b(?:accommodation|housing|lodging|rooms?|bedrooms?) (?:is |are )?(?:provided|included|available) (?:only|if|upon|for selected)|\b(?:optional|additional) accommodation\b|\baccommodation\s*\(optional\b|\b(?:accommodation|housing|lodging) (?:may|might|can) be (?:provided|included|available)\b|\b(?:with|including) accommodation\b[^.!?\n]{0,100}\bwithout accommodation\b|\b(?:housing|accommodation) option\b[^.!?\n]{0,100}\b(?:no|without) (?:housing|accommodation)\b/iu.test(terms);
  const accommodationOptional = /\boptional (?:accommodation|housing)\b|\baccommodation\s*\(optional\b|\bwith (?:accommodation|housing)\b[^.!?\n]{0,100}\bwithout (?:accommodation|housing)\b|\b(?:housing|accommodation) option\b[^.!?\n]{0,100}\b(?:no|without) (?:housing|accommodation)\b/iu.test(terms);
  const accommodationSubsidized = /\b(?:accommodation|housing) (?:subsidy|allowance) (?:is |will be )?(?:provided|available)\b|\b(?:artists|residents|participants) (?:will receive|receive) (?:an? )?(?:accommodation|housing) (?:subsidy|allowance)\b/iu.test(terms);
  const workspace = [...text(/^Studio \/ Workspace$/iu), ...sections.filter(({ kind }) => kind === "support")
    .flatMap(({ text }) => [...text.matchAll(/\bStudio \/ Workspace\s*:?[\s-]*([^.!?\n]+)/giu)].map((match) => match[1]))];
  const sharedStudio = workspace.some(value => /^(?:• Shared or Private furnished studio space|Studio H has a large shared studio)\b/iu.test(value))
    || studio.some((value) => /^(?:Shared Studios|Private Studios Shared Studios)\b/iu.test(value))
    || workspace.some((value) => /^(?:Shared (?:studios?|workspaces?)|(?:The |Our )?studio is a shared workspace|(?:The |Our )?shared (?:studio|workspace))\b/iu.test(value))
    || workspace.some(value => /^We offer a [\d,]+ square foot shared studio\b/iu.test(value))
    || workspace.some((value) => /^(?:Shared indoor and outdoor areas|Rehearsal & Work Spaces Residents have scheduled access to shared spaces)\b/iu.test(value))
    || workspace.some((value) => /\b(?:residents|artists) are provided (?:a |an )?worktable in a shared [^.!?\n]{0,40}studio\b|\bshared working (?:area|space)\b/iu.test(value))
    || /\b(?:fee|price) (?:includes|covers) [^.!?]{0,250}\bshared studio (?:space|facilities)\b/iu.test(terms);
  const privateStudio = workspace.some(value => /^• Shared or Private furnished studio space$/iu.test(value))
    || studio.some((value) => /^(?:Private Studios|Shared Studios Private Studios)\b/iu.test(value))
    || workspace.some((value) => /^(?:[-–]\s*)?(?:(?:A )?Private(?:, secure)? (?:art )?(?:studios?|workspaces?)|Each (?:artist|resident) (?:has|will have) (?:a )?private (?:and well equipped )?(?:studio|workspace))\b/iu.test(value))
    || /\b(?:artists|residents|participants) (?:are provided with|will receive|each have) (?:a )?(?:private|individual) (?:studio|workspace)\b/iu.test(terms);
  const genericStudio = workspace.some(value => /^(?:Residents have access to music equipment and instruments|The studio is available Monday to Friday during the day|Access to Visual Arts facilities and a dedicated studio|The ON::View Studio provides 24 hour access|Artists have access to a private, secure studio)\b/iu.test(value))
    || /\b(?:residents|artists|participants) (?:have|are given|are provided with) (?:a |an )?(?:studio|work)(?: space|space)\b|\b(?:private workspace and living quarters provided|(?:residency|fee) includes [^.!?\n]{0,120}studio space|artists are offered [^.!?\n]{0,100}working studios)\b/iu.test(terms)
    || sections.some(({ kind, text }) => kind === "support" && /^The residency includes:\s*[\s\S]{0,700}A workspace for research and experimentation/iu.test(text))
    || workspace.some((value) => /^(?:24\/7 access to \d+[- ]square-foot studio|free using the computer, digital equipment and the dark room)\b/iu.test(value))
    || workspace.some((value) => /\b(?:amenities include|will have access to) [^.!?\n]{0,120}studio\b|\b(?:group studio and work spaces are provided|writers have a room in their apartment to work)\b/iu.test(value));
  const noStudio = /\b(?:no studio (?:space )?(?:is )?provided|studio (?:space )?is not provided|no dedicated (?:traditional )?(?:indoor )?studio facilities)\b/iu.test(terms);
  const livingExpenses = sections.filter(({ kind }) => kind === "support")
    .flatMap(({ text }) => [...text.matchAll(/\b(USD|EUR|GBP) ([\d,.]+) for living expenses\b/gu)])
    .map((match) => singleMoney(`${match[1]} ${match[2]}`)).filter((value) => value !== null);
  const hasStipend = stipend.some((value) => value.amount > 0) || livingExpenses.some((value) => value.amount > 0) || /\b(?:artists|residents|participants) (?:will receive|will be provided with) (?:a |an )?(?:[a-z]+ )?stipend\b|\b(?:program(?:me)?|residency)(?: is free for successful applicants and)? includes (?:a )?(?:[$€£]\s*\d[\d,.]*|\d[\d,.]*\s*[A-Z]{3}) stipend\b/iu.test(terms);
  const noStipend = stipend.some((value) => value.amount === 0) || /\b(?:no (?:artist |living )?stipend (?:is )?(?:provided|available)|stipend is not provided|does not provide (?:a )?stipend)\b/iu.test(terms);
  const noTravel = sections.some(({ kind, label, text }) => kind === "support" && label === "Travel Support"
    && /^(?:All applicants are responsible for their own air, sea, or land transportation|The residents are responsible for their own travel arrangements)/iu.test(text))
    || /\bartists are responsible for their travel expenses\b/iu.test(terms)
    || sections.some(({ kind, label, text }) => kind === "support" && label === "Travel Support"
    && /^Q\d+: What is not covered\?\s*Flight tickets and transportation costs\b/iu.test(text))
    || /\b(?:airfare|travel (?:costs|expenses))[^.!?;]{0,100}\b(?:are|is) not (?:included|covered|provided)\b|\b(?:artists|residents|participants|applicants) (?:are responsible for|are required to pay|must (?:arrange and )?cover) (?:[^.!?;\n]{0,55} )?(?:their own |the costs of their )?(?:travel|transportation|airfare)\b|\b(?:travel|transportation)(?:, [a-z ]+){0,3} (?:are|is) the responsibility of the artist\b|\b(?:the )?(?:residency )?fee does not (?:include|cover)\s*:?[\s-]*(?:international or domestic )?(?:travel (?:costs|expenses)|airfare)\b|\b(?:travel costs and obtaining a visa,? if needed,? are the responsibility of selected residents|does not offer travel stipends|do not have a stipend for travel to and from the residency)\b|\b(?:what(?:’s| is) (?:not included|excluded)|covered by the artist):\s*(?:international or domestic )?(?:travel|airfare)\b/iu.test(terms);
  const travel = sections.some(({ kind, text }) => kind === "support" && /^The residency includes:\s*Round-trip international flights\./iu.test(text)) || /\b(?:travel (?:costs|expenses)|airfare) (?:are|is) (?:fully )?covered(?:[.!?;]|$| by (?:the )?(?:residency|programme?|host|organizer|organiser)\b)|\breimbursed round-trip (?:transportation|travel|airfare)\b/imu.test(terms);
  const partialTravel = /\b(?:travel (?:costs|expenses)|airfare) (?:are|is) partially (?:covered|reimbursed)(?:[.!?;]|$| by (?:the )?(?:residency|programme?|host|organizer|organiser)\b)|\b(?:travel|airfare) (?:of )?up to (?:[A-Z]{3}\s*|[$€£]\s*)?\d[\d,.]*(?:\s*[A-Z]{3})?\s*\(reimbursed\)|\b(?:travel (?:support|allowance|stipend)|airfare) (?:is )?(?:provided|covered|reimbursed) up to\b/imu.test(terms);
  const localTravel = (sections.some(({ kind, label, text }) => kind === "support" && label === "Travel Support" &&
    /^(?:Airport transfer: Pick-up|• Arrival\/departure ground transportation|You do not need a car to undertake a residency at Studio H\..*provides pre-arranged pick-up and drop-off)/iu.test(text)) || /\b(?:covers?|includes?|provides?) (?:[^.!?;\n]{0,80} )?local transportation\b|\ball local transportation\b|\bBus from Athens to Monastery and return to Athens included\b/iu.test(terms))
    && !/\b(?:local transportation|local transport) (?:is )?not (?:included|covered|provided)\b/iu.test(terms);
  const combinedTravelMaterial = text(/^Travel Stipend\/Material Stipends$/iu).some((value) => (singleMoney(value)?.amount ?? 0) > 0);
  const scholarshipAvailable = sections.some(({ kind, text }) => kind === "support" && /^Yes! Cultivate offers two one-month subsidized residency awards/iu.test(text)) || sections.some(({kind, text}) => kind === "support" && /\boffers a limited number of scholarships to artists selected for the Four-Week Residency\b/iu.test(text)) || /\b(?<!no )(?<!not )(?:scholarships? (?:are|is) available|need-based grants are available|offers a limited number of scholarships to artists selected for the Four-Week Residency|(?:offer|offers) (?:a range of |partial or full )?scholarships?|(?:can|may) apply for (?:financial support|a scholarship)|automatically considered for [^.!?\n]{0,60}scholarships?|(?:artists|applicants) (?:can|may) request (?:a |the )?scholarship|every accepted (?:artist|applicant) who requests financial assistance[^.!?\n]{0,120}\breceives\b)\b/iu.test(terms)
    && !/\b(?:do not offer|does not offer|no|not offer|not provide)\s+(?:any )?(?:scholarships?|financial assistance)|\b(?:external|independent) (?:scholarships?|financial support|funding)\b/iu.test(terms);
  const mixedProgramFee = /\b(?:participation is free of charge for selected artists|free residency cohort|free spots?)\b/iu.test(terms)
    && /\b(?:contribution ranging from|subsidized rate|subsidised rate|self[- ]funded)\b/iu.test(terms);
  const mixedFunding = mixedProgramFee || /\bfully[- ]funded\b/iu.test(terms) && /\bself[- ]funded\b/iu.test(terms)
    || /\bfree spots?\b/iu.test(terms) && /\b(?:self[- ]funded|subsidized rate|subsidised rate)\b/iu.test(terms);
  const accommodationFree = housingDescriptions.some(value => /^Two months of free housing\b/iu.test(value))
    || /\b(?:provides?|offers?|will offer) free (?:accommodation|housing)|\b(?:accommodation|housing) (?:is )?provided (?:free of charge|at no cost)\b|\bprovides? housing at no cost\b|\bfree accommodation at the guest room\b/iu.test(terms);
  const accommodationIncluded = housingDescriptions.some(value => /^Your program fee includes a single bedroom\b/iu.test(value))
    || sections.some(({ kind, text }) => kind === "support"
    && /^Q\d+: What does the program fee cover\?\s*Private bedroom accommodation\b/iu.test(text))
    || /\b(?:fee|price|cost)\s+(?:includes?|covers?)\s*:?[\s-]*(?:(?:full|private|shared)\s+)?(?:accommodation|housing|lodging)\b|\b(?:accommodation|housing|lodging) (?:is )?included in (?:the )?(?:standard |residency |program(?:me)? )?(?:price|fee)\b/iu.test(terms);
  const distinctStipends = [...new Map([...stipend, ...livingExpenses].filter((money) => money.amount > 0).map((money) => [`${money.currency}:${money.amount}`, money])).values()];
  const travelLimits = [...terms.matchAll(/\b(?:travel|airfare) (?:of )?up to ([\d,.]+\s*[A-Z]{3}|[A-Z]{3}\s*[\d,.]+|[€£]\s*[\d,.]+)\s*\(reimbursed\)/giu)]
    .map((match) => singleMoney(match[1])).filter((money) => money !== null);
  const distinctTravel = [...new Map(travelLimits.map((money) => [`${money.currency}:${money.amount}`, money])).values()];
  const programFee = feeFact(sections, "program");
  const priceTerms = sections.filter(({ kind, label }) => kind === "cost" && /^(?:Residency Fees?|Program(?:me)? Fees?|Fees and support|Fee Details)$/iu.test(label))
    .flatMap(({ text, label }) => text.split(/(?<=[.!?])\s+|\n+/u).map((sentence) => ({ text: sentence.trim(), label })))
    .filter(({ text: sentence, label }) => sentence.length <= 160 && monetaryMention.test(sentence)
      && (/^(?:Residency Fees?|Program(?:me)? Fees?)$/iu.test(label) || /^(?:(?:The )?(?:residency|program(?:me)?|participation) fees?\b|fees? range from\b|prices? range from\b|(?:[A-Z]{3}\s*)?[$€£]?\s*\d[\d,.]*\s*(?:[A-Z]{3}\b|[$€£]|[–-]))/iu.test(sentence))
      && /(?:^From \d[\d,.]* (?:[A-Z]{3}|Japanese Yen)\b|^\d[\d ]+–\d[\d ]+ CZK\b|^The residency fee is \d+€\/ day \/person$|^\d+ weeks? \/ \d+ rooms?: [A-Z]{3} \d|\b(?:per (?:day|night|week|month|person|artist)|fees? range from|fees? vary|prices? vary)\b|\d\s*[–-]\s*\d|[€£]\s*\d[^.!?]{0,25}\s*\/\s*(?:day|night|week|month))/iu.test(sentence)
      && !/\b(?:application fee|stipend|deposit|scholarship|travel|material(?:s)? fee|fee for meals|food arrangement|actual cost of)\b/iu.test(sentence));
  return {
    applicationFee: feeFact(sections, "application"),
    programFee: mixedProgramFee ? { status: "unknown", amount: null, currency: null } : programFee, mixedProgramFee,
    programFeeTerms: programFee.status === "paid" && programFee.amount === null ? priceTerms[0]?.text ?? null : null,
    accommodationOptional,
    accommodationCost: conditionalHousing || noHousing ? null : accommodationFree ? "free" : accommodationIncluded ? "included" : null,
    studioBoth: privateStudio && sharedStudio && !noStudio,
    scholarshipAvailable,
    mixedFunding,
    localTravel,
    combinedTravelMaterial,
    stipendAmount: distinctStipends.length === 1 && !noStipend ? distinctStipends[0] : null,
    travelAmount: distinctTravel.length === 1 && !noTravel ? distinctTravel[0] : null,
    accommodationStatus: (conditionalHousing || /\b(?:this|the) is an? (?:online|virtual) residency\b/iu.test(terms) ? "unknown" : accommodationSubsidized && !noHousing ? "subsidized" : accommodationProvided && !noHousing ? "provided" : noHousing && !accommodationProvided ? "self_arranged" : "unknown"),
    studioStatus: (noStudio ? sharedStudio || privateStudio || genericStudio ? "unknown" : "not_provided" : privateStudio ? "provided" : sharedStudio ? "shared" : genericStudio ? "provided" : "unknown"),
    stipendStatus: (hasStipend === noStipend ? "unknown" : hasStipend ? "provided" : "not_provided"),
    travelSupportStatus: (noTravel && (travel || partialTravel) ? "unknown" : partialTravel ? "partial" : travel ? "provided" : noTravel ? "not_provided" : "unknown"),
  };
}

// Older source-listed records already contain labelled public excerpts.
// Reuse the same rules while waiting for their next prepared publication.
export function publishedSourceFacts(costDetails: string | null, supportDetails: string | null, sourceUrl: string, requirements: string[] = [], eligibility: string[] = []) {
  const sections: SourceDetailSection[] = [];
  const labels = {
    cost: /^(Application Fee|Entry Fee|Residency Fees?|Program(?:me)? Fees?|Fee Details|Fees and support|Pay by artists \/ Support for artists):\s*([\s\S]+)$/iu,
    support: /^(Artist Stipend|Studios\/Special Equipment|Studio \/ Workspace|Type of Housing|Accommodation|Disciplines, work equipment and assistance|Stipends and Other Support|Support|Grant\/Scholarship\/Other Funding Support Details|Grant\/Scholarship\/Other Funding Support|Travel Stipend\/Material Stipends|Travel Support):\s*([\s\S]+)$/iu,
  };
  for (const [kind, detail] of [["cost", costDetails], ["support", supportDetails]] as const) {
    for (const paragraph of (detail ?? "").split(/\n\s*\n/u)) {
      const match = paragraph.match(labels[kind]);
      if (!match) {
        // The collector also saves complete factual sentences without headings.
        if (!/…|\.\.\./u.test(paragraph) && paragraph.trim() && paragraph.length <= 1800) {
          sections.push({ kind, label: "", text: paragraph.trim(), sourceUrl });
        }
        continue;
      }
      const truncated = /…|\.\.\./u.test(match[2]);
      const text = truncated && kind === "cost" && /^(?:Fee Details|Fees and support)$/iu.test(match[1])
        ? match[2].match(/^.*[.!?](?=\s)/u)?.[0] : truncated ? null : match[2];
      if (text) sections.push({ kind, label: match[1], text, sourceUrl });
    }
  }
  for (const requirement of requirements) {
    if (!/…|\.\.\./u.test(requirement)) sections.push({ kind: "requirements", label: "", text: requirement, sourceUrl });
  }
  for (const condition of eligibility) {
    if (!/…|\.\.\./u.test(condition)) sections.push({ kind: "eligibility", label: "", text: condition, sourceUrl });
  }
  const facts = sourceFeeAndSupportFacts(sections);
  if ((costDetails ?? "").split(/\n\s*\n/u).some((paragraph) => /^(?:Fee Details|Fees and support):/iu.test(paragraph) && /…|\.\.\./u.test(paragraph))
    && !sections.some(({ kind, text }) => kind === "cost" && /(?:^|[.!?]\s+)(?:The )?total (?:program(?:me)?|residency) fee (?:is|of)\s+[^.!?]+[.!?]/iu.test(text))) {
    facts.programFee = { ...facts.programFee, amount: null, currency: null };
  }
  return { ...facts, fundingType: sourceFundingType(sections) };
}
