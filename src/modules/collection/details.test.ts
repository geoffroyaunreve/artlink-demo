import { describe, expect, it } from "vitest";
import { extractSourceDetails, publicSourceDetails, sourceDetailValues } from "@/modules/collection/details";
import { sourceProgrammeLanguages, sourceRequiredSpokenLanguages } from "@/modules/collection/eligibilityFacts";
import { publishedSourceFacts } from "@/modules/collection/feeFacts";
import { parseArticle } from "@/modules/collection/onTheMove";
import { enrichLinkedApplication, parsePublicApplication } from "@/modules/collection/linkedDetails";
import { creativeWestExactDeadline } from "@/modules/collection/platforms";

const sourceUrl = "https://resartis.org/open-call/test-residency/";

describe("source-reported residency details", () => {
  it("recovers explicit free application links and labelled application form languages", () => {
    const extract = (bodyText: string) => sourceDetailValues({ sourceUrl, bodyText });
    expect(extract("Application information Applications must be submitted through the online application form available on the host website or apply for free via: https://forms.gle/Example123").applicationFee.status).toBe("free");
    expect(extract("Application information Applicants cannot apply for free via: https://forms.gle/Example123").applicationFee.status).toBe("unknown");
    expect(extract("Application information Apply for free via: https://forms.gle/Example123. The application fee is €25.").applicationFee.status).toBe("unknown");
    expect(extract("Application information Application link English https://forms.gle/English123 Application link Italian https://forms.gle/Italian123").applicationLanguages).toEqual(["en", "it"]);
    expect(extract("Application information Application link English https://forms.gle/Example123 Application link Italian https://forms.gle/Example123").applicationLanguages).toEqual([]);
  });

  it("retrieves explicit language conditions from flattened residency descriptions", () => {
    const extract = (bodyText: string) => sourceDetailValues({ sourceUrl, bodyText });
    const spoken = extract("Expectations towards the artist Participation in the group chat. Ability to communicate in English or Japanese. Application information Apply online.");
    expect(sourceRequiredSpokenLanguages(spoken.sections)).toEqual(["en", "ja"]);
    expect(sourceProgrammeLanguages(extract("All-English supported lessons with a dedicated interpreter. Application information Apply online.").sections)).toEqual(["en"]);
    const unrelated = extract("Application information Apply online. Post navigation Next residency. Ability to communicate in English or Japanese.");
    expect(sourceRequiredSpokenLanguages(unrelated.sections)).toEqual([]);
  });
  it("honors an explicit Pacific deadline across winter and daylight saving time without inventing missing times", () => {
    expect(creativeWestExactDeadline("Our application deadline is 12/7/2026, 11:59pm Pacific Time.")?.at)
      .toBe("2026-12-08T07:59:00.000Z");
    expect(creativeWestExactDeadline("Application deadline: 7/7/2026, 11:59 pm Pacific Time")?.at)
      .toBe("2026-07-08T06:59:00.000Z");
    expect(creativeWestExactDeadline("Deadline: December 7, 2026")).toBeNull();
  });
  it("reads public form instructions without submitting or treating personal questions as eligibility", () => {
    const form = parsePublicApplication(`<body><h3>First name</h3><input><h3>Upload a portfolio (3 to 5 works).</h3><p>Size limit: 10 MB</p><h3>Are you available for the full residency 15-28 January 2027?</h3><h3>Gender</h3></body>`, "https://tally.so/r/Example");
    expect(form.details.map((entry) => entry.kind)).toEqual(["requirements", "duration"]);
    expect(form.details[0].text).toContain("10 MB");
    expect(form.closed).toBe(false);
  });

  it("does not follow arbitrary, credential-bearing or private application URLs", async () => {
    const item = parseArticle(`<main><h1>Test Residency</h1><div class="region-content"><div class="field--name-body">An artist residency.</div></div></main>`,
      { sourceUrl: "https://on-the-move.org/news/test-residency", title: "Test Residency", sourceCategories: ["Residencies"] });
    let calls = 0;
    const input = { ...item, officialLinkCandidates: ["https://127.0.0.1/r/test", "https://tally.so.evil.example/r/test", "https://user@tally.so/r/test"] };
    expect(await enrichLinkedApplication(input, async () => { calls += 1; return ""; })).toEqual(input);
    expect(calls).toBe(0);
  });
  it("retains labelled duration, actual fees, support and application documents", () => {
    const bodyText = "Duration of residency One to three months. Accommodation A private studio is available. Fees and support The cost is 1500€ / month including accommodation and meals. Application information The application folder should include a CV, project proposal and portfolio. Post navigation Unrelated call";
    const values = sourceDetailValues({ bodyText, sourceUrl });
    expect(values.duration).toContain("One to three months");
    expect(values.cost).toContain("1500€ / month");
    expect(values.support).toContain("private studio");
    expect(values.requirements.join(" ").toLowerCase()).toContain("portfolio");
    expect(values.requirements.join(" ")).not.toContain("Unrelated call");
    expect(values.programFee.status).toBe("paid");
    expect(values.applicationFee.status).toBe("unknown");
  });

  it("reads ACA fields without confusing participation fees with an application fee", () => {
    const bodyText = "Residency Length 8 weeks Languages English Meals Provided Residents have access to shared kitchen. Type of Housing Private bedroom. Additional Eligibility Information Open to artists aged 21 and older. Artist Stipend 1200 US Dollar (USD) Residency Fees 0 US Dollar (USD) Fee Details Travel is paid by the resident. Application Fee 25 US Dollar (USD) Application Type Open application";
    const values = sourceDetailValues({ bodyText, sourceUrl });
    expect(values.duration).toContain("8 weeks");
    expect(values.programFee.status).toBe("free");
    expect(values.applicationFee.status).toBe("paid");
    expect(values.eligibility.join(" ")).toContain("21 and older");
    expect(values.support).toContain("1200 US Dollar");
  });

  it("recognizes explicit accommodation descriptions while holding mixed and conditional options", () => {
    const extract = (bodyText: string, url = sourceUrl) => sourceDetailValues({ bodyText, sourceUrl: url }).accommodationStatus;
    expect(extract("Type of Housing Private bedroom in a shared housing facility on campus", "https://artistcommunities.org/directory/open-calls/test")).toBe("provided");
    expect(extract("Accommodation Private room in a shared apartment.")).toBe("provided");
    expect(extract("Fees and support The fee includes accommodation.")).toBe("provided");
    expect(extract("Accommodation Each artist has a private bedroom. Artists choosing the studio-only option arrange their own housing.")).toBe("unknown");
    expect(extract("Accommodation No housing provided.")).toBe("self_arranged");
    expect(extract("Accommodation This is an online residency. No accommodation is provided.")).toBe("unknown");
    expect(extract("Accommodation Private rooms are available only if requested.")).toBe("unknown");
    const options = sourceDetailValues({ sourceUrl, bodyText: "Accommodation two places with accommodation and four without accommodation." });
    expect(options.accommodationStatus).toBe("unknown");
    expect(options.accommodationOptional).toBe(true);
    expect(extract("Accommodation Artists will receive a housing allowance.")).toBe("subsidized");
  });

  it("recovers fee and support facts from explicitly labelled source text", () => {
    const extract = (bodyText: string, url = sourceUrl) => sourceDetailValues({ bodyText, sourceUrl: url });
    expect(extract("Fee Details There is no fee to apply for this residency.").applicationFee.status).toBe("free");
    expect(extract("Entry Fee $0", "https://opportunities.wearecreativewest.org/cafe/123").applicationFee.status).toBe("free");
    expect(extract("Entry Fee $35", "https://opportunities.wearecreativewest.org/cafe/123").applicationFee).toEqual({ status: "paid", amount: null, currency: null });
    expect(extract("Entry Fee $35").applicationFee.status).toBe("unknown");
    expect(extract("Studio / Workspace The studio is a shared workspace.").studioStatus).toBe("shared");
    expect(extract("Studio / Workspace Each resident has a private workspace.").studioStatus).toBe("provided");
    expect(extract("Stipends and Other Support Artists will be provided with a small stipend.").stipendStatus).toBe("provided");
    expect(extract("Stipends and Other Support The host does not provide a stipend.").stipendStatus).toBe("not_provided");
    expect(extract("Travel Support Travel expenses are fully covered.").travelSupportStatus).toBe("provided");
    expect(extract("Travel Support Travel of up to 500 EUR (reimbursed).").travelSupportStatus).toBe("partial");
    expect(extract("Travel Stipend/Material Stipends 500 US Dollar (USD)").travelSupportStatus).toBe("unknown");
    expect(extract("Fee Details All residencies are partially-subsidized by NACL.").fundingType).toBe("partially_funded");
  });

  it("preserves precise support subtypes, values and source context", () => {
    const facts = publishedSourceFacts("Fees and support: The residency fee is €30 per day. The fee includes accommodation. Applicants can apply for a scholarship. Artists are responsible for their own travel to the site. The foundation covers local transportation.",
      "Artist Stipend: 500 Euro (EUR)\n\nStudios/Special Equipment: Private Studios Shared Studios\n\nTravel Stipend/Material Stipends: 200 Euro (EUR)", sourceUrl,
      ["To enter the review process, the application fee is €25."]);
    expect(facts.applicationFee).toEqual({ status: "paid", amount: 25, currency: "EUR" });
    expect(facts.programFeeTerms).toBe("The residency fee is €30 per day.");
    expect(facts.programFee.amount).toBeNull();
    expect(facts.accommodationCost).toBe("included");
    expect(facts.studioBoth).toBe(true);
    expect(facts.scholarshipAvailable).toBe(true);
    expect(facts.stipendAmount).toEqual({ amount: 500, currency: "EUR" });
    expect(facts.travelSupportStatus).toBe("not_provided");
    expect(facts.localTravel).toBe(true);
    expect(facts.combinedTravelMaterial).toBe(true);
    expect(publishedSourceFacts("Fee Details: The residency fee is 500 EUR. A food arrangement costs €14 per day.", null, sourceUrl).programFeeTerms).toBeNull();
    expect(publishedSourceFacts("Fee Details: We do not offer scholarships. Artists can apply for external financial support.", null, sourceUrl).scholarshipAvailable).toBe(false);
    expect(publishedSourceFacts("Fee Details: A Fully Funded Fellowship and a Self-Funded option are offered.", null, sourceUrl).mixedFunding).toBe(true);
    expect(publishedSourceFacts(null, "Accommodation: Covered by the host: private bedroom, private studio. Covered by the Artist: travel, food and supplies.", sourceUrl).accommodationStatus).toBe("provided");
    expect(publishedSourceFacts(null, "Travel Stipend/Material Stipends: 500 Euro (EUR)", sourceUrl).travelSupportStatus).toBe("unknown");
    expect(publishedSourceFacts(null, "Travel Support: Travel of up to 500 EUR (reimbursed).", sourceUrl).travelAmount).toEqual({ amount: 500, currency: "EUR" });
    const language = sourceDetailValues({ sourceUrl, bodyText: "Eligibility Working knowledge of English is required. Applications must be submitted in French." });
    expect(sourceRequiredSpokenLanguages(language.sections)).toEqual(["en"]);
    expect(language.applicationLanguages).toEqual(["fr"]);
    expect(sourceProgrammeLanguages(sourceDetailValues({ sourceUrl, bodyText: "Eligibility Japanese is not required. We work in English and Japanese." }).sections)).toEqual(["en", "ja"]);
    expect(sourceRequiredSpokenLanguages(sourceDetailValues({ sourceUrl, bodyText: "Eligibility Language: Ability to communicate effectively in either Japanese or English." }).sections)).toEqual(["ja", "en"]);
    expect(sourceRequiredSpokenLanguages(sourceDetailValues({ sourceUrl, bodyText: "Eligibility English is not required." }).sections)).toEqual([]);
  });

  it("extracts the stated total and support for a paid residency, without treating installments as fees or accommodation as a grant", () => {
    const values = sourceDetailValues({ sourceUrl, bodyText: "Studios/Special Equipment Shared Studios Exhibition / Installation Space Type of Housing Private bedroom in a shared housing facility on campus Artist Stipend 0 US Dollar (USD) Residency Fees 3240 US Dollar (USD) Fee Details The total program fee is USD 3,240. An enrollment fee of USD 360 is followed by 12 monthly installments of USD 240. The fee covers full accommodation and daily meals. Airfare, personal expenses, and art materials are not included. Application Fee 0 US Dollar (USD)" });
    expect(values.programFee).toEqual({ status: "paid", amount: 3240, currency: "USD" });
    expect(values.applicationFee).toEqual({ status: "free", amount: 0, currency: "USD" });
    expect(values.accommodationStatus).toBe("provided");
    expect(values.studioStatus).toBe("shared");
    expect(values.stipendStatus).toBe("not_provided");
    expect(values.travelSupportStatus).toBe("not_provided");
  });

  it("only records a single explicit amount and currency; ranges, recurring prices and conflicts stay in the source note", () => {
    const extract = (bodyText: string) => sourceDetailValues({ sourceUrl, bodyText });
    expect(extract("Fee Details The total program fee is USD 3,240. An installment of USD 240 is payable monthly.").programFee).toEqual({ status: "paid", amount: 3240, currency: "USD" });
    expect(extract("Fees and support The programme fee is €500.").programFee).toEqual({ status: "paid", amount: 500, currency: "EUR" });
    for (const text of ["Residency Fees 300 EUR per week", "Residency Fees 300–500 EUR", "Residency Fees $300", "Residency Fees 300 EUR Fee Details The total program fee is EUR 600."]) {
      expect(extract(text).programFee).toMatchObject({ status: "paid" });
      expect(extract(text).programFee.amount ?? null).toBeNull();
    }
    expect(extract("Fees and support The programme fee is EUR 500.50.").programFee).toEqual({ status: "paid", amount: 500.50, currency: "EUR" });
    expect(extract("Fees and support The residency is free for successful applicants and includes a €500 stipend.").programFee).toEqual({ status: "free", amount: null, currency: null });
    expect(extract("Fees and support 10,000 CZK (€400) per week.").programFee).toEqual({ status: "paid", amount: null, currency: null });
    expect(extract("Residency Fees 50 US Dollar (USD) Fee Details Ucross Fellows provide a refundable $50 deposit at the beginning of their residency.").programFee)
      .toEqual({ status: "unknown", amount: null, currency: null });
    expect(extract("Residency Fees 105 US Dollar (USD) Fee Details The program requests a payment of $105 per day.").programFee)
      .toEqual({ status: "paid", amount: null, currency: null });
    expect(extract("Residency Fees 600 Euro (EUR) Fee Details 2 weeks - 600 € 3 weeks - 900 € 4 weeks - 1200 €.").programFee)
      .toEqual({ status: "paid", amount: null, currency: null });
    expect(extract("Grant/Scholarship/Other Funding Support Details A scholarship of USD 900 may be available.").programFee.status).toBe("unknown");
    expect(extract("Fees and support There is no application fee. The residency fee is 500 EUR.").applicationFee.status).toBe("free");
    expect(extract("Type of Housing No housing provided Studios/Special Equipment Shared Studios Artist Stipend 500 US Dollar (USD) Travel Stipend/Material Stipends 200 US Dollar (USD)").travelSupportStatus).toBe("unknown");
    expect(extract("Accommodation may be provided upon request. Artists may receive a stipend. Travel expenses may be covered.").accommodationStatus).toBe("unknown");
  });

  it("extracts explicit application checklists even when directory markup joins headings and sentences", () => {
    const application = "Notification: Two weeks after Due dateTo complete your application, please have the following materials ready:– Contact Information – Artist Statement – Residency Proposal – Current CV – Portfolio (PDF, maximum 10MB) If you have any questions, please contact the studio. Deadline December 20, 2026";
    const values = sourceDetailValues({ bodyText: application, sourceUrl });
    expect(values.requirements.join(" ").toLowerCase()).toContain("portfolio");
    expect(values.requirements.join(" ")).toContain("CV");
    expect(values.requirements.join(" ")).toContain("10MB");
    expect(values.requirements.join(" ")).not.toContain("Deadline December");
    const list = sourceDetailValues({ bodyText: "Additional Eligibility Information Artists must be over 21. Send the following information to the studio - Full name - Email - Accommodation: Would you like to stay at our house? - Brief description of your project - Online portfolio or 5-6 pictures of your work Artist Stipend 0 EUR", sourceUrl });
    expect(list.requirements.join(" ").toLowerCase()).toContain("portfolio");
    expect(list.requirements.join(" ")).not.toContain("Artist Stipend");
    expect(list.eligibility.join(" ")).toContain("over 21");
  });

  it("retains explicit eligibility invitations including attached residence restrictions", () => {
    for (const bodyText of ["Artists of all nationalities are welcome to apply, provided they live in China.", "The residency is open to both experienced glassmakers and complete beginners.", "The residency is open for visual artists, musicians, writers."]) {
      const values = sourceDetailValues({ bodyText, sourceUrl });
      expect(values.eligibility.join(" ")).toContain(bodyText);
    }
    expect(sourceDetailValues({ bodyText: "Artists share a studio. A portfolio of past residents is available online.", sourceUrl }).requirements).toEqual([]);
  });

  it("retains AIR_J residency and qualification sections without turning provided housing into free participation", () => {
    const bodyText = "Description A research residency. Residency location Japan Residency period One term (four weeks) to three terms (twelve weeks). Qualification Open to artists of any nationality. Pay by artists / Support for artists The fee is JPY280000 per term and includes a house. Selection process Submit a portfolio and CV. Contact office@example.org";
    const values = sourceDetailValues({ bodyText, sourceUrl });
    expect(values.duration).toContain("four weeks");
    expect(values.eligibility.join(" ")).toContain("any nationality");
    expect(values.requirements.join(" ").toLowerCase()).toContain("portfolio");
    expect(values.requirements.join(" ")).toContain("CV");
    expect(values.applicationFee.status).toBe("unknown");
  });

  it("retains narrative support evidence without claiming unmentioned fees are free", () => {
    const values = sourceDetailValues({ sourceUrl, bodyText: "The residency is dedicated to emerging artists from Ghana. Support Travel from home to Ghana All local transportation Accommodation Meals" });
    expect(values.support).toContain("Travel from home");
    expect(values.eligibility.join(" ")).toContain("emerging artists");
    expect(values.applicationFee.status).toBe("unknown");
    expect(values.programFee.status).toBe("unknown");
  });

  it("retains narrative durations and applicant restrictions rather than treating them as missing", () => {
    const bodyText = "The project welcomes emerging and mid-career artists who are nationals or residents in a Creative Europe country. It offers a three-week residency (October/November 2027).";
    const values = sourceDetailValues({ sourceUrl, bodyText });
    expect(values.duration).toContain("three-week residency");
    expect(values.eligibility.join(" ")).toContain("Creative Europe country");
    const labelled = sourceDetailValues({ sourceUrl, bodyText: "Country of Residence Open to artists based anywhere in the world Family Friendly N/A Stage of Career Emerging" });
    expect(labelled.eligibility.join(" ")).toContain("anywhere in the world");
    const dated = sourceDetailValues({ sourceUrl, bodyText: "An artistic residency in Santiago, Chile, from 15 March – 15 April 2027." });
    expect(dated.duration).toContain("15 March – 15 April 2027");
  });

  it("prioritizes actual eligibility restrictions over directory metadata and repeated navigation", () => {
    const bodyText = "Location Eligibility Type: Unspecified Eligible Applicant Types: Artist. Application Requirements Submit a CV and portfolio. Eligibility Criteria Artists are selected by artistic merit. Residents cannot be undergraduates, must be at least 21 years old, and must reside on-site. Terms to Apply View legal agreement";
    const values = sourceDetailValues({ sourceUrl, bodyText });
    expect(values.eligibility.join(" ")).toContain("cannot be undergraduates");
    expect(values.eligibility.join(" ")).toContain("at least 21");
    expect(values.eligibility.join(" ")).not.toContain("Unspecified");
    expect(values.eligibility.join(" ")).not.toContain("legal agreement");
  });

  it("preserves the end of every collected application section and keeps source links", () => {
    const kinds = ["duration", "cost", "support", "requirements", "eligibility"] as const;
    const details = kinds.map((kind) => ({ kind, label: kind, text: ("Evidence ".repeat(100) + "Final condition.").trim(), sourceUrl }));
    const published = publicSourceDetails({ sourceUrl, bodyText: "", details });
    expect(published).toEqual(details);
    expect(extractSourceDetails("", sourceUrl)).toEqual([]);
    const data = sourceDetailValues({ sourceUrl, bodyText: "", details });
    expect(data.cost).toMatch(/Final condition\.$/u);
    expect(data.support).toMatch(/Final condition\.$/u);
    expect(data.requirements[0]).toMatch(/Final condition\.$/u);
    expect(data.eligibility[0]).toMatch(/Final condition\.$/u);
  });

  it("records an explicit On the Move closing banner even when the article body omits it", () => {
    const source = "https://on-the-move.org/news/test-residency";
    const item = parseArticle(`<main><h1>Test Residency</h1><div class="region-content"><p>The deadline for this call has now passed.</p><div class="field--name-body">Accommodation is provided.</div><div class="deadline"><time>31 December 2026</time></div></div></main>`,
      { sourceUrl: source, title: "Test Residency", sourceCategories: ["Residencies"] });
    expect(item.reviewFlags).toContain("source_call_closed");
    expect(item.details?.some((entry) => entry.kind === "support")).toBe(true);
  });
});

