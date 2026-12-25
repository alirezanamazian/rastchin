---
name: Rastchin
description: A quiet Markdown reader in which right-to-left and left-to-right are equally right.
colors:
  bg: "#ffffff"
  bg-dark: "#0f1318"
  panel: "#f6f7f9"
  panel-dark: "#151a21"
  raised: "#ffffff"
  raised-dark: "#0f1318"
  text: "#1f2328"
  text-dark: "#e2e7ed"
  muted: "#59636e"
  muted-dark: "#98a3b0"
  line: "#d9dee4"
  line-dark: "#2b323c"
  hover: "#eef1f5"
  hover-dark: "#1f262f"
  current: "#dfe5ed"
  current-dark: "#28313d"
  accent: "#0969da"
  accent-dark: "#6cb0ff"
  code: "#f2f4f7"
  code-dark: "#1a2028"
  mark: "#fff1a8"
  mark-dark: "#5c4a00"
  track: "#7d8792"
  track-dark: "#6b7682"
  note: "#0969da"
  note-dark: "#6cb0ff"
  tip: "#1a7f37"
  tip-dark: "#57c16b"
  important: "#8250df"
  important-dark: "#b796f5"
  warning: "#8a5d00"
  warning-dark: "#dba531"
  caution: "#cf222e"
  caution-dark: "#ff7b72"
  hl-key: "#cf222e"
  hl-key-dark: "#ff8e86"
  hl-str: "#0a3069"
  hl-str-dark: "#a5d0ff"
  hl-num: "#0550ae"
  hl-num-dark: "#7cbcff"
  hl-com: "#59636e"
  hl-com-dark: "#98a3b0"
  hl-fn: "#6639ba"
  hl-fn-dark: "#cbacf9"
  logo-arrow: "#ffd43b"
typography:
  body:
    fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Vazirmatn, Roboto, 'Noto Sans', 'Noto Sans Arabic', Tahoma, sans-serif"
    fontSize: "17px"
    fontWeight: 400
    lineHeight: 1.75
  body-rtl:
    fontSize: "17px"
    fontWeight: 400
    lineHeight: 1.9
  h1:
    fontSize: "2em"
    fontWeight: 700
    lineHeight: 1.4
  h2:
    fontSize: "1.5em"
    fontWeight: 700
    lineHeight: 1.4
  h3:
    fontSize: "1.25em"
    fontWeight: 700
    lineHeight: 1.4
  h4:
    fontSize: "1.08em"
    fontWeight: 700
    lineHeight: 1.4
  chrome:
    fontSize: "14px"
    fontWeight: 400
    lineHeight: 1.6
  panel-heading:
    fontSize: "13px"
    fontWeight: 600
    lineHeight: 1.6
  mono:
    fontFamily: "rastchin-arabic, ui-monospace, Menlo, Consolas, monospace"
    fontSize: "0.88em"
rounded:
  mark: "3px"
  path: "4px"
  inline: "5px"
  control: "6px"
  box: "7px"
  switch: "10px"
spacing:
  side: "300px"
  head: "48px"
  measure: "760px"
  popup: "320px"
components:
  icon-button:
    textColor: "{colors.muted}"
    rounded: "{rounded.control}"
    size: "34px"
  icon-button-hover:
    backgroundColor: "{colors.hover}"
    textColor: "{colors.text}"
  filter-input:
    backgroundColor: "{colors.raised}"
    textColor: "{colors.text}"
    typography: "{typography.chrome}"
    rounded: "{rounded.control}"
    height: "32px"
  file-row:
    textColor: "{colors.text}"
    typography: "{typography.chrome}"
    rounded: "{rounded.control}"
    padding: "4px 8px"
  file-row-hover:
    backgroundColor: "{colors.hover}"
  file-row-current:
    backgroundColor: "{colors.current}"
  contents-link:
    textColor: "{colors.muted}"
    typography: "{typography.chrome}"
    rounded: "{rounded.control}"
  contents-link-current:
    textColor: "{colors.accent}"
  code-block:
    backgroundColor: "{colors.code}"
    typography: "{typography.mono}"
    rounded: "{rounded.box}"
    padding: "14px 18px"
  popup-button:
    backgroundColor: "{colors.bg}"
    textColor: "{colors.text}"
    rounded: "{rounded.control}"
    padding: "3px 10px"
  switch:
    backgroundColor: "{colors.track}"
    rounded: "{rounded.switch}"
    width: "34px"
    height: "20px"
  switch-checked:
    backgroundColor: "{colors.accent}"
---

# Design System: Rastchin

## Overview

**Creative North Star: "The Category Standard, Played Straight"**

Rastchin looks like the Markdown readers people already know. Its one real difference is that both reading directions are equally right. The document is the page. The tools around it are small, grey and still.

