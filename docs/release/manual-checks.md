# Manual checks and prepared investigations

Prepared 28 Dec 2026. None of these has been run unless a result is written next to it.
Record each result as: date, device and OS version, browser, pass or fail, and one screenshot for a failure.

## 1. Physical phone (about 10 minutes per phone)

Use one iPhone (Safari) and one Android phone (Chrome), on mobile data, at https://theweddingnest.in.

1. Open the home page. The opening photograph and headline appear, and nothing jumps.
2. Scroll to the end. Motion is smooth, no text is cut off and the page does not move sideways.
3. Open the menu. Every link is easy to read. Open one link, then use Back.
4. Play and stop one film on the home page.
5. Open the catering page. Open a photograph, move to the next one and close it.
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

## 5. D4 — 406 HTTP 5xx in 24 hours

**Without a token (owner):** Cloudflare dashboard → `theweddingnest.in` → Analytics → HTTP traffic. Select the 24 hours in question, filter by edge status code 5xx, and send screenshots of the breakdown by path, host, status code and method.

**With a token:** a token limited to *Zone → Analytics → Read* for this one zone, set in the shell as `CF_ANALYTICS_TOKEN` and never committed. Run the query in [production-acceptance-2026-12-25.md](production-acceptance-2026-12-25.md) (D4) for one 24-hour window at a time, starting with the window in which the owner saw 406. It has not been run, so confirm the field names against the live schema.

Classify every row; the counts must add up to the total:

| Row | Class | Action |
|---|---|---|
| `POST /api/enquiry`, 503 | Intentional refusal while intake is off | None. Record the count |
| `/api/enquiry`, 500 | Application failure (the catch-all) | Reproduce with a failing test, then fix |
| Any path, 520–530 | Cloudflare edge or routing failure | Compare the hour with the domain set-up on 24 Dec; investigate any later hour |
| Any other path, 5xx | Application or asset failure | Investigate |
