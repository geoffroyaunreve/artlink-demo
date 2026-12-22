import { describe, expect, it } from "vitest";
import { parseBanffArticle, parseBanffDirectory, parseHiapDirectory, parseKyotoDirectory, parseTokasDirectory, parseArtistcallsDirectory } from "@/modules/collection/institutions";
import { prepareSourceListings } from "@/modules/collection/prepare";
import { canonicalCollectionUrl } from "@/modules/collection/sources";

describe("institutional collection contracts", () => {
  it("preserves Banff raw deadlines and excludes it from automatic publication pending review", () => {
    const { entries } = parseBanffDirectory(`<a href="/node/19370"><div class="programTileWrapper">Residency <h3 class="embedTileTitle">Visual Arts - Embodied Making</h3></div></a>`);
    const item = parseBanffArticle(`<div class="node--type-program"><h1>Visual Arts - Embodied Making</h1> <p>Visual Arts | In Person</p> <div><span class="deadlineDate">Application Deadline</span> February 17, 2027</div></div>`, entries[0]);
    expect(item.deadline).toEqual({ rawText: "February 17, 2027", date: "2027-02-17", precision: "date_only" });
    expect(item.destinationCountries).toEqual(["Canada"]);
    expect(prepareSourceListings([{ item, fetchedAt: "2026-12-20T10:00:00Z", contentHash: "test" }], {}, [], new Date("2026-12-20")).held[0].reason).toBe("new_institution_requires_review");
  });
  it("recognizes empty current listings without treating news and closed Kyoto calls as open", () => {
    expect(parseHiapDirectory(`<section id="content"><h1>Open Calls</h1><div id="block1"><div class="column-container"></div></div></section>`).entries).toEqual([]);
    expect(parseTokasDirectory(`<div class="container-box"><div class="h2-block"><h2>Open Call</h2></div><p class="no-message">Currently no open calls</p><a href="/en/archive/application/2026/20260430-317.html">Past residency</a></div>`).entries).toEqual([]);
    const { entries } = parseKyotoDirectory(`<main><ul class="infoList"><li class="listItem"><a href="/en/news/20260615/"><span class="postItem-tag_end">募集締切</span><span class="listItem-main">Artist In Residence Program</span></a></li></ul></main>`);
    expect(entries[0].closed).toBe(true);
    expect(() => parseHiapDirectory("<h1>Access denied</h1>")).toThrow();
    expect(() => parseArtistcallsDirectory()).toThrow();
    expect(() => canonicalCollectionUrl("artistcalls", "/opencalls/test/")).toThrow();
    expect(() => canonicalCollectionUrl("banff_centre", "https://elsewhere.example/node/19370")).toThrow();
  });
});
