# Globe opportunity review — 2026-09-28

This is a point-in-time review for the **local** globe implementation, not approval to publish or update production data. The host's call page was checked against the stored application deadline. A map point represents the named **city centre**, not the residency's building; the coordinate source for each point is stored in `data/opportunities/gate-1.json`.

| Opportunity | Official call / location evidence | Result on 2026-09-28 |
| --- | --- | --- |
| La Manchoza 2027 | [Call and Tapalpa](https://manchoza.com/open-call?lang=en) | Open to Sep 30; Tapalpa confirmed. |
| Atelier Josepha 2027 | [Call](https://www.josepha.org/call/), [Ahrenshoop](https://www.josepha.org/info/) | Open to Oct 1; Ahrenshoop confirmed. |
| c.r.e.t.a. rome 2027 | [Call and Rome address](https://www.cretarome.com/application-info-schedule) | Open to Oct 1; Rome confirmed. |
| SAM Cycle 4 | [Official application portal](https://samresidencies.smapply.org/prog/cycle4/), [museum call](https://www.singaporeartmuseum.sg/residencies/announcements/open-call-cycle-4) | Open to Sep 30, 23:59 GMT+8; Singapore confirmed. |
| Hayama 2027 | [FAQ](https://www.hayamaresidency.com/faqs) | Open to Sep 30, 23:59 Eastern Time; Hayama confirmed. |
| SAT Dome 2027–2028 | [Call](https://sat.qc.ca/en/calls/dome-production-residency-2027-2028-program/), [official guide](https://docs.google.com/presentation/d/1DLErYir-SMRdutJdLctTB5GgDbXUFmmwizHJyhwhpnI/htmlpresent), [Montreal venue](https://sat.qc.ca/en/discover-the-sat/) | Open to Oct 18, 23:59 Eastern Time; Montreal confirmed. |
| ANAT Synapse 2027 | [Call](https://www.anat.org.au/program/2027-synapse-call/) | Open to Oct 14, 15:00 ACDT; the host research organisation is not fixed, so **no map point**. |
| In Cahoots 2027 | [Host call](https://incahootsresidency.com/how-to-apply/), [application portal](https://opportunities.wearecreativewest.org/opportunity/17824/CAFE) | Open to Oct 1, 23:59 Pacific Time; Petaluma confirmed. |
| Djerassi 2027 | [Call](https://djerassi.org/apply/2027residency/), [Woodside address](https://djerassi.org/contact/) | Open to Oct 9; Woodside confirmed. |
| Pedvale autumn 2026 | [Official call](https://www.pedvale.lv/en/artists-residency/open-call-for-autumn-residency-2026/) | **Closed Sep 20**; no map point or open-catalog result. Its historical record is retained, but its old verification date is not refreshed as if it were a current launch opportunity. |

The nine still-open records were rechecked in the local dataset. Pedvale remains in the original ten-record dataset, so `pnpm catalog:launch-check` continues to fail on that record. Replace or separately handle it before using the ten-record launch-quality gate. Recheck deadlines again immediately before any production draft/publish decision, especially the Sep 30 calls.

## City-coordinate audit — 2026-09-29

All eight mapped programmes were compared with their stored coordinate-source records. Their signed latitude/longitude values match those source records (to the precision stored); none has a swapped latitude/longitude or east/west sign. These are **city reference points, not exact residency venues**. For example, [La Manchoza's own site](https://manchoza.com/open-call?lang=en) locates the residency outside the centre of Tapalpa, while the map point deliberately uses [Tapalpa's city coordinate](https://www.wikidata.org/wiki/Q2270558). The other two programmes have no verified fixed city point and remain off the globe.

| Programme city | Stored latitude, longitude | Coordinate record |
| --- | --- | --- |
| Tapalpa | 19.945, -103.75778 | [Wikidata Q2270558](https://www.wikidata.org/wiki/Q2270558) |
| Ahrenshoop | 54.38139, 12.42 | [Wikidata Q402819](https://www.wikidata.org/wiki/Q402819) |
| Rome | 41.89306, 12.48278 | [Wikidata Q220](https://www.wikidata.org/wiki/Q220) |
| Singapore | 1.3, 103.8 | [Wikidata Q334](https://www.wikidata.org/wiki/Q334) |
| Hayama | 35.27206, 139.58625 | [Wikidata Q1342807](https://www.wikidata.org/wiki/Q1342807) |
| Montreal | 45.50334, -73.58684 | [Wikidata Q340](https://www.wikidata.org/wiki/Q340) |
| Petaluma | 38.24583, -122.63139 | [Wikidata Q720087](https://www.wikidata.org/wiki/Q720087) |
| Woodside | 37.42972, -122.25417 | [Wikidata Q984177](https://www.wikidata.org/wiki/Q984177) |

The visible offshore displacement was a rendering error: on high-density screens the WebGL canvas had a larger CSS size than its containing stage, while marker projection used the stage size. The marker projection also used a radius slightly above the textured surface. Both have been corrected locally; no coordinate data or production database rows were changed by this review.
