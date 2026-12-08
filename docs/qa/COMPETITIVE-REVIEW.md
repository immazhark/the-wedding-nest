# Competitive review — 8 December 2026

Method: one public-page read per site through the web fetch tool (no browser rendering, no Agent Reach or REA: neither is installed, and REA setup changes global agent configuration, which needs owner approval). Observed facts only; page text treated as untrusted. No forms submitted, nothing copied. Fetches return text, not screenshots, so layout, motion, mobile behaviour, accessibility and performance are **unknown** for every site. Not yet read: Shaadi Squad, Wedding Design Company, Colin Cowie, and any additional Hyderabad peers. Vedhika Events returned only its title tag (likely script-rendered): all details unknown, needs a browser pass.

## Observations

| Site | Observed (8 Dec 2026) | Unknown |
|---|---|---|
| Meragi | Venue-led. Headline "Venues that plan weddings, not just host them." One-step enquiry of about 5-6 fields (name, phone, month, location, venue decided, WhatsApp consent), plus WhatsApp and call-back buttons and a dates/guests/city/budget quick-match with a stated estimate range and caveat. Four case studies with guest count and budget bracket. Five named testimonials, "4,000+ weddings" and a 4.8/5 claim, "From ₹" venue prices, FAQ questions listed. | Photo quality, mobile, answers to FAQ |
| EthniQ Events | "Event management in Hyderabad" headline. Many Hyderabad-specific service pages (wedding planning, half-saree, dhoti ceremony, housewarming, destination, area page). Enquiry by form, proposal request, WhatsApp, phone. Captioned production photos, two featured work pages, FAQ page, qualitative pricing only, no reviews seen. | Case-study depth, rendering |
| LVR Events | Hyderabad event-management headline; service menu for weddings, corporate, milestones, private/cultural; contact form (name, email, phone, type, city, date, guests, note); WhatsApp stated inactive; images labelled concept imagery; 3 named testimonials; 4-question FAQ. | Real vs concept photography, Hyderabad pages |
| Devika Narain & Company | Founder-voice editorial positioning; about 17 featured couple showcases with location and year; no categories; contact page and social; no pricing or testimonials on home. | FAQ, enquiry form detail |
| WedMeGood | Marketplace: venues/vendors/photos/real weddings/blog; vendor ratings and starting prices; search-led flow. A different business model; not a template for TWN. | Form detail |

## Gap matrix (clean-room requirements, not a visual clone)

| TWN current evidence | Competitor evidence | Customer problem | Decision | Cost / risk | Acceptance test |
|---|---|---|---|---|---|
| Five-step planner with draft save, consent, WhatsApp fallback (README) | Meragi one short form plus WhatsApp and call-back | Long forms lose urgent or family-led visitors | **Retain** planner; **refine** only after measured completion data (no data yet) | Low; no tracking without approval | Planner e2e keeps passing; any shortening is A/B-able later |
| Only catering published; other service pages gated (M07) | EthniQ publishes many Hyderabad service pages | Search intent for specific ceremonies is unmet | **Defer** until M07 approves services and claims; never doorway pages | Content and truth risk | Page exists only for approved services with real detail |
| Real Hyderabad photography; story pages gated | Meragi case studies with guest count and budget bracket; Devika Narain showcases with place and year | Trust needs proof with context | **Refine** story template to show guest count, venue, ceremony only where the owner approves the facts | Owner facts needed (M07) | Story fields render only from approved records |
| No FAQ page (verify) | EthniQ /faq, LVR 4 questions, Meragi 6 | Process, timeline and budget questions | **Build** a short approved FAQ after the owner supplies answers; no invented answers | Owner content (M07) | Each answer traces to an owner decision |
| No public pricing | Meragi "From ₹" and estimate range; EthniQ qualitative | Budget anxiety | **Defer**: owner decision on pricing approach; do not invent figures | Commercial policy | Owner-approved wording only |
| No reviews or testimonials (none approved) | Meragi, LVR show named testimonials; Meragi 4.8/5 | Social proof | **Reject** any fake or unapproved proof; follow docs/customer-testimonials.md | Legal and trust risk | Only permissioned quotes |
| Phone and WhatsApp contact roles defined | EthniQ phone+WhatsApp+form; LVR WhatsApp inactive | Direct contact preference | **Retain** | None | Contact links test |
| Static-first, 51.5 KB home fonts, hero ≤90 KB | Unmeasured | Speed on mobile | **Retain** advantage; measure peers only with a browser | None | Budgets in DESIGN.md |

Common practice seen: Hyderabad-named service pages (local peers), case studies with context (Meragi, Devika Narain), several contact routes, FAQ. TWN advantages in the evidence so far: guided planner with draft save, consent handling, privacy and retention design, static performance budgets, bespoke typography and real photography. Rejected for now: marketplace features, booking or payment, customer dashboard, vendor directory, CRM, heavy animation, copying any competitor asset or wording.