The interface is a white page beside a cool grey panel, separated by hairlines. The dark theme keeps the same structure on a blue-black ground. Color marks a link, a place, a state or a kind of content.

**Key Characteristics:**
- One 760px reading column, with an optional full-width mode.
- One panel at inline-start that holds the filter, the files and the contents list together.
- Mirrored layout from one set of logical CSS rules, plus a looser line height for right-to-left text.
- Hairline borders and tonal fills in place of shadows.
- Local fonts only.

## Colors

Cool greys with one working blue. Every color has a light and a dark value; the `-dark` token is the same role in the dark theme.

### Primary
- **Link Blue** (`accent`): links, focus outlines, the caret, the current section in the contents list, pressed header tools, switches that are on, native checkboxes. Text selection uses it at 28%, a pressed tool at 12%.

### Neutral
- **Page** (`bg`): page, header, popup body and buttons.
- **Raised** (`raised`): the filter field on the panel; the same value as Page in both themes.
- **Cool Grey Panel** (`panel`): side panel, table header cells, popup header, diagram nodes.
- **Ink** (`text`): body text, headings, file names.
- **Quiet Ink** (`muted`): icons at rest, panel headings, inactive contents links, blockquotes, list markers, h5 and h6, diagram lines.
- **Hairline** (`line`): the default 1px border and the 3px blockquote rule. Alerts and diagrams use their own border colors.
- **Hover Grey** (`hover`): hovered rows and buttons, and the groove of the popup's theme control.
- **Current Grey** (`current`): the open file, and a header button while pressed.
- **Code Grey** (`code`): inline code and code blocks.
- **Switch Track** (`track`): the off switch in the popup.

### Content colors
- **Alert tones** (`note`, `tip`, `important`, `warning`, `caution`): the alert title at full strength, its border at 40% and its fill at 7%.
- **Syntax** (`hl-key`, `hl-str`, `hl-num`, `hl-com`, `hl-fn`): highlighted code only.
- **Mark** (`mark`): highlighted text.
- **Logo**: the `accent` light blue behind a white M, with a yellow arrow (`logo-arrow`) pointing left. The yellow appears nowhere else.

### Named Rules
**The One Blue Rule.** Interface color is Link Blue or grey. Other hues belong to document content (alerts, syntax, highlights) and the logo.

**The Two Places Rule.** The open file is marked by a grey fill and weight 600. The section being read is marked by blue text and weight 600. They stay distinguishable because both are visible at once.

## Typography

**Body Font:** the platform's interface font, with Vazirmatn, Noto Sans Arabic and Tahoma as fallbacks for Arabic script.
**Mono Font:** the platform's monospace font. A local Arabic face (`rastchin-arabic`, Geeza Pro at 125%) covers Arabic letters only, so spaces and punctuation keep the width of the code font.

### Hierarchy
- **h1** (700, 2em, 1.4) and **h2** (700, 1.5em, 1.4): a hairline below, 0.25em away.
- **h3** (700, 1.25em, 1.4) and **h4** (700, 1.08em, 1.4): no hairline.
- **h5, h6** (700, 1em, 1.4): Quiet Ink.
- **Body** (400, 17px, 1.75): the article, at most 760px wide.
- **Body, right-to-left** (400, 17px, 1.9): the article when its base direction is RTL.
- **Chrome** (400, 14px): panel (1.6), header (1.5) and popup (1.6). Weight 600 for the current item, folder heading and file name.
- **Panel heading** (600, 13px): "Files" and "Contents", in sentence case and Quiet Ink.
- **Mono** (0.88em; blocks at 1.6): code, keys and the original-text view (1.75).

Tables use 0.94em with tabular figures; footnotes use 0.9em. Headings use balanced wrapping. Formulas use KaTeX's own fonts, bundled with the extension.

### Named Rules
**The Looser Line Rule.** A right-to-left article gets line height 1.9, a left-to-right one 1.75. Each direction has its own setting.

## Layout

The panel is fixed at inline-start, 300px wide, and the page is padded by the same amount. A 48px sticky header holds the panel toggle, the folder / file path and the page tools. The article is centered at 760px with 40px 32px 120px around it; full-width mode removes the maximum.

In the panel, the filter comes first, then files (up to 55% of the height), then contents in the remaining space. Each list scrolls on its own. The files section exists only for local files; web documents show the filter and contents. Contents links indent 14px per heading level.

At 900px and below, the panel becomes a drawer of min(300px, 85vw) over a 40% black shade, and article padding drops to 28px 18px 96px.

The popup is 320px wide: a header with the main switch, then 40px rows with the label at inline-start and the control at inline-end. Plugins sit in a two-column grid inside a disclosure.

In print, the panel, header and buttons disappear and the article takes the full width.