describe("deterministic application facts", () => {
  const extract = (bodyText: string) => sourceDetailValues({ sourceUrl, bodyText });
  it("maps worldwide residence and all career stages without inferring student eligibility", () => {
    const detail = sourceDetailValues({ sourceUrl: "https://artistcommunities.org/directory/open-calls/test", bodyText: "Country of Residence Open to artists based anywhere in the world Stage of Career Any stage of career Languages English Spanish Other Additional Eligibility Information The program is bilingual (Spanish/English friendly)." });
    expect(detail.acceptsInternational).toBe(true);
    expect(detail.suitableForEmergingArtists).toBe(true);
    expect(detail.acceptsStudents).toBeNull();
    expect(detail.applicationLanguages).toEqual([]);
    expect(sourceProgrammeLanguages(detail.sections)).toEqual(["en", "es"]);
    expect(detail.eligibility.join(" ")).toContain("Languages: English Spanish Other");
    expect(detail.requirements).toEqual([]);
  });

  it("keeps restricted, contradictory and conditional country eligibility out of the international filter", () => {
    expect(extract("Country of Residence Only open to artists based in country the program is located").acceptsInternational).toBe(false);
    expect(extract("Qualification Artists of all nationalities are welcome to apply, provided they live in China.").acceptsInternational).toBeNull();
    expect(extract("Country of Residence Open to artists based anywhere in the world Additional Eligibility Information Applicants must be residents of the United States.").acceptsInternational).toBeNull();
    expect(extract("Eligibility Open to artists worldwide, except applicants from certain countries.").acceptsInternational).toBeNull();
    expect(extract("Eligibility Not open to international artists.").acceptsInternational).not.toBe(true);
    expect(extract("Country of Residence Only open to artists based in country the program is located Additional Eligibility Information International artists are welcome.").acceptsInternational).toBeNull();
  });

  it("handles express student eligibility and preserves partial exclusions", () => {
    expect(extract("Eligibility Students may apply.").acceptsStudents).toBe(true);
    expect(extract("Eligibility Students are not eligible.").acceptsStudents).toBe(false);
    expect(extract("Eligibility No students may apply.").acceptsStudents).not.toBe(true);
    expect(extract("Eligibility Residents cannot be currently enrolled in an undergraduate degree program.").acceptsStudents).toBeNull();
    expect(extract("Eligibility Students may apply only if they graduate before the start.").acceptsStudents).toBeNull();
    expect(extract("Eligibility Students may apply. Students are not eligible.").acceptsStudents).toBeNull();
    expect(extract("Stage of Career Mid-career Established").suitableForEmergingArtists).toBe(false);
    expect(extract("Stage of Career Any stage of career Additional Eligibility Information Emerging artists cannot apply.").suitableForEmergingArtists).toBeNull();
  });

  it("extracts specific submission language and document instructions", () => {
    expect(extract("Application languages are Swedish, Finnish and English. Applications close next month.").applicationLanguages).toEqual(["sv", "fi", "en"]);
    expect(extract("How to apply Applicants must submit all materials in both English and Chinese, including: Portfolio, CV.").applicationLanguages).toEqual(["en", "zh"]);
    expect(extract("Application information Applications in English.Deadline: 8 January 2027.").applicationLanguages).toEqual(["en"]);
    expect(extract("Application Language English Application requirements Applications must be submitted in French.").applicationLanguages).toEqual([]);
    expect(extract("Eligibility Applicants must submit a portfolio and CV.").requirements.join(" ")).toContain("portfolio");
    const working = extract("Working language English. Applicants must submit all materials in French.");
    expect(sourceProgrammeLanguages(working.sections)).toEqual(["en"]);
    expect(working.applicationLanguages).toEqual(["fr"]);
    expect(sourceProgrammeLanguages(extract("Eligibility Applicants must submit documents in English.").sections)).toEqual([]);
  });

  it("keeps distinct zero fee fields even when both have exactly the same source value", () => {
    const detail = extract("Residency Fees 0 US Dollar (USD) Application Fee 0 US Dollar (USD)");
    expect(detail.applicationFee).toEqual({ status: "free", amount: 0, currency: "USD" });
    expect(detail.programFee).toEqual({ status: "free", amount: 0, currency: "USD" });
    expect(detail.cost).toContain("Application Fee: 0 US Dollar (USD)");
  });

  it("recovers explicit application evidence outside eligibility headings, while preserving conditions", () => {
    const detail = extract("Eligibility Artists aged 18 or over. Disciplines, work equipment and assistance The program is open to artists based anywhere in the world and of any level of experience. Submit 7-10 images or link to website / digital portfolio. Submit CV. Post navigation Students may apply.");
    expect(detail.acceptsInternational).toBe(true);
    expect(detail.suitableForEmergingArtists).toBe(true);
    expect(detail.acceptsStudents).toBeNull();
    expect(detail.requirements.join(" ")).toContain("Submit CV");
    expect(detail.requirements.join(" ")).toContain("7-10 images");
    const partial = extract("Additional Eligibility Information Students who are enrolled in an undergraduate or masters-level degree program are not eligible.");
    expect(partial.acceptsStudents).toBeNull();
    expect(partial.studentRestricted).toBe(true);
    const residence = extract("Eligibility Artists of all nationalities who have lived in the UK or US for 5 years are eligible to apply.");
    expect(residence.acceptsInternational).toBeNull();
    expect(residence.internationalRestricted).toBe(true);
    expect(extract("Eligibility The Fellowship is open to senior BFA students, MFA students and postgraduates.").acceptsStudents).toBe(true);
    expect(extract("Eligibility The residency welcomes established artists.").suitableForEmergingArtists).toBeNull();
  });

  it("distinguishes mixed programme fees, unambiguous workspace and explicitly excluded travel", () => {
    const mixed = extract("Residency Fees Participation is free of charge for selected artists. For year-round stays, a contribution ranging from €280 to €380 applies.");
    expect(mixed.mixedProgramFee).toBe(true);
    expect(mixed.programFee.status).toBe("unknown");
    expect(extract("Studio / Workspace Residents are provided a worktable in a shared open plan studio.").studioStatus).toBe("shared");
    expect(extract("Accommodation Residents will stay in the self contained studio house. Fees and support The fee does not include: travel costs, insurance, meals.").travelSupportStatus).toBe("not_provided");
    expect(extract("Fees and support All applications are submitted through SlideRoom and a $25 application fee is collected by SlideRoom upon submission.").applicationFee).toEqual({ status: "paid", amount: null, currency: null });
    expect(extract("Fees and support All applications are submitted through SlideRoom and a 25 EUR application fee is collected by SlideRoom upon submission.").applicationFee).toEqual({ status: "paid", amount: 25, currency: "EUR" });
  });

  it("distinguishes stated funding tiers from fees and optional funding", () => {
    expect(extract("Fee Details The residency is fully funded.").fundingType).toBe("fully_funded");
    expect(extract("Fee Details The residency is partially funded.").fundingType).toBe("partially_funded");
    expect(extract("Fees and support This is a self-funded residency.").fundingType).toBe("self_funded");
    expect(extract("Fees and support This is a self-funded residency. Scholarships may be available.").fundingType).toBe("unknown");
    expect(extract("Residency Fees 300 EUR Artist Stipend 500 EUR").fundingType).toBe("unknown");
  });
});
