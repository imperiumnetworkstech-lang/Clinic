# Measuring results

## On launch day

1. Set `VITE_SITE_INDEXABLE=true` and `VITE_GA_MEASUREMENT_ID` on the live host, then publish again.
2. Open `/robots.txt`. It must not say `Disallow: /` on a line by itself.
3. [Google Search Console](https://search.google.com/search-console): add the domain and verify it.
4. Submit `https://expressionsdentalclinic.com/sitemap.xml`.
5. Use URL Inspection on `/dentist-candolim` and `/dentist-mapusa`, then "Request indexing".
6. Run Google's [Rich Results Test](https://search.google.com/test/rich-results) on: `/`, `/dentist-candolim`, `/dentist-mapusa`, `/team`, `/faq`, `/dental-implants-goa`, `/treatments/dental-implants` and one article. Google shows only some types there, so also use the [Schema Markup Validator](https://validator.schema.org/) for clinics, people and services.
7. Run [PageSpeed Insights](https://pagespeed.web.dev/) on the home page and both branch pages, on mobile.
8. Add `?utm_source=google&utm_medium=organic&utm_campaign=gbp-candolim` (or `gbp-mapusa`) to the website links on the two Google profiles.

## What Google Analytics records

Only for visitors who accept analytics. No names, phone numbers, symptoms or treatments are ever sent.

| Action                  | Event                       | `branch`                     |
| ----------------------- | --------------------------- | ---------------------------- |
| Taps a phone number     | `click_to_call`             | `mapusa`, `candolim`, `both` |
| Taps WhatsApp           | `whatsapp_click`            | `mapusa`, `candolim`, `both` |
| Taps directions         | `directions_click`          | `mapusa`, `candolim`, `both` |
| Starts the booking form | `book_appointment_start`    | not known yet                |
| Sends the booking form  | `book_appointment_complete` | `mapusa` or `candolim`       |

`both` means the button wasn't tied to one clinic, such as the one in the header. Both clinics share a phone number.

In Google Analytics: Admin → Custom definitions → create `branch` (event scope). Then mark `book_appointment_complete`, `click_to_call` and `whatsapp_click` as key events.

## Numbers to check each month

| Number                                      | Where                                                      | Month 1 | Month 2 | Month 3 |
| ------------------------------------------- | ---------------------------------------------------------- | ------- | ------- | ------- |
| Views and clicks, searches with "candolim"  | Search Console → Performance → Query                       |         |         |         |
| Views and clicks, searches with "mapusa"    | Search Console → Performance → Query                       |         |         |         |
| Clicks on the visitor pages                 | Search Console → Performance → Page                        |         |         |         |
| Clicks from the UK, Russia, Germany, others | Search Console → Performance → Countries                   |         |         |         |
| Calls and direction requests, Mapusa        | Google Business Profile → Performance                      |         |         |         |
| Calls and direction requests, Candolim      | Google Business Profile → Performance                      |         |         |         |
| New reviews, each clinic                    | Google Business Profile                                    |         |         |         |
| Booking requests, each clinic               | Admin → Enquiries                                          |         |         |         |
| Enquiries from international visitors       | Admin → Enquiries: phone numbers that don't start with +91 |         |         |         |

Visitors with an Indian SIM are missed by the last row, so also ask "Are you visiting Goa?" on the phone.

## Searches to watch

english speaking dentist candolim · dentist near candolim beach · dentist for tourists goa · emergency dentist north goa · dental implants goa cost · dentist candolim · dentist mapusa · dentist near me (from each area)

Write down the starting numbers in the first week. New pages usually need a few months to settle, so compare month with month, not day with day.
