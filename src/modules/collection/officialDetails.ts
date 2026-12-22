import { load } from "cheerio";
import { blockText } from "@/modules/collection/parsing";
import { sourceDateOnly, type CollectionItem, type SourceDetailSection } from "@/modules/collection/schemas";

type SectionRule = {
  kind: SourceDetailSection["kind"];
  label: string;
  start: RegExp;
  end?: RegExp;
  occurrence?: number;
};

type OfficialCall = {
  url: string;
  sourceUrl: string;
  deadline?: RegExp;
  identity?: RegExp[];
  linkedFrom?: string;
  format?: "pdf";
  optional?: boolean;
  expectedDate?: string;
  deadlineOnNextLine?: boolean;
  deadlineScope?: { start: RegExp; end: RegExp };
  sections: SectionRule[];
};

// Each registry entry corresponds to a public application page whose content
// and relationship to the directory call have been inspected. Rules match
// headings or standalone facts so a changed layout fails closed.
const calls: OfficialCall[] = [
  {
    url: "https://goodhartartistresidency.org/apply-now/",
    sourceUrl: "https://artistcommunities.org/directory/open-calls/good-hart-artist-residency-open-call-residencies-2027-and-early-2028",
    deadline: /^The call is now open through /iu,
    sections: [
      { kind: "requirements", label: "Application materials", start: /^Applications must include:$/iu, end: /^Notes:/iu },
      { kind: "eligibility", label: "Eligibility", start: /^Applicants must be pursuing/iu },
      { kind: "support", label: "Travel Support", start: /^Travel costs and obtaining a Visa/iu },
      { kind: "support", label: "Support", start: /^Residency Includes:$/iu, end: /^Application Requirements$/iu },
      { kind: "cost", label: "Fee Details", start: /^Application fee of /iu },
      { kind: "cost", label: "Fee Details", start: /^We ask for your understanding that resources for nonprofits/iu },
    ],
  },
  {
    url: "https://crafthouston.org/artist-residency/apply-to-program/",
    sourceUrl: "https://artistcommunities.org/directory/open-calls/houston-center-contemporary-crafts-call-resident-artists",
    deadline: /^Application Deadline:/iu,
    sections: [
      { kind: "requirements", label: "Application materials", start: /^Applicants must provide the following information to complete the online application:/iu, end: /^Please Note:/iu },
      { kind: "eligibility", label: "Eligibility", start: /^International Applicants: With their application/iu },
      { kind: "support", label: "Studio / Workspace", start: /^24\/7 access to \d+[- ]square-foot studio/iu },
      { kind: "support", label: "Support", start: /^Benefits of the residency include/iu },
      { kind: "support", label: "Support", start: /^\$[\d,.]+ monthly stipend$/iu },
    ],
  },
  {
    url: "https://www.transformingtrash.org/residency",
    sourceUrl: "https://artistcommunities.org/directory/open-calls/transforming-trash-artist-residence-open-call",
    deadline: /^Applications Close:/iu,
    sections: [
      { kind: "eligibility", label: "Eligibility", start: /^This program is open to local, national and international artists\./iu, end: /^What is the application process\?/iu },
      { kind: "requirements", label: "Application materials", start: /^Artists interested in the Transforming Trash Artist-in-Residence Program are invited to submit/iu },
      { kind: "cost", label: "Fee Details", start: /^Applications are free and will remain free\./iu },
      { kind: "support", label: "Support", start: /^Each Artist will receive:$/iu, end: /^Artist$/iu },
      { kind: "support", label: "Travel Support", start: /^At this time, Transforming Trash does not offer travel stipends\./iu },
    ],
  },
  {
    url: "https://www.oralermantrust.com/apply",
    sourceUrl: "https://artistcommunities.org/directory/open-calls/soaring-gardens-artists-retreat-applications-open",
    deadline: /^The application window for Summer \d{4} opens/iu,
    sections: [
      { kind: "eligibility", label: "Eligibility", start: /^(?:\*\*)?Undergraduate and Graduate students are welcome/iu, end: /^In order to offer opportunities/iu },
      { kind: "requirements", label: "Application materials", start: /^Portfolio Format and Requirements:$/iu, end: /^_+$|^Applicants will be notified/iu },
      { kind: "cost", label: "Fee Details", start: /^Actively working visual artists/iu, end: /^(?:\*\*)?Undergraduate and Graduate/iu },
      { kind: "support", label: "Support", start: /^A limited number of \$[\d,.]+ or \$[\d,.]+ need-based grants/iu, end: /^Soaring Gardens offers/iu },
    ],
  },
  {
    url: "https://www.luovake.fi/residency-program",
    sourceUrl: "https://resartis.org/open-call/open-call-residency-for-one-photographer/",
    deadline: /^Please send following information in one PDF before/iu,
    sections: [
      { kind: "support", label: "Accommodation", start: /^free accommodation at the guest room/iu },
      { kind: "support", label: "Studio / Workspace", start: /^free using the computer, digital equipment and the dark room/iu },
      { kind: "support", label: "Support", start: /^\d+ € grant$/iu },
      { kind: "requirements", label: "Application materials", start: /^Please send following information in one PDF before/iu, end: /^Galleria Ratamo$/iu },
    ],
  },
  {
    url: "https://abbey.org.uk/abbey-awards",
    sourceUrl: "https://artistcommunities.org/directory/open-calls/residencies-painters-british-school-rome",
    deadline: /^The deadline to receive applications is/iu,
    sections: [
      { kind: "support", label: "Support", start: /^Applications now open, for fully funded residencies/iu },
      { kind: "support", label: "Support", start: /^An Abbey Award allows artists/iu },
      { kind: "eligibility", label: "Eligibility", start: /^Abbey Awards are open to UK and US citizens/iu },
      { kind: "eligibility", label: "Eligibility", start: /^Candidates apply for either a Fellowship or Scholarship/iu },
      { kind: "support", label: "Support", start: /^Abbey Fellowships are 3 month residencies/iu },
      { kind: "cost", label: "Fee Details", start: /^The Application Fee is/iu },
      { kind: "requirements", label: "Application materials", start: /^We ask for \d+ images of recent work/iu },
    ],
  },
  {
    url: "https://vermontstudiocenter.org/vermontweek27",
    sourceUrl: "https://artistcommunities.org/directory/open-calls/vermont-week-open-call",
    deadline: /^Applications for Vermont Week \d{4} are now being accepted through/iu,
    sections: [
      { kind: "support", label: "Support", start: /^For one week in May, \d+ talented, Vermont-based/iu },
      { kind: "eligibility", label: "Eligibility", start: /^Vermont Week is for artists and writers who have been a resident of Vermont/iu },
    ],
  },
  {
    url: "https://mnwal.cl/en/residencia-2027",
    sourceUrl: "https://on-the-move.org/news/espacio-mnwal-residency-palestinian-artists-living-palestine-chile",
    deadline: /^Application deadline$/iu,
    deadlineOnNextLine: true,
    sections: [
      { kind: "eligibility", label: "Eligibility", start: /^The open call is for artists aged/iu, end: /^We welcome proposals/iu },
      { kind: "support", label: "Support", start: /^The residency includes:$/iu, end: /^Selection Process and Jury$/iu },
      { kind: "requirements", label: "Application materials", start: /^Applicants must submit the following information through the application form/iu, end: /^Open call opens$/iu },
    ],
  },
  {
    url: "https://www.ox-bow.org/fellowship-program",
    sourceUrl: "https://artistcommunities.org/directory/open-calls/ox-bow-summer-fellowship-2027",
    deadline: /^Applications open October 15, 2026 and will close/iu,
    sections: [
      { kind: "support", label: "Support", start: /^A travel stipend to support arrival and departure/iu },
      { kind: "support", label: "Support", start: /^A \$300 weekly stipend/iu },
    ],
  },
  {
    url: "https://eutopiaart.com/nature-perception-monastery",
    sourceUrl: "https://resartis.org/open-call/open-call-nature-perception-art-residency-in-a-monastery-2026/",
    deadline: /4th round of applications · Deadline/iu,
    sections: [
      { kind: "duration", label: "Duration of residency", start: /^10 days \(9 overnight stays\)$/iu },
      { kind: "cost", label: "Residency Fees", start: /^€[\d,.]+ per person$/iu },
      { kind: "support", label: "Accommodation", start: /^Double rooms \(two single beds\) inside the monastery complex/iu },
      { kind: "support", label: "Travel Support", start: /^✓ Bus from Athens to Monastery and return to Athens included$/iu },
      { kind: "support", label: "Studio / Workspace", start: /^Shared indoor and outdoor areas, open spaces under pine trees/iu },
      { kind: "eligibility", label: "Eligibility", start: /^Visual artists, photographers, musicians, writers, directors, actors/iu },
    ],
  },
  {
    url: "https://www.casahechale.com/residency",
    sourceUrl: "https://resartis.org/open-call/open-call-theatre-performance-residency-in-mexico-city/",
    deadline: /^EARLY SPRING \d{4} RESIDENCIES/iu,
    deadlineOnNextLine: true,
    sections: [
      { kind: "eligibility", label: "Eligibility", start: /^Centro Cultural Casa Hechale welcomes individual artists/iu },
      { kind: "requirements", label: "Application materials", start: /^To be considered, your application should include/iu },
      { kind: "eligibility", label: "Eligibility", start: /^The working languages of Casa Hechale are/iu, end: /^Professional interpretation/iu },
      { kind: "support", label: "Studio / Workspace", start: /^Rehearsal & Work Spaces Residents have scheduled access/iu },
      { kind: "cost", label: "Fees and support", start: /^Shared twin room USD [\d,.]+ per artist$/iu, end: /^Duration: Four weeks/iu },
      { kind: "cost", label: "Fees and support", start: /^Shared twin room USD [\d,.]+ per artist$/iu, end: /^Duration: Two weeks/iu, occurrence: 2 },
      { kind: "support", label: "Support", start: /^Casa Hechale offers a limited number of scholarships/iu },
      { kind: "support", label: "Support", start: /^Financial support is subject to eligibility/iu },
    ],
  },
  {
    url: "https://cowhousestudios.com/residencies/parenting-artist-residency-2027",
    optional: true,
    sourceUrl: "https://resartis.org/open-call/parenting-artist-residency-2027/",
    deadline: /^The application deadline for our Parenting Artist Residency Program/iu,
    sections: [
      { kind: "eligibility", label: "Eligibility", start: /^Applicants must live within a two-hour time difference from Ireland/iu },
      { kind: "requirements", label: "Application materials", start: /^The application form asks for four PDF documents:/iu, end: /^Please have all your materials ready/iu },
      { kind: "support", label: "Support", start: /^Cow House Studios provides a private room and studio/iu },
    ],
  },
  ...(["Spring", "Autumn"] as const).map((season): OfficialCall => ({
    url: "https://tomaunrestored.com/artistresidency/2027-sumi-ink-art/",
    sourceUrl: `https://resartis.org/open-call/open-call-sumi-ink-art-residency-${season.toLowerCase()}-session-${season === "Spring" ? "march" : "november"}-2027/`,
    deadline: new RegExp(`^${season} Session:`, "iu"),
    deadlineScope: { start: /^Application Deadlines$/iu, end: /^Early application is encouraged/iu },
    sections: [
      { kind: "duration", label: "Duration of residency", start: /^The Sumi Ink Art Residency is a four-week program/iu },
      { kind: "eligibility", label: "Eligibility", start: /^This Program is For$/iu, end: /^2027 Program Fees$/iu },
      { kind: "cost", label: "Residency Fees", start: season === "Spring" ? /^2027 Spring Session – OPENING SPECIAL RATE$/iu : /^2027 Autumn Session:$/iu,
        end: season === "Spring" ? /^2027 Autumn Session:$/iu : /^Notes for artists applying for external grants or fundings:/iu },
      { kind: "cost", label: "Fees and support", start: /^This is a self-funded open-call program\./iu },
      { kind: "support", label: "Accommodation", start: /^Private bedroom accommodation for the duration of the four-week residency$/iu },
      { kind: "support", label: "Studio / Workspace", start: /^Shared studio, kitchen, toilet, shower, and laundry facilities$/iu },
      { kind: "support", label: "Support", start: /^Q3: What does the program fee cover\?$/iu, end: /^Q4: What is not covered\?$/iu },
      { kind: "requirements", label: "Application process", start: /^Application Procedure$/iu, end: /^Notes on Room Assignments:/iu },
      { kind: "support", label: "Travel Support", start: /^Q4: What is not covered\?$/iu, end: /^Q5:/iu },
    ],
  })),
  {
    url: "https://www.paradiseair.info/en/opencall/artist-residency/repair-program/",
    sourceUrl: "https://resartis.org/open-call/repair-program-1-package-residency-coordinator-guided-stay/",
    deadline: /^Application Deadline:/iu,
    deadlineScope: { start: /^Term 6$/iu, end: /^\[2\] Flexible Residency/iu },
    sections: [
      { kind: "cost", label: "Residency Fees", start: /^6 weeks \/ 1 room: JPY [\d,.]+ \(tax included\)$/iu },
      { kind: "cost", label: "Fees and support", start: /^The RePAIR Program is for self-funded artists/iu },
      { kind: "eligibility", label: "Eligibility", start: /^Requirements for Resident Artists$/iu, end: /^What PARADISE AIR Provides$/iu },
      { kind: "support", label: "Studio / Workspace", start: /^A private studio room in PARADISE AIR\.$/iu, end: /^Shared Facilities$/iu },
      { kind: "support", label: "Support", start: /^Travel and Residency Support$/iu, end: /^Promotion and Visibility$/iu },
      { kind: "support", label: "Support", start: /^Included in the 6-Week Package Residency Only$/iu, end: /^Residency Options$/iu },
    ],
  },
  {
    url: "https://www.banffcentre.ca/programs/indigenous-arts/braided-histories-basketry-and-eco-dyeing",
    sourceUrl: "https://artistcommunities.org/directory/open-calls/braided-histories-basketry-and-eco-dyeing",
    deadline: /^Application Deadline /iu,
    sections: [
      { kind: "eligibility", label: "Eligibility", start: /^A hybrid residency for Indigenous artists$/iu },
      { kind: "eligibility", label: "Eligibility", start: /^This program is open to individuals who have a practice in basketmaking/iu, end: /^Inclusivity Statement$/iu },
      { kind: "support", label: "Accommodation", start: /^Your program fee includes a single bedroom/iu },
      { kind: "support", label: "Studio / Workspace", start: /^Access to Visual Arts facilities and a dedicated studio/iu },
      { kind: "support", label: "Support", start: /^All meals at Vistas Dining Room are included/iu },
      { kind: "support", label: "Support", start: /^Program participants receive a Banff Centre Arts Scholarship/iu, end: /^Additional Funding$/iu },
      { kind: "cost", label: "Application Fee", start: /^\$35 for applicants who identify as Indigenous\.$/iu },
      { kind: "requirements", label: "Application materials", start: /^Upload Your Materials$/iu, end: /^Adjudication$/iu },
    ],
  },
  {
    url: "https://artssoutheast.org/onview-residency-app",
    sourceUrl: "https://artistcommunities.org/directory/open-calls/call-submissions-onview-artist-residency-program-june-sept-2027",
    deadline: /^Deadline to apply:/iu,
    sections: [
      { kind: "support", label: "Support", start: /^The ON::View Artist Residency is fully funded/iu },
      { kind: "cost", label: "Fee Details", start: /^STEP 1: Click the button below to pay the \$[\d,.]+ application fee$/iu },
      { kind: "cost", label: "Fee Details", start: /^\* If the application fee is an undue burden/iu },
      { kind: "support", label: "Support", start: /^ARTS Southeast provides each Resident with a \$[\d,.]+ honorarium/iu },
      { kind: "support", label: "Studio / Workspace", start: /^The ON::View Studio provides 24 hour access/iu },
      { kind: "eligibility", label: "Eligibility", start: /^Current Studio Members or artists/iu, end: /^Creatives may seek/iu },
      { kind: "eligibility", label: "Eligibility", start: /^No aerosol or other toxic/iu, end: /^The Residency Studio is climate controlled/iu },
    ],
  },
  {
    url: "https://cpw.org/artist-residency/",
    sourceUrl: "https://artistcommunities.org/directory/open-calls/2027-woodstock-artist-residence-air",
    deadline: /^Submissions to apply are now open through/iu,
    sections: [
      { kind: "cost", label: "Fee Details", start: /^Submissions to apply are now open through/iu },
      { kind: "eligibility", label: "Eligibility", start: /^Woodstock AIR is only open to US-based applicants/iu },
      { kind: "support", label: "Support", start: /^Residencies are four weeks in length and include/iu },
      { kind: "support", label: "Accommodation", start: /^The Woodstock AIR residential housing is located/iu },
    ],
  },
  {
    url: "https://astudiointhewoods.org/apply-for-sediment-what-we-bring-with-us-residencies/",
    sourceUrl: "https://artistcommunities.org/directory/open-calls/sediment-what-comes-us",
    deadline: /^Proposals are due (.*?) and residencies will be awarded/iu,
    sections: [
      { kind: "duration", label: "Duration of residency", start: /^Residencies are six weeks and will take place/iu },
      { kind: "eligibility", label: "Eligibility", start: /^Local, national, and international visual/iu },
      { kind: "support", label: "Support", start: /^Recipients will be provided \$[\d,.]+ as a stipend/iu },
      { kind: "cost", label: "Fee Details", start: /^Application fee is \$[\d,.]+\./iu },
      { kind: "requirements", label: "Application materials", start: /^Submit the following on Dropbox:/iu, end: /^Proposal, resume, and work samples should be submitted/iu },
    ],
  },
  {
    url: "https://www.sculpturespace.org/application",
    sourceUrl: "https://artistcommunities.org/directory/open-calls/sculpture-space-international-artist-residency-2028",
    deadline: /^Applications are being accepted /iu,
    sections: [
      { kind: "support", label: "Accommodation", start: /^Two months of free housing in our artist residence$/iu },
      { kind: "support", label: "Studio / Workspace", start: /^We offer a 5,500 square foot shared studio/iu },
      { kind: "support", label: "Support", start: /^Each selected artist receives a \$[\d,.]+ cash stipend/iu },
      { kind: "support", label: "Support", start: /^That support includes:$/iu, end: /^For our two-month residents/iu },
      { kind: "requirements", label: "Application materials", start: /^A panel of local & guest jurors will select residencies based solely/iu, end: /^RESIDENCY CONTACT$/iu },
    ],
  },
  {
    url: "https://www.theblanc.art/artist-residency",
    sourceUrl: "https://artistcommunities.org/directory/open-calls/new-york-artist-residency-open-call-visual-artists-2027-2028-blanc",
    deadline: /^Applications close:/iu,
    sections: [
      { kind: "support", label: "Accommodation", start: /^Please note: housing is not provided\.$/iu },
      { kind: "eligibility", label: "Eligibility", start: /^THE BLANC artist residency supports emerging and mid-career visual artists/iu },
      { kind: "eligibility", label: "Eligibility", start: /^The program welcomes artists at all stages of their careers/iu },
      { kind: "eligibility", label: "Eligibility", start: /^International applicants are responsible for securing/iu },
      { kind: "support", label: "Studio / Workspace", start: /^Artists have access to a private, secure studio/iu, end: /^Is the studio accessible\?/iu },
      { kind: "support", label: "Support", start: /^A fully subsidized studio space/iu },
      { kind: "support", label: "Support", start: /^Each resident receives a \$[\d,.]+ stipend to support materials and project costs/iu },
      { kind: "requirements", label: "Application materials", start: /^What materials do I need to prepare for my application\?$/iu, end: /^Who is eligible to apply\?$/iu },
      { kind: "cost", label: "Application Fee", start: /^\$25 submitted directly through SlideRoom\.$/iu },
    ],
  },
  {
    url: "https://casacolicoliving.com/coexistence",
    sourceUrl: "https://artistcommunities.org/directory/open-calls/coexistence-2027-open-call-residents-20-feb-30-may-2027-near-naples-italy",
    deadline: /^First deadline:/iu,
    sections: [
      { kind: "eligibility", label: "Working language", start: /^English$/iu },
      { kind: "cost", label: "Residency Fees", start: /^Suggested contribution$/iu, end: /^Artists and cultural professionals living in a Creative Europe country/iu },
      { kind: "support", label: "Accommodation", start: /^Food, accommodation and access to facilities$/iu },
      { kind: "support", label: "Support", start: /^We use a solidarity-based contribution model/iu },
      { kind: "eligibility", label: "Eligibility", start: /^Open to all disciplines and backgrounds$/iu, end: /^More information$/iu },
      { kind: "requirements", label: "Application process", start: /^Applications can be submitted in writing, audio or video\.$/iu },
    ],
  },
  {
    url: "https://www.montellofoundation.org/pages/montello_apply.htm",
    sourceUrl: "https://artistcommunities.org/directory/open-calls/solitary-retreat-nevada-desert",
    deadline: /^The application deadline for the summer 2027$/iu,
    deadlineOnNextLine: true,
    sections: [
      { kind: "eligibility", label: "Eligibility", start: /^We are accepting national and international applications\.$/iu },
      { kind: "cost", label: "Fee Details", start: /^There is no fee for artists to stay at the retreat/iu },
      { kind: "requirements", label: "Application process", start: /^please go to the donate page and transfer \$20\./iu },
      { kind: "requirements", label: "Application materials", start: /^• Artist statement:$/iu, end: /^Collaborators:$/iu },
      { kind: "support", label: "Support", start: /^unfortunately we are not able to provide any financial support at this time/iu },
      { kind: "eligibility", label: "Eligibility", start: /^you can certainly apply as collaborators/iu },
    ],
  },
  {
    url: "https://tomaunrestored.com/artistresidency/wp-content/uploads/2026/11/Application-Guidelines_Sumi-Ink-Art-2027_Toma-House-AIR.pdf",
    linkedFrom: "https://tomaunrestored.com/artistresidency/2027-sumi-ink-art/",
    format: "pdf",
    optional: true,
    sourceUrl: "https://resartis.org/open-call/open-call-sumi-ink-art-residency-spring-session-march-2027/",
    identity: [/^2027 Sumi Ink Art Residency$/iu],
    deadline: /^○ Spring Session:/iu,
    sections: [
      { kind: "eligibility", label: "Instruction language", start: /^Instruction language: English$/iu },
      { kind: "eligibility", label: "Eligibility", start: /^Applicants must:$/iu, end: /^TOMA HOUSE AIR •/iu },
      { kind: "cost", label: "Fee Details", start: /^II\. Cancellation due to personal reasons:/iu, end: /^III\. Cancellation due to insufficient enrollment:/iu },
      { kind: "cost", label: "Fee Details", start: /^IV\. STEP 4: Pay the Enrollment Deposit/iu, end: /^V\. STEP 5:/iu },
      { kind: "cost", label: "Fee Details", start: /^VI\. STEP 6: Pay the Balance Due/iu, end: /^6\. PAYMENT METHODS/iu },
    ],
  },
  {
    url: "https://www.jotform.com/form/242961613995569",
    sourceUrl: "https://resartis.org/open-call/fall-2027-artist-residency-in-morocco-with-green-olive-arts/",
    expectedDate: "2027-03-20",
    identity: [/^Thank you for your interest in residencies at Green Olive Arts, Tetouan, Morocco\. We accept applications year round\./iu,
      /^3 weeks FALL 2027 – September 20 - October 9, 2027 – SHARED studio \(10,000 MAD\)$/iu,
      /^3 weeks FALL 2027 – September 20 - October 9, 2027 – PRIVATE studio \(15,000 MAD\)$/iu],
    sections: [
      { kind: "cost", label: "Application Fee", start: /^Thank you for your interest in residencies at Green Olive Arts/iu },
      { kind: "cost", label: "Residency Fees", start: /^3 weeks FALL 2027 – September 20 - October 9, 2027 – SHARED studio/iu, end: /^My SECOND Choice for Residency Dates$/iu },
      { kind: "cost", label: "Fee Details", start: /^The Residency Fee does not include particular art supplies/iu },
      { kind: "support", label: "Accommodation", start: /^Housing Preference - Indicate here the preference/iu },
      { kind: "requirements", label: "Application materials", start: /^Please note: For your application to be considered complete/iu, end: /^If your application is approved/iu },
      { kind: "cost", label: "Fee Details", start: /^6\. Cancellation & Refund/iu },
    ],
  },
  {
    url: "https://www.greenolivearts.com/residency-faq",
    linkedFrom: "https://www.greenolivearts.com/residency-in-morocco",
    sourceUrl: "https://resartis.org/open-call/fall-2027-artist-residency-in-morocco-with-green-olive-arts/",
    identity: [/^We accept artists from a wide range of disciplines and mediums to apply for periods of 3 or 6 weeks/iu,
      /^Our residency spaces are available to both Moroccan and international creatives/iu],
    optional: true,
    sections: [
      { kind: "eligibility", label: "Eligibility", start: /^We accept artists from a wide range of disciplines/iu, end: /^Where will I stay\?$/iu },
      { kind: "support", label: "Accommodation", start: /^Green Olive Arts does not provide housing/iu },
      { kind: "support", label: "Studio / Workspace", start: /^• Shared or Private furnished studio space$/iu },
      { kind: "support", label: "Travel Support", start: /^• Arrival\/departure ground transportation$/iu },
      { kind: "support", label: "Support", start: /^Moroccan emerging artists can apply for our grant/iu },
      { kind: "cost", label: "Fees and support", start: /^Costs range depending on the type of studio/iu },
    ],
  },
  {
    url: "https://www.cultivateprojects.net/faq-la-baldi",
    linkedFrom: "https://www.cultivateprojects.net/la-baldi",
    sourceUrl: "https://resartis.org/open-call/la-baldi-residency-4/",
    identity: [/^La Baldi Residency$/iu, /^APPLICATION FOR 2027$/iu, /^To be considered for a residency award, you must apply by January 2\.$/iu],
    // The FAQ identifies this cycle and distinguishes the award deadline from general admission.
    expectedDate: "2027-01-02",
    sections: [
      { kind: "requirements", label: "Application process", start: /^The residency has two application deadlines\.$/iu, end: /^CAN I APPLY WITH A COLLABORATOR/iu },
      { kind: "cost", label: "Application Fee", start: /^The application process is free and open to all\.$/iu },
      { kind: "eligibility", label: "Eligibility", start: /^Residency and residency award selections are made/iu },
      { kind: "cost", label: "Residency Fees", start: /^1 artist: 1000€/iu, end: /^For individual artists:/iu },
      { kind: "support", label: "Accommodation", start: /^Individual artists have private accommodations\.$/iu, end: /^WHAT DOES THE RESIDENCY FEE INCLUDE/iu },
      { kind: "support", label: "Support", start: /^WHAT DOES THE RESIDENCY FEE INCLUDE/iu, end: /^WHAT IS NOT INCLUDED/iu },
      { kind: "support", label: "Travel Support", start: /^All applicants are responsible for their own air, sea, or land transportation/iu },
      { kind: "support", label: "Support", start: /^Yes! Cultivate offers two one-month subsidized residency awards/iu, end: /^IF I AM ACCEPTED/iu },
      { kind: "support", label: "Studio / Workspace", start: /^There are no dedicated traditional indoor studio facilities/iu, end: /^CAN I USE MY PHONE/iu },
    ],
  },
  {
    url: "https://kokarkultur.wordpress.com/apply/",
    linkedFrom: "https://kokarkultur.wordpress.com/",
    sourceUrl: "https://resartis.org/open-call/the-aland-archipelago-guest-artist-residence-2/",
    deadline: /^Application deadline:/iu,
    sections: [
      { kind: "eligibility", label: "Eligibility", start: /^We welcome applications from all professional artists/iu, end: /^Length of residency:/iu },
      { kind: "eligibility", label: "Application languages", start: /^Application languages are Swedish, Finnish and English\.$/iu },
      { kind: "cost", label: "Residency Fees", start: /^The residency fee is 10€\/ day \/person$/iu },
      { kind: "support", label: "Travel Support", start: /^The residents are responsible for their own travel arrangements/iu },
      { kind: "requirements", label: "Application materials", start: /^When applying as an individual, please submit in one PDF file:/iu, end: /^Selection process:/iu },
      { kind: "eligibility", label: "Eligibility", start: /^We aim to select applicants from all ages, backgrounds, identities, and stages of practice/iu },
    ],
  },
  {
    url: "https://www.kolodiumglass.cz/",
    sourceUrl: "https://resartis.org/open-call/residency-for-glassmakers-and-artists-june-2026/",
    identity: [/^Open Call: Residency Blocks 1 & 2 — Prague, 2027$/iu],
    deadline: /^Apply by .* \(Block 1\) and (.*) \(Block 2\)\.$/iu,
    sections: [
      { kind: "eligibility", label: "Eligibility", start: /^The program takes you through every stage of a kiln-cast glass sculpture/iu },
      { kind: "duration", label: "Duration of residency", start: /^Block 2 — Spring$/iu, end: /^Up to 3 residents per block/iu },
      { kind: "requirements", label: "Application process", start: /^To apply, send us an email/iu },
    ],
  },
  {
    url: "https://www.kolodiumglass.cz/residencies",
    linkedFrom: "https://www.kolodiumglass.cz/",
    optional: true,
    sourceUrl: "https://resartis.org/open-call/residency-for-glassmakers-and-artists-june-2026/",
    expectedDate: "2027-02-01",
    identity: [/^Residency with a Glass Casting Course$/iu, /^Custom Residency$/iu],
    sections: [
      { kind: "eligibility", label: "Eligibility", start: /^Open to artists, designers, and anyone with an interest in glass/iu },
      { kind: "cost", label: "Residency Fees", start: /^50 000–60 000 CZK/iu, end: /^Extras$/iu },
      { kind: "cost", label: "Fee Details", start: /^20% non-refundable deposit on confirmation; balance before start\.$/iu },
      { kind: "support", label: "Studio / Workspace", start: /^The studio is available Monday to Friday/iu },
      { kind: "support", label: "Accommodation", start: /^Currently, we don’t provide an accomodation to our resuidents\./iu, end: /^Custom Residency$/iu },
    ],
  },
  {
    url: "https://cowhousestudios.com/residencies/parenting-artist-residency-2027/apply",
    optional: true,
    sourceUrl: "https://resartis.org/open-call/parenting-artist-residency-2027/",
    deadline: /^The application deadline for our Parenting Artist Residency Program/iu,
    sections: [
      { kind: "requirements", label: "Application materials", start: /^Artist Statement:$/iu, end: /^Video URL 1:$/iu },
    ],
  },
  {
    url: "https://eutopiaart.com/apply-now",
    linkedFrom: "https://eutopiaart.com/nature-perception-monastery",
    optional: true,
    sourceUrl: "https://resartis.org/open-call/open-call-nature-perception-art-residency-in-a-monastery-2026/",
    expectedDate: "2026-12-31",
    identity: [/^Apply for a 2027 artist residency in Greece$/iu, /^Applying is free and takes a few minutes\./iu],
    sections: [
      { kind: "cost", label: "Application Fee", start: /^Applying is free and takes a few minutes\./iu },
    ],
  },
  ...["february-2027-making-research-and-experimentation-textile-residencies-at-studio-h-canada", "find-your-inspiration-here-2027-artist-residencies-at-studio-h-canada"].map((slug): OfficialCall => ({
    url: "https://studiohcanadaresidency.ca/faq/",
    linkedFrom: "https://studiohcanadaresidency.ca/residencies-at-studio-h/",
    sourceUrl: `https://resartis.org/open-call/${slug}/`,
    expectedDate: slug.startsWith("february") ? "2027-01-02" : "2027-01-30",
    identity: [/^Studio H residencies are four weeks long/iu, /^For 2027, the four-week residency fee is/iu],
    sections: [
      { kind: "cost", label: "Residency Fees", start: /^For 2027, the four-week residency fee is/iu },
      { kind: "cost", label: "Fees and support", start: /^Studio H does not provide direct funding to artists/iu },
      { kind: "eligibility", label: "Eligibility", start: /^Studio H welcomes artists from Canada and around the world/iu },
      { kind: "eligibility", label: "Eligibility", start: /^Yes\. International artists are welcome\./iu },
      { kind: "support", label: "Accommodation", start: /^Residents have private accommodation/iu },
      { kind: "support", label: "Studio / Workspace", start: /^Studio H has a large shared studio/iu },
      { kind: "support", label: "Travel Support", start: /^You do not need a car to undertake a residency at Studio H/iu },
      { kind: "eligibility", label: "Eligibility", start: /^Studio H is not a fully accessible site/iu },
    ],
  })),
  ...[
    { slug: "casa-lu-parque-visual-arts-residency-in-mexico-city-2027", url: "https://www.casalu.org/applynow", date: "2027-11-30" },
    { slug: "casa-lu-sur-visual-arts-and-writing-residencies-in-mexico-city-2027", url: "https://www.elsurmx.art/applynow", date: "2027-02-28" },
  ].map(({ slug, url, date }): OfficialCall => ({
    url,
    sourceUrl: `https://resartis.org/open-call/${slug}/`,
    expectedDate: date,
    identity: [/^Applications are currently open for upcoming sessions\.$/iu, /^Please complete the brief application form\..*There is no application fee\.$/iu],
    sections: [
      { kind: "cost", label: "Application Fee", start: /^Please complete the brief application form\..*There is no application fee\.$/iu },
    ],
  })),
  {
    url: "https://fishfactory.is/residency-application/?programme=music",
    linkedFrom: "https://fishfactory.is/music-residency/",
    sourceUrl: "https://resartis.org/open-call/music-residency-fish-factory-creative-centre-of-stodvarfjordur-2027/",
    expectedDate: "2027-12-01",
    identity: [/^Residency Application Form$/iu, /Music ResidencyFor composers, producers, solo musicians, duos and small bands\./iu],
    sections: [
      { kind: "requirements", label: "Application materials", start: /^Project and motivation$/iu, end: /^6 Workshops$/iu },
      { kind: "eligibility", label: "Eligibility", start: /^Which residency are you applying for\?$/iu, end: /^Family accommodation$/iu },
    ],
  },
  {
    url: "https://fishfactory.is/music-residency/",
    sourceUrl: "https://resartis.org/open-call/music-residency-fish-factory-creative-centre-of-stodvarfjordur-2027/",
    expectedDate: "2027-12-01",
    identity: [/^Music Residency$/iu, /^December 2 – 20 \(150,000 ISK\)$/iu, /^2027$/iu],
    sections: [
      { kind: "support", label: "Accommodation", start: /^Accommodation: private bedroom with shared kitchen/iu },
      { kind: "support", label: "Travel Support", start: /^Airport transfer: Pick-up/iu },
      { kind: "support", label: "Studio / Workspace", start: /^Residents have access to music equipment and instruments/iu },
      { kind: "support", label: "Support", start: /^Insurance: artists are responsible for their own gear and travel insurance/iu },
      { kind: "cost", label: "Residency Fees", start: /^Fees: 200,000 ISK/iu },
      { kind: "cost", label: "Residency Fees", start: /^December 2 – 20 \(150,000 ISK\)$/iu },
    ],
  },
];

