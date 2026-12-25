# SEO audit

Checked on 25 December 2026 by crawling every page of the new website on this computer: 35 pages before the work, 49 after. The live website still runs the old design, so rankings and Google's own reports were not part of this audit.

## Not live yet

- The new website tells Google to stay away until launch. Set `VITE_SITE_INDEXABLE=true` on the live host on launch day. **Without this setting, nothing here can rank.**
- All page addresses point to `https://expressionsdentalclinic.com` (no `www`). The host must send `www` and `http` visitors there with a permanent redirect.

## Found and fixed

| Area                | Found                                                                                                    | Now                                                                                      |
| ------------------- | -------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| Titles              | Home page title was 61 characters                                                                        | All under 60, all different                                                              |
| Descriptions        | Team page description was 156 characters                                                                 | All 155 or fewer, all different                                                          |
| Main headings       | One per page, correct                                                                                    | No change                                                                                |
| Heading order       | FAQ page jumped from level 1 to level 3                                                                  | Fixed                                                                                    |
| Image descriptions  | None missing                                                                                             | No change                                                                                |
| Image sizes, format | AVIF and WebP with width and height, lazy loaded                                                         | No change                                                                                |
| Broken links        | None                                                                                                     | None                                                                                     |
| Redirect chains     | None                                                                                                     | None                                                                                     |
| Duplicate addresses | `/faq/` and `/faq` both opened                                                                           | An address ending in `/` moves permanently to the one without                            |
| Canonical tags      | Present on every page                                                                                    | Present on new pages too                                                                 |
| Sitemap, robots.txt | Present, automatic                                                                                       | New pages are added automatically                                                        |
| 404 page            | Real 404 status with a helpful page                                                                      | No change                                                                                |
| HTTPS               | The Vercel settings already force it                                                                     | Check again if the site goes to Hostinger                                                |
| Branch pages        | None. Both clinics shared `/contact`                                                                     | Two separate pages, no shared paragraph (checked by a test)                              |
| Structured data     | Treatments used a type that can't name a provider. Candolim used a photo of the Mapusa shop front        | Treatments use `Service`. Each clinic has its own photo, page, areas served and language |
| Claims              | "Pain-free experience" on the home and reviews pages. Superlatives in the old About text                 | Reworded factually                                                                       |
| Slow database       | Visitors could wait up to 3 seconds when the database was slow                                           | Visitors see the saved copy at once, and it refreshes in the background                  |
| Home page photo     | Waited behind the page's scripts: 3.3 seconds on a slow phone                                            | Requested first: about 2.4 seconds at worst                                              |
| Private notes       | The browser code imported the full clinic data file, which holds internal notes and unanswered questions | It imports a public file only. The build stops if an unanswered placeholder would get in |

## Speed on a simulated slow phone

Slow 4G and a slowed-down processor, production build, on this computer. These are lab numbers, not Google's.

| Page                 | Largest item shown | Layout shift |
| -------------------- | ------------------ | ------------ |
| Home                 | 1.5–2.4 s          | 0            |
| Dentist in Candolim  | 1.5 s              | 0            |
| Dental emergency     | 1.3 s              | 0            |
| Implants (treatment) | 1.6 s              | 0            |
| About                | 1.9 s              | 0            |

Google's "good" limit is 2.5 s. The project's own target of 2.0 s is not always met on the home page. Response to taps (INP) needs real visitors, so check it in Search Console after launch.

## New pages

| Address                         | For                                    |
| ------------------------------- | -------------------------------------- |
| `/dentist-candolim`             | Visitors and residents on the coast    |
| `/dentist-mapusa`               | Families in and around Mapusa          |
| `/english-speaking-dentist-goa` | Main page for international visitors   |
| `/dental-emergency-candolim`    | Toothache and accidents on holiday     |
| `/dental-implants-goa`          | Implants for visitors                  |
| `/root-canal-goa`               | Root canal during a stay               |
| `/teeth-whitening-goa`          | Whitening on holiday                   |
| `/dental-checkup-goa-tourists`  | Check-ups for tourists                 |
| `/blog/…` (6 articles)          | Common patient questions, with sources |

Addresses have no `/` at the end, like the rest of the site. The version with `/` redirects.

The visitor pages cover travel and timing. The existing `/treatments/…` pages explain the treatment for local patients. They link to each other and have different titles, so they shouldn't compete.

## Redirects waiting for approval

No existing address was changed or removed. One is recommended:

| From                      | To                              | Why                                                     |
| ------------------------- | ------------------------------- | ------------------------------------------------------- |
| `/international-patients` | `/english-speaking-dentist-goa` | Same purpose. Two similar pages compete with each other |

It still works, but the menus now link to the new page instead.

`/emergency-dentist-goa` should stay: it covers both clinics, and the new page is about holidays in Candolim.

## Not done, and why

- **Google's Rich Results Test:** not run, because the new site isn't online. The structured data was checked here for valid format and main fields. Steps are in `MEASUREMENT.md`.
- **Embedded map:** it opens when the visitor taps "Show the map". Loading it at once would slow the page and set Google cookies without consent.
- **Price range:** left out until the clinic decides. Prices are not shown on the site, by the clinic's earlier decision.
- **Doctor review:** the new health text and articles are marked `needs-doctor-review`. A dentist must approve them before launch.
