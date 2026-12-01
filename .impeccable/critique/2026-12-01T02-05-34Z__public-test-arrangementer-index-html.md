---
target: /test arrangementer
total_score: 27
p0_count: 0
p1_count: 2
timestamp: 2026-12-01T02-05-34Z
slug: public-test-arrangementer-index-html
---
# /test/arrangementer: 27/40

| # | Heuristic | Score |
|---|---|---|
| 1 | Visibility of status | 3 |
| 2 | Match with the real world | 3 |
| 3 | User control | 3 |
| 4 | Consistency | 2 |
| 5 | Error prevention | 3 |
| 6 | Recognition over recall | 3 |
| 7 | Flexibility | 3 |
| 8 | Aesthetic and minimal | 3 |
| 9 | Error recovery | 2 |
| 10 | Help | 2 |

Cognitive load: 2 of 8 fail.

**Works:** the A4 noticeboard metaphor and week paging; the clean timeline at 390.

**Issues:**
- [P1] News items dead-end. «Les mer» opens a dialog with the same text, a dead cloned «Les mer», and the body font switches to Newsreader. Fix: a real link target; the font and clone fix is in the mockup.
- [P1] At 1280×720 the posters shrink to unequal heights (293/270/270/248) and the captions fall below the fold. This needs a choice: drop the one-screen lock below about 800px height. `flex:none` was tried and made it worse.
- [P2] Phone: week arrows only at the top, and «Denne uka» hidden.
- [P2] Two headers for Fre 18. des. The empty week reads as a placeholder.
- [P2] The weekly programme is a footnote. It also contradicts itself: dars is listed for Thursday but the event is on Friday.

# Impeccable critique of /test (2026-12-01)

Register: brand. PRODUCT.md committed on `claude/impeccable-test-critique-baad1a` (9b289ea).

## Method

- Five independent design reviews, one per page.
- The impeccable detector v4.5.2, run from the local npx cache.
- Headless Playwright at 1440×900 and 390×844, served from `public/`.
- The [Human] overlay tab was skipped because of the headless rule.

The scores come from separate reviewers and are not calibrated against each other. Treat ±2 as noise.

| Page | Score /40 | Band | P1 issues |
|---|---|---|---|
| /test (forside) | 24 | Acceptable | 2 |
| /test/arrangementer | 27 | Acceptable | 2 |
| /test/stott-oss | 27 | Acceptable | 3 |
| /test/kontakt-oss | 24 | Acceptable | 3 |
| /test/blimedlem | 24 | Acceptable | 3 |

No P0 issues on any page. Nothing on any page reads as "AI made this" at first glance. The tells are local: equal triplets and some icon-row patterns.

## Site-wide (one fix, five files: the shared stylesheet)

1. **Focus rings fail on dark and green backgrounds (WCAG 2.4.7 / 1.4.11).**
   - The emerald ring `#157a55` measures 2.9:1 on `#062a23`.
   - Inside the green Støtt box it measures 1:1, so no ring is visible (verified by screenshot).
   - The util-bar ring is the old teal `#0d7480` (2.81:1).
   - Fix: a white ring inside dark sections.
2. **Rejected gold is still live on the front page** (verified):
   - the tab focus ring `#f3d491`
   - 5 prayer-icon strokes `#c9a35b` and 1 `#e0b354`
   - `.go-light:hover` gold is dead CSS (no element uses it)
   - all pages carry `--gold` and the overridden gold P1 button block
3. **The body background `#f7f9fa` (cool blue-grey) shows as seams between sections.** On the front page at 390 there is a 40px pale band between the dark hero panel and the dark noticeboard, and a band before Støtt moskeen.
4. **No skip link.** The phone menu does not close on Esc (checked on Kontakt).
5. **Colour format.**
   - Pure `#fff` is used throughout.
   - There is no OKLCH anywhere: 0 hits in all 5 files.
   - The other neutrals are already green-tinted hex.
   - This is code hygiene, not a visible defect.
6. **Dead CSS.** About 850 lines of other pages' CSS ship with every subpage. That is why stray gold survives.

## Absolute-ban hits

**Side-stripe bars** exist in only two places. There are no stripes on verse or hadith notes anywhere.
- Bli medlem `.ko section{box-shadow:inset 3px 0 0 #157a55}` (line 932): the «Godt å vite» sections, both widths. A true hit.
- Kontakt `.kc-addr{box-shadow:inset 3px 0 0 #062a23}` (line 918): the postcard's centre rule. A technical hit, defensible as a literal postcard; thinning it to 1px fixes it.
- Not a hit: Bli medlem `.a2-why li+li` 2px white at 28% (a neutral column divider).

**Identical card grids** (all are the owner's earlier picks, listed for completeness):
- Støtt oss: three ways to give (404×376 each) and three "Gaven din går hit" photo tiles.
- Bli medlem: three reasons.
- Kontakt: four `.kc-ways` icon rows.
- Front page: four contact rows.

**Other rules:**
- Bounce easing: Kontakt seal `cubic-bezier(.3,1.4,.5,1)` (line 584).
- Soft blur shadows on the front-page `.fs4-card` and `.bk10-unit` break the hard-offset language. A CSS comment says the owner asked for them.

**Clean on every page:** gradient text, glassmorphism, hero-metric, modal-first, em dashes (0), tracked uppercase kickers.

**Detector:**
- `#fff on #f7f9fa 1.1:1` on all 5 pages: the detector cannot see backgrounds set on images or parents, so treat these as likely false positives.
- `3.9:1 #fff on #3a8f70` on Støtt oss: real. It is the «Kopier nummer» chip in the green box (white at 16% over emerald).
- `cramped-padding`: section-level and mostly intentional full-bleed.
- `overused-font Inter`: identity, kept.
- `buried-raster`: hidden tab images on the front page; fine.
- `repeating-stripes-gradient`: the textarea's writing lines; intended.