// The two Sumi editions share the same official PDF but retain separate deadline anchors.
const sumiPdf = calls.find(call => call.format === "pdf")!;
calls.push({ ...sumiPdf, sourceUrl: sumiPdf.sourceUrl.replace("spring-session-march", "autumn-session-november"), deadline: /^○ Autumn Session:/iu });

export function officialCallFor(item: Pick<CollectionItem, "officialLinkCandidates" | "deadline" | "kind" | "sourceUrl">) {
  if (!item.deadline?.date || item.kind === "program_profile") return undefined;
  return officialCallsFor(item)[0];
}
export function officialCallsFor(item: Pick<CollectionItem, "officialLinkCandidates" | "deadline" | "kind" | "sourceUrl">) {
  if (!item.deadline?.date || item.kind === "program_profile") return [];
  return calls.filter(call => call.sourceUrl === item.sourceUrl && item.officialLinkCandidates.some(url =>
    url === (call.linkedFrom ?? call.url) || (call.linkedFrom && url.replace(/\/$/u, "") === call.linkedFrom.replace(/\/$/u, ""))));
}

export function parseOfficialCall(html: string, call: OfficialCall, expectedDate: string) {
  const $ = load(html);
  const main = $("main").first();
  const root = main.length ? main : $("body");
  root.find("script,style,noscript,iframe,nav,header,footer,svg,[hidden],[aria-hidden=true]").remove();
  const lines = blockText($, root).split("\n").map((line) => line.replace(/\u200b/gu, "").trim()).filter(Boolean);
  return parseOfficialLines(lines, call, expectedDate);
}

