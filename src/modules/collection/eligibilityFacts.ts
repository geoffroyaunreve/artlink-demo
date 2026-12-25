import type { SourceDetailSection } from "@/modules/collection/schemas";
import type { FundingType } from "@/modules/opportunities/types";

function resolveEvidence(positive: boolean, negative: boolean): boolean | null {
  return positive === negative ? null : positive;
}

const languageCodes: Record<string, string> = {
  english: "en", spanish: "es", french: "fr", german: "de", italian: "it",
  japanese: "ja", chinese: "zh", mandarin: "zh", portuguese: "pt",
  korean: "ko", swedish: "sv", finnish: "fi", dutch: "nl",
};

const languageName = Object.keys(languageCodes).join("|");
const languageList = new RegExp(`^(?:${languageName})(?:(?:\\s*[,/、]\\s*(?:(?:and|or)\\s+)?|\\s+(?:and|or)\\s+|\\s+)(?:${languageName}))*$`, "iu");

function parseLanguages(text: string): string[] {
  const cleaned = text.trim().replace(/^(?:are|is)\s+/iu, "").split(/[.!?](?:\s|$)/u)[0];
  if (!languageList.test(cleaned)) return [];
  return [...new Set(cleaned.toLowerCase().match(new RegExp(`\\b(?:${languageName})\\b`, "gu"))!.map((name) => languageCodes[name]))];
}

export function sourceProgrammeLanguages(sections: SourceDetailSection[]) {
  const lists = sections.flatMap(({ label, text, sourceUrl }) => {
    if (/^Languages$/iu.test(label) && sourceUrl.startsWith("https://artistcommunities.org/")) {
      return [parseLanguages(text.replace(/\bOther\b/giu, "").trim().replace(/\s*[,/]\s*$/u, ""))];
    }
    if (/^(?:Working|Programme|Program|Residency) Languages?$/iu.test(label)) return [parseLanguages(text)];
    if (/^Instruction language$/iu.test(label)) return [parseLanguages(text.replace(/^Instruction language:\s*/iu, ""))];
    const clauses = [...text.matchAll(/\b(?:working|programme|program|residency) languages? (?:of Casa Hechale )?(?:is|are)\s+([^.!?;:\n]+)|\b(?:the )?(?:programme|program|residency) (?:is conducted|takes place|is held) in\s+([^.!?;:\n]+)|\bwe work in\s+([^.!?;:\n]+)/giu)];
    const instruction = /\ball[- ]English supported lessons\b|\blessons (?:are )?supported by (?:a dedicated )?Japanese-English interpreter\b/iu.test(text)
      ? [["en"]] : [];
    return [...clauses.map((match) => parseLanguages(match[1] ?? match[2] ?? match[3])), ...instruction];
  }).filter((list) => list.length);
  return lists.length && lists.every((list) => [...list].sort().join(",") === [...lists[0]].sort().join(",")) ? lists[0] : [];
}

export function sourceRequiredSpokenLanguages(sections: SourceDetailSection[]) {
  const pattern = new RegExp(`\\b(?:working knowledge of|proficiency in|fluency in) (${languageName}) (?:is|are) (?:required|mandatory)\\b|\\b(?:applicants|artists|residents) must speak (${languageName})\\b|\\bability to (?:speak and read|communicate effectively in) (?:either )?([^.!?;:\\n]+)|\\b(?:applicants|artists|residents) (?:will need to|must) show proof of (${languageName}) language skills\\b`, "giu");
  const codes = sections.filter(({ text }) => !/\b(?:no (?:language|English|French|Spanish|German) (?:requirement|skills?)|not required|not mandatory)\b/iu.test(text))
    .flatMap(({ text }) => [...text.matchAll(pattern)].flatMap((match) => parseLanguages((match[1] ?? match[2] ?? match[3] ?? match[4]).replace(/\s+at a conversational level$/iu, ""))));
  const alternatives = sections.flatMap(({ text }) =>
    [...text.matchAll(/\bapplicants must be able to communicate and work in ([a-z]+ or [a-z]+), which is an essential requirement of the residency\b/giu)]
      .flatMap((match) => parseLanguages(match[1])));
  const specificAbility = sections.filter(({ kind }) => kind === "eligibility").flatMap(({ text }) =>
    [
      ...[...text.matchAll(/\bAccepted artists must speak basic (English)\b/giu)].flatMap(match => parseLanguages(match[1])),
      ...[...text.matchAll(/\bHave sufficient (English) proficiency to participate in lessons\b/giu)].flatMap(match => parseLanguages(match[1])),
    ]);
  const explicitAbility = sections.filter(({ kind }) => kind === "eligibility")
    .flatMap(({ text }) => [...text.matchAll(/^Ability to communicate in ([a-z]+ or [a-z]+)\.$/gimu)]
      .flatMap((match) => parseLanguages(match[1])));
  return [...new Set([...codes, ...alternatives, ...explicitAbility, ...specificAbility])];
}

