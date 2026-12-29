# Manual checks and prepared investigations

Steps only. Results, dates and when to repeat a check are in the [register](../launch-decisions.md).
Evidence for each section: date, device and OS version, browser, pass or fail per step, one screenshot of the home page and one of the décor page, and a screenshot or short screen recording for every failure. Sections 1 and 2 need the owner or someone holding the phone; emulated browsers do not replace them.

## 1. Physical phone (about 10 minutes per phone)

Use one iPhone (Safari) and one Android phone (Chrome), on mobile data, at https://theweddingnest.in.

1. Open the home page, then the décor page (its button reads "Explore décor"). The opening photograph and headline appear, and nothing jumps. The words are easy to read in daylight, and the photograph behind them is not too dark for your taste.
2. Scroll to the end. Motion is smooth, no text is cut off and the page does not move sideways.
3. Open the menu. Every link is easy to read, and the page behind does not scroll. Close it with the button. Open it again, open one link, then use Back.
4. Play and stop one film on the home page.
5. Open the catering page. Open a photograph, swipe to the next one, swipe back, and close it. You return to the same place on the page. Repeat with the phone sideways.
6. Tap the telephone, email and WhatsApp links. Each opens the correct app with the correct number or address. Do not send anything.
7. Complete the planner. It has four steps, asks for no name or telephone number, and opens WhatsApp with your choices. Do not send the message.
8. Turn the phone sideways on the home page and the planner. All content stays reachable.
9. Set the system text size to the largest value. Text stays readable and buttons still work.
10. Turn on Reduce Motion (iPhone) or Remove animations (Android). The page is complete without the motion.

## 2. Screen reader

Use VoiceOver on the iPhone and TalkBack on the Android phone.

1. The page title is read when the page opens. "Skip to content" is the first control and moves to the main content.
2. Move by headings. The order is logical and there is one main heading.
3. The menu button says its name and whether it is open. After closing, focus returns to the button.
4. Photographs have a useful description. Decorative images are silent.
5. Film buttons say what they play.
6. In the planner, each choice says its name and whether it is selected. The new step is announced after Continue.
7. In the photograph viewer, focus stays inside, and closing it returns to the same photograph.

## 3. Resend DNS

**Passed 28 Dec 2026; no owner action.** An independent audit compared the Resend account with the zone: the domain is verified and all four records match, including the `rsend` CNAME (`send.forge.rmta.net`). Receiving, open tracking and click tracking are off. Real inbox delivery is not verified. Repeat only after a DNS change.

Resend dashboard → Domains → `theweddingnest.in`. Compare each value with public DNS, read on 28 Dec 2026:

| Name | Type | Public value |
|---|---|---|
| `send` | MX | `feedback-smtp.ap-northeast-1.amazonses.com`, priority 10 |
| `send` | TXT | `v=spf1 include:amazonses.com ~all` |
| `resend._domainkey` | TXT | starts `p=MIGfMA0GCSqGSIb3DQEBAQUAA4GNADCBiQKBgQDsDxg0`, ends `lP1EEB8Y0QIDAQAB` |
| `_dmarc` | TXT | none |

Pass: the three values are the same and Resend shows the domain as verified. Do not change DNS and do not turn on email delivery. DMARC is a separate decision for when email delivery is planned.

## 4. D3 — analytics script stays off

**Passed 28 Dec 2026; D3 is closed.** Repeat after any change to the Cloudflare rules.

Pass: both counts are 0. The browser user agent matters, because Cloudflare does not inject the script for plain curl.

```bash
UA="Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36"
for p in / /plan-your-event/; do curl -s -A "$UA" "https://theweddingnest.in$p" | grep -c cloudflareinsights; done
```

Then run the console gates in `tests/e2e/planner-release.spec.ts` against the apex. They must pass with the CSP and the tests unchanged.

## 5. D4 — repeat check of HTTP 5xx

**D4 was closed on 28 Dec 2026.** Evidence: [production-acceptance-2026-12-25.md](production-acceptance-2026-12-25.md). To repeat: Cloudflare dashboard → `theweddingnest.in` → Analytics → HTTP traffic, last 24 hours, edge status 5xx, split by status code, host and path. Classify the rows with the [operations runbook](../operations-runbook.md#reading-http-5xx-in-cloudflare-analytics). Reopen D4 for any 530 on the apex or `www`, or any 5xx outside `/api/enquiry`.
