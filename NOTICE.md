# Attribution

The MIT license covers original application code and editorial summaries. Source materials and portraits retain their original terms; no ownership of government records or third-party images is asserted.

- Membership: [United States Senate directory](https://www.senate.gov/senators/).
- Assignments: [Committee assignments of the 119th Congress](https://www.senate.gov/general/committee_assignments/assignments.htm).
- Biographies: [Congressional Directory, February 20, 2026 edition](https://www.govinfo.gov/content/pkg/CDIR-2026-02-20/pdf/CDIR-2026-02-20.pdf), U.S. Government Publishing Office.
- Portraits: [unitedstates/images](https://github.com/unitedstates/images), organized by Bioguide ID. Images can be historical. See the upstream repository for provenance and terms.
- Policy records: each entry in `data/policy-evidence.json` contains its primary-source URL, title, publication date, bilingual paraphrase, and interpretation caveat.
- Banking jurisdiction: [Senate Banking Committee](https://www.banking.senate.gov/about/jurisdiction).

Civic Atlas (formerly Senate Atlas) is independent and is not affiliated with or endorsed by the United States Senate, any senator, any party, GitHub, or OpenAI.

- House roster and committees: [Office of the Clerk](https://clerk.house.gov/xml/lists/MemberData.xml); websites from the [official House directory](https://www.house.gov/representatives).
- Government and civics materials: official Supreme Court, Federal Judicial Center, White House, USA.gov, National Archives, congressional, statutory, and departmental pages individually linked in `data/government.json` and `data/learning-guide.json`.
- Historical event evidence: GovInfo public-law records, House Clerk votes, and the Supreme Court opinion linked in `data/politics-events.json`.

## Added photographs

The 456 photographs in `public/media/` are **not covered by the application's MIT license**. Each image has its source page, original image URL, photographer/agency credit, license, license URL, identity, and bilingual caption in `data/media.json` and `data/cabinet-portraits.json`. The public website exposes this registry at `#photos`.

- 426 House portraits: exact Bioguide-ID images from `unitedstates/images`, attributed to the U.S. Government Publishing Office; public domain.
- Nine justices and the President/Vice President: official government portraits; public domain, with per-image provenance.
- Fifteen executive department heads: official portraits published by the White House; public domain. Each entry also links the current leadership record used to verify the person.
- Jensen Huang: Anders Eidesvik, CC BY 4.0. The image is from Stanford on April 30, 2026; it is not a photograph of the December hearing.
- Capitol exterior: U.S. government source; public domain.
- White House exterior: Daniel Schwen, CC BY-SA 3.0.
- Supreme Court exterior: Mathieu Landretti, CC BY-SA 4.0.

These are copies of source photographs/thumbnails. CSS crops only affect their on-screen presentation; the checked-in image bytes were not edited. Building photos are clearly labeled as exterior reference views, not scenes from a selected event. Follow each image's own license when redistributing it. Unavailable portraits remain explicit placeholders and never use a different person's photograph.

## U.S. state map

State outlines derive from the U.S. Census Bureau's 2017 cartographic boundaries through [us-atlas 3.0.1](https://github.com/topojson/us-atlas). Credit: **U.S. Census Bureau; us-atlas / Copyright 2013–2019 Michael Bostock**. The us-atlas geometry is distributed under the ISC license, not the application's MIT license. The complete ISC notice is retained in `data/us-map.json`, the built dataset, and [the map source record](docs/research/us-map-sources.md). The map is a generalized state selector, not a congressional district boundary or address lookup service.
