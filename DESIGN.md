---
name: Goldirham
description: A quiet two-sided page. White holds the figures, silver holds their sources, and one gold coin turns it over.
colors:
  paper: "#ffffff"
  silver: "#e6e8ec"
  ink: "#211418"
  quiet: "#6a5d61"
  quiet-on-silver: "#5c5155"
  line: "#d9d5d6"
  line-on-silver: "#c6c9d0"
  gold: "#b07d10"
typography:
  display:
    fontFamily: "Hanken Grotesk, system-ui, sans-serif"
    fontSize: "clamp(2.7rem, 5.4vw, 4.6rem)"
    fontWeight: 500
    lineHeight: 1.04
    letterSpacing: "-0.035em"
  headline:
    fontFamily: "Hanken Grotesk, system-ui, sans-serif"
    fontSize: "clamp(2.3rem, 4vw, 3.4rem)"
    fontWeight: 500
    lineHeight: 1.06
    letterSpacing: "-0.03em"
  title:
    fontFamily: "Hanken Grotesk, system-ui, sans-serif"
    fontSize: "clamp(1.45rem, 2.1vw, 1.8rem)"
    fontWeight: 500
    lineHeight: 1.22
    letterSpacing: "-0.018em"
  lead:
    fontFamily: "Hanken Grotesk, system-ui, sans-serif"
    fontSize: "clamp(1.2rem, 1.7vw, 1.4rem)"
    fontWeight: 400
    lineHeight: 1.5
  body:
    fontFamily: "Hanken Grotesk, system-ui, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 400
    lineHeight: 1.6
  small:
    fontFamily: "Hanken Grotesk, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.55
  figure:
    fontFamily: "Hanken Grotesk, system-ui, sans-serif"
    fontSize: "clamp(2.8rem, 5.4vw, 4.4rem)"
    fontWeight: 500
    lineHeight: 1
    letterSpacing: "-0.04em"
    fontFeature: "tnum"
  mono:
    fontFamily: "JetBrains Mono, ui-monospace, monospace"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: 1.9
spacing:
  page: "1120px"
  gutter: "max(88px, (100vw - 1120px) / 2)"
  gutter-narrow: "22px"
  bar: "72px"
  section: "clamp(110px, 17vh, 180px)"
  stack: "clamp(44px, 8vh, 84px)"
components:
  text-link:
    textColor: "{colors.ink}"
    height: "44px"
  range:
    backgroundColor: "{colors.ink}"
    height: "44px"
---

# Design System: Goldirham

## Overview

**Creative North Star: "Two sides of one coin"**

The page has a front and a back. The front is white and holds the figures. The back is silver and holds the files, formulas, passages and reports behind them. One gold coin sits on the page, and flipping it turns everything over.

The coin is the only object, the only colour and the only show. Everything else is ink on an empty page: one typeface, normal widths, large sizes, plenty of room. If something new needs a box, a badge or a second colour to work, the wording or the layout is wrong.

**Key characteristics:**
- One typeface, Hanken Grotesk, at two weights in most places (400 and 500 or 600)
- No panels, cards, pills, icons, shadows or gradients in the page itself
- Text never smaller than 1rem on desktop
- Misses set exactly like wins, told apart by the word
- One real WebGL coin that carries the current section's number

## Colors

- **Paper** (paper): the front of the page.
- **Silver** (silver): the back of the page.
- **Ink** (ink): all text, slider tracks, chart marks. 17.8:1 on paper, 14.5:1 on silver.
- **Quiet** (quiet, quiet-on-silver): source lines, inactive navigation, asset names. At least 6:1 on its own ground.
- **Line** (line, line-on-silver): table rules and the empty part of a slider. Never text.
- **Gold** (gold): the hovered row's underline. Every other bit of gold belongs to the coin.

**The One Colour Rule.** Gold means the coin. Do not use it for links, buttons, headings or states.

## Typography

Hanken Grotesk does everything. JetBrains Mono is only for text inside `pre`: the setup commands and the cited passage. File paths in running text stay in Hanken Grotesk.

- **Display:** the opening line on each side and the closing line.
- **Headline:** tool names.
- **Title:** the point each section makes, written as a full sentence.
- **Lead:** one short paragraph under a tool name.
- **Body and small:** 1.125rem and 1rem. Paragraphs stop at 58 characters.
- **Figure:** large numbers with their unit underneath. Any number in a column uses tabular numerals.

## Layout

A 1120px column. Most sections are two columns: the claim on the left, the evidence on the right. The right margin is always at least 88px on wide windows because the coin rolls down it, so the coin never covers a figure.

Each section is a **leaf** with two faces in the same grid cell, `.face.front` and `.face.back`. The cell is as tall as the taller face, and both start at the top, so a heading holds its place when the leaf turns.

One breakpoint, 860px. Below it everything is one column, the coin comes first, and it docks in the bottom right corner.

## Components

- **Bar:** wordmark, five section links, and Figures / Sources. Below 860px the wordmark goes and only the other side's name is shown.
- **Text link:** ink with a 1px underline at 40%, full strength on hover. 44px tall when it stands alone. There are no filled buttons.
- **Turn link:** looks like a text link and turns one section over ("See the passage it read", "Back to the answer"). Focus moves to the matching link on the other side.
- **Ranking list:** each row is underlined by its own score, so a full-width line would be a 10. Rows slide to their new places when the weights change.
- **Dropped headline:** struck through, with the reason beneath it.
- **Lens steps:** six words in a row, the current one in ink. The price line below draws in as steps pass, and is struck out when the setup is withdrawn.
- **Range line:** an interval as a line, its average as a dot, zero as an upright tick. The same numbers are always written underneath.
- **Results table:** result, measure, target, and the word Met or Missed.

### The coin

Drawn in Three.js from a line of text: the text becomes a height mask, the mask is blurred into a bevel, and the bevel becomes the normal, tone and roughness maps of a metal disc. Gold in front, silver behind.

- **In the opening** it carries a figure and its unit; the back carries the file that figure comes from.
- **In the margin** it carries the number alone, and `src` on the back.
- **Pointing at a tool** strikes that tool's figure on it.
- **Clicking or dragging it** flips it and turns the page.
- **Scrolling** rolls it down the right edge. How far down it is shows how far down the page you are. Left alone, it stands its number upright.

It loads after the page is readable.

## Motion

- **Turn:** a leaf swings out in 260ms and in over 760ms, landing slightly past flat. Leaves on screen follow each other by 110ms.
- **Toss:** 950ms for a flip, then a rattle as it settles.
- **Re-rank:** rows slide for 600ms.
- **Colour and underline changes:** 160ms.

Nothing fades or slides in on scroll. With reduced motion the coin holds still, changes at once, and leaves cross-fade in 160ms.

## Do's and Don'ts

- **Do** give every figure a source, on the same face or directly behind it.
- **Do** set a miss at the same size, weight and position as a win.
- **Do** write headings as plain sentences that say what the evidence shows.
- **Do** keep every figure as real text. The coin repeats figures; it never holds the only copy.
- **Don't** add a second typeface, a display face, or widths other than normal.
- **Don't** add cards, pills, badges, icons or uppercase labels above headings.
- **Don't** add another moving object. The coin is the only one.
- **Don't** let the coin rest on top of text on a wide window.