export function sourceEligibilityFacts(sections: SourceDetailSection[]) {
  const eligibility = sections.filter(({ kind }) => kind === "eligibility" || kind === "requirements");
  const values = (label: RegExp) => eligibility.filter((section) => label.test(section.label)).map((section) => section.text.trim());
  const text = eligibility.map((section) => section.text).join("\n");
  const comparable = text.replace(/[\u2010-\u2015]/gu, "-");
  const countryFields = values(/^Country of (?:Residence|Citizenship)$/iu);
  const internationalListing = eligibility.some((section) => section.kind === "eligibility" && /^Eligibility$/iu.test(section.label)
    && /^Type:\s*International\s+Eligible Applicant Types:/iu.test(section.text)
    && section.sourceUrl.startsWith("https://opportunities.wearecreativewest.org/"));
  const worldwide = /\b(?:Studio H welcomes artists from Canada and around the world|Our residency spaces are available to both Moroccan and international creatives)\b/iu.test(comparable)
    || /\b(?:domestic and international applications are welcome|we are accepting national and international applications|local, national, and international [^.!?\n]{0,160}artists are eligible to apply)\b/iu.test(comparable)
    || internationalListing || countryFields.some((value) => /^(?:Open to artists based anywhere in the world|Open to artists of all nationalities|All nationalities|Worldwide|Any country)$/iu.test(value))
    || /\b(?:open to|welcomes? applications from) [^.!?\n]{0,130}\b(?:(?:based )?anywhere in the world|from all over the world|from around the world|from any country|worldwide|of (?:any|all) nationalit(?:y|ies))\b/iu.test(comparable)
    || /\b(?:international artists (?:are welcome|are encouraged to apply)|(?:open to|welcomes?) (?:local, national and international|national and international|international) artists)\b/iu.test(comparable)
    || /\bartists of all nationalities are welcome to apply\b/iu.test(comparable)
    || /\b(?:the (?:call|program(?:me)?|residency) is open internationally to (?:artists|creatives)|artists (?:from anywhere in the world may apply|may apply from anywhere in the world)|welcomes? [^.!?\n]{0,65}artists from [^.!?\n]{0,65} and around the world)\b/iu.test(comparable);
  const restrictedCountries = /\bIf you require a visitor visa, apply to Studio H once the visa has been granted\b/iu.test(comparable)
    || countryFields.some((value) => !/^(?:Open to artists based anywhere in the world|Open to artists of all nationalities|All nationalities|Worldwide|Any country)$/iu.test(value))
    || /\b(?:provided (?:that )?they (?:live|reside)|(?:who|that) (?:live|reside|are based|have lived|have resided) in|(?:open to|eligible) [^.!?\n]{0,55}(?:based|residing) in|(?:U\.S\.|US|United States) citizen or permanent resident|(?:applicants|artists) must (?:be (?:citizens|nationals|residents|based)|(?:reside|live) in)\b|only (?:open to |available to )?[^.!?\n]{0,90}(?:citizens|nationals|residents|artists based)|(?:nationals|residents|citizens) (?:of|in) [^.!?\n]{0,65}(?:countries|country|region)|(?:citizen|citizenship) or permanent resident|only from artists holding passports|international applicants must submit proof of eligibility to work|open to (?:UK and US|US and UK) citizens and long-term residents|who have been a resident of|currently live in the territories of|applicants must live within)\b/iu.test(comparable);
  const countryExceptions = /\b(?:all nationalities|anywhere in the world|worldwide|international artists)[^.!?\n]{0,100}\b(?:except|excluding|only if|provided that|subject to residency)\b|\bnot open to [^.!?\n]{0,100}\b(?:worldwide|all nationalities|anywhere in the world)\b/iu.test(comparable);
  const domesticOnly = /\bWoodstock AIR is only open to US-based applicants\b/iu.test(comparable)
    || countryFields.some((value) => /^Only open to artists based in country the program is located$/iu.test(value))
    || /\b(?:international (?:applicants|artists) (?:are not eligible|cannot apply|are not accepted)|no international (?:applicants|artists)|not open to international (?:applicants|artists))\b/iu.test(comparable);
  const acceptsInternational = domesticOnly ? (worldwide ? null : false)
    : worldwide && !restrictedCountries && !countryExceptions ? true : null;

  const studentYes = /\b(?:(?<!non-)students? (?:are eligible(?: to apply)?|may apply|are welcome to apply|are encouraged to apply)|(?:applicants|artists) who are enrolled in (?:undergraduate|graduate|doctoral)[^.!?\n]{0,100}\bare eligible to apply|(?:open to|welcomes?) (?:currently enrolled )?students?|(?:open to|welcomes?) (?:senior BFA|MFA|BFA|graduate|doctoral|undergraduate) students?|(?:we are|the residency is) open to students?, (?:professionals|artists)|(?:all residency categories are open: [^.!?\n]{0,100}student artist fellow)|(?:graduate|doctoral) (?:[&a-z ]{0,25} )?students?,? (?:and [^.!?\n]{0,75} )?may apply)\b/iu.test(comparable);
  const studentNo = /\bapplicants must be individual artists, 18 or older, and not currently enrolled in an institutional program of study\b/iu.test(comparable)
    || /\b(?:no students? (?:may apply|are eligible)|not open to students?|students? (?:are not eligible|cannot apply|may not apply)|(?:undergraduate(?: or graduate)?|graduate(?: or undergraduate)?) students? (?:are not eligible|cannot apply)|(?:applicants|artists|residents) (?:cannot|must not|may not) be (?:currently )?enrolled in (?:an? )?(?:undergraduate|graduate|a degree)[^.!?\n]{0,100}|(?:cannot|must not|may not) be (?:currently )?enrolled in an? institutional program(?:me)? of study)\b/iu.test(comparable);
  // A restriction that only applies to undergraduates does not answer whether
  // graduate students may apply. Keep the broad field unknown in those cases.
  const excludesOnlySomeStudents = /\b(?:undergraduates? (?:are not eligible|cannot apply)|(?:cannot|must not|may not) be (?:currently )?enrolled in (?:an? )?undergraduate (?!or graduate|and graduate)|students? who are enrolled in (?:an? )?(?:undergraduate|master(?:s|’s|'s)?|graduate)[^.!?\n]{0,100}are not eligible)\b/iu.test(comparable);
  const conditionalStudents = /\bstudents? (?:may apply|are eligible(?: to apply)?|are welcome to apply)\s+(?:only|if|provided|unless)\b/iu.test(comparable);
  const studentRestrictions = excludesOnlySomeStudents || conditionalStudents
    || /\b(?:applicants|artists|students) [^.!?\n]{0,100}enrolled in [^.!?\n]{0,100}(?:must complete|must graduate|not eligible|with the exception of|during their program year)\b/iu.test(comparable);
  const acceptsStudents = studentRestrictions ? null : resolveEvidence(studentYes, studentNo);

  const stages = values(/^Stage of Career$/iu);
  const emergingYes = /\bWe aim to select applicants from all ages, backgrounds, identities, and stages of practice\b/iu.test(comparable)
    || /\bboth established and emerging artists may apply\b/iu.test(comparable)
    || stages.some((value) => /^(?:Any stage of career(?: Emerging Mid-career Established)?|Emerging(?: Mid-career)?(?: Established)?)$/iu.test(value))
    || /\b(?:open to|welcomes?|invites?|dedicated to) [^.!?\n]{0,65}\b(?:emerging|early-career)\b[^.!?\n]{0,75}\bartists\b/iu.test(comparable)
    || /\b(?:emerging|early-career)[^.!?\n]{0,90}\bartists (?:are eligible|are welcome|are encouraged to apply)\b/iu.test(comparable)
    || /\b(?:artists )?at all stages of their careers\b/iu.test(comparable)
    || /\b(?:open to emerging,? (?:mid-career,? and |and )established artists|artists (?:at all career stages|at all stages of their practice|of any level of experience)|(?:open to|welcomes?) artists[^.!?\n]{0,100}\bof any level of experience|emerging and (?:established|professional) artists are welcome)\b/iu.test(comparable);
  const emergingNo = stages.some((value) => /^(?:Mid-career(?: Established)?|Established|Mid-career\s*[/,]\s*Established)$/iu.test(value))
    || /\b(?:(?:emerging|early-career) artists (?:are not eligible|cannot apply)|not open to (?:emerging|early-career) artists)\b/iu.test(comparable);
  const emergingRestriction = /\b(?:emerging|early-career) artists (?:are eligible|may apply|are welcome)[^.!?\n]{0,50}\b(?:only if|provided|unless)\b/iu.test(comparable);
  const suitableForEmergingArtists = emergingRestriction ? null : resolveEvidence(emergingYes, emergingNo);

  const explicitLanguages = values(/^Application Languages?$/iu).map(value => parseLanguages(value.replace(/^Application languages? (?:are|is)\s+/iu, "")));
  // Only statements about the application itself count. Programme working
  // languages and bilingual descriptions do not determine submission language.
  const languageClauses = [...text.matchAll(/\b(?:applications? (?:must|should|can|may) be (?:written|submitted)|applications? (?:are accepted|accepted)|applications?(?= in)|(?:submit|prepare) (?:all |the following )?(?:application )?materials) in (?:both )?([^.!?:;\n]+)/giu)];
  explicitLanguages.push(...languageClauses.map((match) => parseLanguages(match[1].split(/,?\s+(?:including:|including|we will consider|we consider)\b/iu)[0])));
  // Distinct, explicitly labelled versions of the actual application form.
  for (const section of eligibility.filter(({ kind }) => kind === "requirements")) {
    const formLinks = [...section.text.matchAll(new RegExp(`\\bApplication link (${languageName}) (https:\\/\\/(?:forms\\.gle\\/[A-Za-z0-9]+|docs\\.google\\.com\\/forms\\/[^\\s]+))`, "giu"))];
    if (formLinks.length > 1 && new Set(formLinks.map(match => match[2])).size === formLinks.length) {
      explicitLanguages.push([...new Set(formLinks.flatMap(match => parseLanguages(match[1])))]);
    }
  }
  const languages = explicitLanguages.filter((list) => list.length);
  const applicationLanguages = languages.length && !/\b(?:applications? (?:in|written in) [^.!?\n]{0,50} (?:are|will) not (?:accepted|considered))\b/iu.test(text) && languages.every((list) => [...list].sort().join(",") === [...languages[0]].sort().join(","))
    ? languages[0] : [];

  return { acceptsInternational, acceptsStudents, suitableForEmergingArtists, applicationLanguages,
    internationalRestricted: acceptsInternational === null && (restrictedCountries || countryExceptions),
    studentRestricted: acceptsStudents === null && studentRestrictions,
    emergingRestricted: suitableForEmergingArtists === null && emergingRestriction,
  };
}

export function sourceFundingType(sections: SourceDetailSection[]): FundingType {
  const terms = sections.filter(({ kind }) => kind === "cost" || kind === "support").map(({ text }) => text).join("\n");
  const patterns: Array<[FundingType, RegExp]> = [
    ["fully_funded", /(?:^|[.!?\n]\s*)(?:The )?(?:residency|program(?:me)?) is fully[- ]funded(?=[.!?\n]|$)|\bApplications now open, for fully funded residencies\b|\brecipients of a week-long, fully funded fellowship\b|^The ON::View Artist Residency is fully funded\b/imu],
    ["partially_funded", /(?:^|[.!?\n]\s*)(?:(?:The )?(?:residency|program(?:me)?) is|All residencies are) partially[- ](?:funded|subsidized|subsidised)(?: by [^.!?\n]+)?(?=[.!?\n]|$)/imu],
    ["self_funded", /(?:^|[.!?\n]\s*)(?:SUPPORT:\s*)?(?:(?:This|It) is a self-funded (?:residency(?: program)?|open-call program)|The residency is self-funded|Self-funded)(?=[.!?\n]|$)|\b(?:visiting artists|artists|residents|participants) are responsible for all costs associated with their residency\b|^The RePAIR Program is for self-funded artists|^Studio H does not provide direct funding to artists|\bAll residencies are artist funded\b/imu],
  ];
  const matched = patterns.filter(([, pattern]) => pattern.test(terms)).map(([type]) => type);
  // Mixed tiers and conditional scholarships cannot characterize every place.
  const explicitlyMixed = /\b(?:free spots?|funded fellowships?|self-funded residency at|scholarships? (?:may be|are) available|fully[- ]funded or self-funded|depending on funding)\b/iu.test(terms);
  return matched.length === 1 && !explicitlyMixed ? matched[0] : "unknown";
}
