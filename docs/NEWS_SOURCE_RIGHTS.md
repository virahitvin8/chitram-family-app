# News Source Rights & Feed Adapter Policy

Detailed provenance ledger: [`research/source-rights-register.csv`](../research/source-rights-register.csv).

## Active Compliant Feed Adapters (`src/services/newsService.ts` + `supabase/functions/news-rss-proxy`)
- **ABP Desam Telugu (`https://telugu.abplive.com/home/feed`)** — Official RSS feed; displays publisher label, headline, short RSS snippet/timestamp, and outbound `Read at source` canonical link.
- **TV9 Telugu (`https://tv9telugu.com/feed`)** — Official RSS feed with publisher attribution and outbound canonical URL.
- **Google News Telugu (India)** & **Google News India (English)** — Public RSS topic feeds with outbound publisher attribution.

## Prohibited Adapters (Never Implemented)
- **Way2News** (`way2news.com/terms.html`) & **Inshorts** (`inshorts.com/tnc`) restrict automated scraping, private API extraction, and article copying/republication without written syndication agreements. FamilyPlayer draws clean card inspiration (vertical swipe deck) without scraping or embedding those providers until a signed publisher API contract exists.