### Named Rules
**The Direction Rule.** Layout uses logical properties, so one rule serves both directions. The panel-toggle icon and the folder chevrons are mirrored by their own right-to-left rules. The page takes its direction from the document, and each block can differ from it. Code, formulas and diagrams stay left-to-right, except plain blocks of right-to-left text.

**The Bullet Stays Rule.** When one list item, table cell or heading differs in direction, only its text turns. Its bullet and alignment stay on the side of the list, table or page.

## Elevation & Depth

Flat, with depth from tone and hairlines. A shadow appears only on something that sits on top of something else.

### Shadow Vocabulary
- **Raised segment** (`0 1px 2px #0003`): the selected theme option in the popup.
- **Floating button** (`0 2px 8px #0002`): the back-to-top button.
- **Drawer** (`0 8px 32px #0004`): the panel on a narrow window.

The image viewer uses an 80% black backdrop (`#000c`) and no shadow.

### Named Rules
**The Only What Floats Rule.** Panels, code blocks, alerts and tables have no shadow.

## Shapes

Small, even corners: 6px for controls and list rows, 7px for code blocks, alerts, the popup notice and the theme control. Smaller pieces step down: 5px for inline code and theme segments, 4px for the folder link, 3px for highlights. The switch is a full pill at 10px. Tables are square.

Icons are drawn on a 24px grid with a 1.7 stroke, round caps and joins, and no fill; the theme icon alone has a filled half. They render at 18px in the header and the back-to-top button, 16px in the filter and the file list. Disclosure chevrons are 1.6px CSS borders.

## Components

### Buttons
Quiet until needed.
- **Icon button:** 34px square, 6px corners, Quiet Ink, no border or fill. Hover adds Hover Grey and Ink; pressing adds Current Grey. A toggle that is on is Link Blue on a 12% blue tint. Each has a label and tooltip, with its shortcut where one exists.
- **Back to top:** the icon button with a page fill, hairline and floating shadow, 20px from the bottom and inline-end. It appears after 600px of scroll.
- **Copy:** a small bordered text button in the top corner of a code block, on the side where its text ends. It appears on hover or keyboard focus, and always on touch screens. Its text reports the result for 1.5 seconds.
- **Popup button:** page fill, hairline, 6px corners, 3px 10px padding, Hover Grey on hover.

All show a 2px Link Blue outline on keyboard focus.

### Inputs
- **Filter:** 32px high, hairline border, 6px corners, 16px search icon at inline-start. Focus turns the border blue and draws the outline. The `/` key focuses it.
- **Switch:** a native checkbox repainted as a 34 by 20px pill with a 16px thumb. Off is Switch Track, on is Link Blue with the thumb at inline-end.
- **Theme control:** native radio buttons repainted as three segments in a Hover Grey groove; the selected one is raised.
- **Language:** a native select with its own chevron.
- **Disabled:** when the extension is off, the whole options group drops to 50% opacity.

### Navigation
- **File rows:** icon and name, 6px corners, 4px 8px padding, Hover Grey on hover. Folders open in place, with a chevron that points toward the reading direction and turns down when open.
- **Contents links:** Quiet Ink, turning to Ink on hover and blue at the current section. The list scrolls to keep that section visible.
- **Drawer:** on narrow windows, opening moves focus to the filter and makes the page inert. Escape or the shade closes it and returns focus to the toggle.

### Document blocks
- **Code block:** Code Grey, 7px corners, 14px 18px padding, horizontal scroll, reachable by keyboard.
- **Alert:** a full border and light fill in its tone, 7px corners, with the title in the tone color. It carries no icon.
- **Blockquote:** Quiet Ink with a 3px hairline-colored rule at inline-start.
- **Table:** square cells with hairline borders and a panel-colored header row, scrolling sideways when wide.
- **Diagram:** Mermaid's base theme fed from the page tokens: panel-colored nodes, Quiet Ink lines and borders, body font, no shadow. It redraws when the theme changes.
- **Image:** opens in a viewer at up to 95% of the window unless it is already a link.

### Motion
Opacity and chevron changes take 120ms. Reduced-motion settings remove them.

## Do's and Don'ts

### Do:
- **Do** use logical properties (`inline-start`, `inline-end`) for layout, and check each change in both directions.
- **Do** add both a light and a dark value for every new color.
- **Do** start every reader selector with `.rastchin` or a `rastchin-` class, because the styles are injected into the opened document.
- **Do** build controls on native inputs, so keyboard and assistive technology support come with them.
- **Do** keep the 2px `accent` focus outline on every control.
- **Do** draw new icons on the 24px grid with a 1.7 stroke.

### Don't:
- **Don't** use alert, syntax or logo colors for interface states.
- **Don't** put a shadow on anything that does not float above the page or its groove.
- **Don't** load remote fonts, scripts or icons.
- **Don't** move a list's bullets or a table's alignment to match one item's direction.
- **Don't** use `left` or `right` except inside the code box, where the copy button needs them.