export function parseOfficialLines(lines: string[], call: OfficialCall, expectedDate: string) {
  if ((call.expectedDate && call.expectedDate !== expectedDate) || call.identity?.some(pattern => !lines.some(line => pattern.test(line)))) {
    return { details: [] as SourceDetailSection[], status: "unmatched" as const, dates: [] as string[] };
  }
  const scopeStart = call.deadlineScope ? lines.findIndex((line) => call.deadlineScope!.start.test(line)) : -1;
  const scopeEnd = call.deadlineScope ? lines.findIndex((line, i) => i > scopeStart && call.deadlineScope!.end.test(line)) : lines.length;
  const deadlineScope = call.deadlineScope
    ? (scopeStart >= 0 && scopeEnd > scopeStart ? lines.slice(scopeStart + 1, scopeEnd) : []) : lines;
  const deadlineLines = deadlineScope.flatMap((line, i) => call.deadline?.test(line)
    ? [call.deadlineOnNextLine ? deadlineScope[i + 1] ?? "" : (line.match(call.deadline!)?.[1] ?? line)] : []);
  const dates = [...new Set(deadlineLines.flatMap((line) =>
    [...(line.match(/\bDeadline\s*:?\s*(.*)$/iu)?.[1] ?? line).matchAll(/\b(?:[A-Za-z]+ \d{1,2}(?:st|nd|rd|th)?,? \d{4}|\d{1,2}(?:st|nd|rd|th)? [A-Za-z]+ \d{4}|\d{1,2}\.\d{1,2}\.\d{4})\b/giu)]
      .map(([raw]) => {
        const numeric = raw.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})$/u);
        return numeric ? sourceDateOnly(`${numeric[3]}-${numeric[2].padStart(2, "0")}-${numeric[1].padStart(2, "0")}`)
          : sourceDateOnly(raw.replace(/(\d)(?:st|nd|rd|th)\b/iu, "$1").replace(/^([A-Za-z]+ \d{1,2}) (\d{4})$/u, "$1, $2"));
      }).filter((date): date is string => Boolean(date))))].sort();
  // A range may contain the opening date as well as the closing date.
  if (call.deadline && (!dates.length || dates.at(-1) !== expectedDate || (deadlineLines.length > 1 && dates.length !== 1))) {
    return { details: [] as SourceDetailSection[], status: dates.length ? "deadline_mismatch" as const : "unmatched" as const, dates };
  }
  const details: SourceDetailSection[] = [];
  for (const rule of call.sections) {
    const start = lines.flatMap((line, index) => rule.start.test(line) ? [index] : [])[((rule.occurrence ?? 1) - 1)];
    if (start === undefined) continue;
    const end = rule.end ? lines.findIndex((line, index) => index > start && rule.end!.test(line)) : start + 1;
    if (end <= start) continue;
    const text = lines.slice(start, end).join("\n");
    if (text.length > 6000 || /<\/?(?:script|style|img|link)\b/i.test(text)) continue;
    details.push({ kind: rule.kind, label: rule.label, text, sourceUrl: call.url });
  }
  return { details, status: details.length ? "matched" as const : "unmatched" as const, dates };
}
