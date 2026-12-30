# SAGE: SVG Authoring and Gallery Environment

SAGE is an Eleventy site, a small set of conventions for live SVG artwork, and the `sage` command
that applies them. You draw in `vi` with the real gallery page open beside you, and the site is
published to GitHub Pages.

SAGE is a studio and a gallery in one environment. The `.svg` you edit is the published artwork and
the source visitors can read, with no export or build step between them, and the page you draw
beside is the page visitors see. You only ever edit the `.svg` and its front matter: the server,
the PNGs, alternates' pages and the lists all follow on their own. Two rules follow:
- **The work comes first.** Every page opens with a work at full size. The site's own title and
  navigation are at the bottom.
- **The making is visible.** Visitors can show a piece's underdrawing and read its source, and
  this repository, the tool included, holds every piece's history. Comments, notes and drafts are
  public by design.

## First-time setup

You need Node, Google Chrome and `vi`.

```sh
npm install           # install Eleventy and friends
npm link              # put `sage` on your PATH
sudo apt install fzf  # the picker used by `sage edit`
```

## From a new work to a published one

```sh
sage new moon-gate    # creates a draft, opens Chrome and vi
```

1. Draw in `vi`. Each save reloads the page in Chrome, showing the new art and source.
2. Quit `vi`. SAGE writes `moon-gate.png` and stops the server.
3. Edit `src/works/2026/moon-gate/index.md`: set the title and tags, write any text to show below
   the piece, and add a `published` date.
4. Run `sage check`, and fix anything it reports.
5. Commit everything, including the PNG, and push to `main`. The site deploys itself.

## Commands

`sage --help` and `sage <command> --help` print a short summary.

| Command | What it does | Example |
|---|---|---|
| `sage` | Reopen the last file edited, main piece or alternate | `sage` |
| `sage new <slug> [--year YYYY]` | Create a draft work and edit it. The year defaults to this one | `sage new moon-gate` |
| `sage add <file> --year YYYY [--slug name]` | Import an existing `.svg` as a draft | `sage add ~/old/Gate.svg --year 2019` |
| `sage alt <slug> <name>` | Copy the main piece to an alternate and edit it | `sage alt moon-gate warm-palette` |
| `sage edit <slug> [<name>]` | Edit a main piece, or its alternate `<name>` | `sage edit moon-gate warm-palette` |
| `sage edit [<text>]` | Find a piece with the picker | `sage edit gate` |
| `sage png <slug>` | Generate one work's PNGs, alternates included | `sage png moon-gate` |
| `sage png --all [--force]` | Generate each PNG that is missing or older than its `.svg`. `--force` regenerates all | `sage png --all` |
| `sage export <slug> [<name>]` | Write a self-contained copy of a piece to `export/`, for another site | `sage export moon-gate` |
| `sage check` | Report problems in every work and in `site.json`, and exit nonzero if there are any | `sage check` |

Slugs and alternate names are lowercase and dash-separated. If a slug exists in two years, write
`2026/moon-gate`. `page` is reserved, because a year's later list pages are at `/works/2026/page/2/`:
`sage new` and `sage add` refuse it, and `sage check` reports a work named `page`.

## Finding artwork

You don't need to remember names.

| You type | What happens |
|---|---|
| `sage` | Reopen the last file edited |
| `sage edit` | Open the picker |
| `sage edit gate` | Open the only match directly, or open the picker with `gate` filled in |
| `sage edit moon-gate` | An exact slug skips the picker |

The picker lists every main piece and alternate, most recently changed first. Type any part of the
year, slug, alternate name, title or tags. Enter opens the selection, and Esc cancels.

## Editing sessions

An editing session starts the Eleventy server (unless one is already running on the port), opens
the work's page in a Chrome window and runs `vi` in your terminal. Saving the `.svg` or
`index.md` updates the page. The active tab and the toggles survive a save.

When you quit `vi`, SAGE closes that window, writes the PNG if it is missing or older than the
`.svg`, then stops the server if this session started it.

The window runs in a Chrome of its own, with its own profile in `.cache/chrome/`, so the session
can close it; a window in your everyday Chrome would be out of its reach. It has none of your
extensions, bookmarks or sign-ins, but it keeps its own size and zoom from one session to the next. If the page stops updating, the build has probably failed: see
`.cache/eleventy.log`.

Run one editing session at a time. A second session in another terminal shares the first one's
server, but quitting the first stops that server, and the second session's page stops updating
until it ends.

The session differs from the live site in only a few ways: drafts have pages, there is no PNG tab,
and a missing PNG doesn't stop the build. Editing an alternate opens its own page.

## The site

The work comes first, and nothing sits above it.

- **A work page** opens with a slim tab line, `rendered`, `source` and `png`, over the piece. The
  piece is as large as the window allows, inside its art width, on the work's background color.
  Below it come the title, the year, the text from `index.md`, and the work's tags. Then come the
  work's alternates, if it has any, each shown the same way, with "Moon Gate · alternates" as
  their running head.
- **The tabs:** Rendered is the live `.svg`, Source is its highlighted code, and PNG is the
  generated image. The current tab is in bold. On the Rendered tab, the toggles, such as `underdrawing`, sit at the right end
  of the tab line, in bold while their layer is showing. The page address keeps the tab and the
  toggles, so any view can be linked to.
- **The home page** shows every published work, newest first after any pinned one, each exactly as on its own page:
  tabs, piece, title, year, text and tags. **A tag page** (`/tags/abstract-series/`) and **a year
  page** (`/works/2026/`) show their works the same way, with the tag or year as a running head at
  the start of each work's tab line, hidden on a phone. Each work's tab line is a shaded band,
  and a wide gap ends each work, so its title and text read as belonging to the art above. Each list
  shows `pageSize` works a page, with newer and older links at the bottom; later pages are at
  `page/2/` and on, such as `/tags/abstract-series/page/2/`. A work's title links to its own page, except on that page.
- **On a list page each work's controls are its own.** Tab and toggle addresses carry the work's
  slug, such as `#moon-gate-source` and `?moon-gate=underdrawing`.
- **Every page ends** with the site's own block, on a slightly darker shade: the site title and
  subtitle, "browse by tag", "browse by year", and the copyright line with a link to the source.

## A work

```
src/works/2026/moon-gate/
  index.md          # metadata, and the text shown below the piece
  moon-gate.svg     # the work
  moon-gate.png     # generated, and committed
  alts/             # alternates, managed by sage: <name>.svg, <name>.md, <name>.png
  assets/           # anything else index.md refers to; sage ignores it
```

The year in the path is the creation year, and it is recorded nowhere else.

### Front matter

```yaml
---
title: "Moon Gate"
published: 2026-11-05
background-color: "#333"
art-width: 80%
tags:
  - sculpture
  - abstract-series
---
```

- `title` is shown under the piece and in the browser tab.
- `published` makes the work public and sets its order on the site, newest first. Leave it out and
  the work is a draft: it has no page and appears in no list. While `sage` is running, the local
  server lists every draft at `/drafts/`, the most recently changed `.svg` first, linked from a
  "browse drafts, local only" line in the footer; the published site has neither. Use a past date for older work, so a
  bulk import doesn't fill the home page. Drafts are unlisted, not private, by design: the
  repository is public and a draft's files are copied to the site.
- `pinned: true` is optional. It keeps the work at the top of the home page, whatever its date, in
  its usual full display. The tag and year pages stay in date order. A pinned work counts as one of
  the `pageSize` works on the first page, and if several are pinned, the newest comes first.
  `sage check` reports any value but `true` or `false`, and `pinned` on an alternate.
- `background-color` is any CSS color, painted behind the piece on the gallery pages. It changes
  neither the `.svg` nor the PNG, so it needs no regeneration. The default is white. **Quote hex
  colors**: unquoted, YAML reads `#333` as a comment and leaves the value empty. `sage check`
  reports this.
- `tags` are lowercase and dash-separated. `abstract-series` displays as "Abstract Series". A series
  is just a tag. They appear after the work's text, and each links to its tag page.
- `art-width` is the share of the display area the art may use, such as `art-width: 80%`. The rest
  is the work's background, around the piece. It applies to height as well as width, so a tall
  piece gets the same breathing room, and the art keeps its proportions. The default is `artWidth`
  in `site.json`, 90%. Use `100%` for no margin. `sage check` reports anything but a percentage
  above 0% and up to 100%.
- `defaultTab` is optional: `rendered`, `source` or `png`. It overrides `defaultTab` in `site.json`.
  `sage check` reports any other value, which the page would otherwise ignore, opening on Rendered.
- `toggles` is optional: a list of class names in the piece, such as `[gold-leaf, night-sky]`,
  that visitors can switch on and off. See *Toggles*.

Text below the front matter is shown under the piece, between the year and the tags. It can use
Markdown. With no text, the tags follow the year directly.

Relative links and images in the text start from the folder of the `.md` file you write them in:
`assets/detail.png` in `index.md`, or `../assets/detail.png` in an alternate's `alts/<name>.md`.
They work wherever the text appears, on the work's own page and on the home, tag and year pages.

### Columns

Set images or other blocks side by side by wrapping them in a `<figure>` or a `<div>`. Leave a
blank line after the opening tag, so the Markdown inside is still read as Markdown. Columns wrap
as the text narrows, down to one column on a phone, and images fill their column.

**A `<figure>` gives equal columns**, for a set to compare. Every image is the same width, a short
last row keeps that width, and a `<figcaption>` spans the full width beneath:

```markdown
<figure>

![First study](assets/study-1.png)
![Second study](assets/study-2.png)
![Third study](assets/study-3.png)

<figcaption>Three early studies</figcaption>
</figure>
```

Three images go three across, then two and one on narrower screens, then one per row. The images
can sit on adjacent lines or be separated by blank lines.

**A `<div>` gives filling columns**, for mixed blocks such as an image beside a paragraph. Blocks
grow to share each row, so a short last row stretches to the full width. Separate the blocks with
blank lines, so each is its own column:

```markdown
<div>

![Detail of the grid](assets/detail.png)

The arcs are laid out on a grid, then trimmed by hand.

</div>
```

`--column` at the top of `src/css/site.css`, 12rem, is the narrowest a column may get, and so
where columns wrap.

## Toggles

A toggle switches one thing in a piece on and off, at the right end of the tab line on the Rendered
tab. Its label is in bold while it is on. Toggles need JavaScript; without it, they don't appear.

There are two kinds, and where you use the class decides which:

| Kind | Where the class is | What the toggle does | Use it for |
|---|---|---|---|
| **Layer** | on elements inside the piece | shows and hides those elements | the underdrawing, a night sky |
| **Style** | only in the CSS, or on the root `<svg>` | adds the class to the root `<svg>`, or removes it | a second palette, optical corrections |

### Layers

**The underdrawing** is a piece's construction layer: grids, armatures, guides. Put
`class="underdrawing"` on anything you like, and hide it in the piece's style, as
`templates/work.svg` does:

```xml
<style>
.underdrawing { display: none; }
</style>
```

Its toggle appears whenever the piece uses the class, with no front matter.

**Other layers** are for minor variations of a piece: a layer of gold leaf, a night sky. Mark the
elements with a class, and list it in front matter:

```yaml
toggles: [gold-leaf, night-sky]
```

A layer starts on, unless the piece's CSS hides it, as with `.night-sky { display: none; }`.

### Styles

A style toggle changes how the piece is drawn instead of hiding part of it. The page does only one
thing: it adds a class to the root `<svg>`, or removes it. **What that changes is up to the piece's
own CSS.** The simplest way is to have the class change variables that the drawing already uses.

**A second palette.** List the name, `toggles: [warm-palette]`, and give the variables new values
under that class:

```xml
<style>
svg              { --sky: steelblue; --hill: darkgreen; }
svg.warm-palette { --sky: peachpuff; --hill: sienna; }
</style>

<rect width="96" height="60" fill="var(--sky)"/>
```

`svg.warm-palette` means "the `<svg>`, when it has the class `warm-palette`". Clicking the toggle
makes the root `<svg class="warm-palette">`. The second rule now matches and wins, `--sky` becomes
`peachpuff`, and everything that uses `--sky` is repainted. Clicking again removes the class, and
the first rule is all that is left.

**Optical corrections.** Here the variable is a switch, 1 for on and 0 for off, and each correction
is multiplied by it. List `toggles: [nudge]`, then:

```xml
<svg class="nudge" viewBox="0 0 96 96" xmlns="http://www.w3.org/2000/svg">
<style>
@import url("/lib/transforms.css");
svg       { --nudge: 0; }
svg.nudge { --nudge: 1; }
</style>

<use href="#o" style="--x: calc(14 - .1 * var(--nudge))"/>
```

With the toggle on, `--x` is 14 − .1 × 1 = 13.9. With it off, 14 − .1 × 0 = 14. The line shows both
numbers: 14 is the position by design, and −.1 is what your eye added. One toggle controls every
correction that uses `--nudge`. The name `nudge` isn't special; any class and variable work.

- **A style starts off**, unless you write its class on the root, as `<svg class="nudge">` does
  above. Do that for corrections, so the PNG has them.
- **Keep a style's class off the elements inside.** With `class="nudge"` on a `<g>`, the name is a
  layer, and the toggle hides that `<g>`.
- **If the variables are set under an id, include it:** `#hb-logo.warm-palette`. An id outranks a
  class, so a plain `.warm-palette` rule would lose to `#hb-logo`, and the toggle would do nothing.
- **Only what uses the variables changes.** A color typed directly on a shape stays as it is.
  Variables do reach inside `<use>`, so shapes in `<defs>` change too.
- **Each toggle is independent.** Two palettes can be on at once, and where they set the same
  variable, the later rule wins.

### Both kinds

- The label comes from the class name: `night-sky`, `night_sky` and `nightSky` all read
  "night sky". They appear after the underdrawing, in the list's order.
- **The piece itself sets where each starts.** The PNG, and the `.svg` opened on its own, show this
  starting state.
- The page address names what is on in each work, such as `?moon-gate=underdrawing,night-sky`,
  and keeps it through tab clicks and reloads.
- An alternate uses its work's list unless it sets its own; a class its piece doesn't use is left
  out of its tab line.
- `sage check` reports a listed class found neither in the markup nor in the CSS of the work's own
  `.svg`, a list entry that isn't a class name, and `underdrawing` in the list, which needs no entry.

**Which kind of variation?** A toggle is for a variation small enough to be a state of the same
piece. A reworking that deserves its own PNG, page or history is an alternate (see *Alternates*).
A different concept for the same job, such as a second logo for one client, is a separate work;
give the related works a shared tag, and use their text to explain the relation.

## The starting colors

A new piece draws in one ink, black, on the page's white:

- **Outlined:** lines, arcs, paths and shapes such as `<rect>` and `<circle>`.
- **Filled:** text, swells and tapers.
- **Muted blue:** the grid, so it stands apart from the drawing.

The ink is CSS's `color`, set once on the `svg` rule in the piece's `<style>`. Change it there to
recolor the whole piece, or set it on one element, a group or a `<use>` to recolor that part, both
its lines and its fills:

```xml
<use href="#leaf" style="color: green"/>
```

To fill a shape instead of outlining it, write `<circle fill="currentColor" stroke="none" …/>`;
`currentColor` means the ink. `class="focus"` turns a part red while you work on it.

Lines are 1 unit thick. If you change the `viewBox`, change `stroke-width` in the same rule to suit,
and the grid's own line widths and text size below it.

## The shared library

`src/lib/` holds code that isn't unique to any work: drawing helpers in `draw.js`, and transforms
in `transforms.css` (see *Transforms* below). `draw.js` has `draw.grid`, `draw.arc`,
`draw.quarter`, `draw.swell` and `draw.taper`. A piece loads it once at the top, then calls it from
a script inside the group to draw into:

```xml
<script href="/lib/draw.js"></script>
<g class="underdrawing grid grid-major">
  <script><![CDATA[ draw.grid(4, true); ]]></script>
</g>
```

The grid counts from 0,0. To count from another point, such as a line of text's baseline or the
shape you are drawing, pass it as the origin: `draw.grid(4, true, [0, 48])`. A line passes through
that point in each direction, and its labels read 0. Only the grid changes, never the drawing.

`draw.arc([0,0], [1,-.5], [2,0])` draws a curved line from the first point to the last, through the
middle one.

The middle point can be a **bend** instead, a number that says how curved the line is, so you don't
have to work out a point: `draw.arc([0,0], .1, [3,1])`. It is how far the curve bows from the
straight line, as a fraction of the distance between the ends, so the same number gives the same
curve at any size or angle:

- `0` is straight, `.1` a gentle curve, `.2` about a quarter circle and `.5` a half circle.
- It bows up when drawn left to right. A negative bend, `-.1`, bows the other way.

`draw.taper`, below, takes a bend too.

`draw.swell` draws a thick-and-thin stroke, which has two edges and so one more point:

```xml
<g fill="black" stroke="none">
  <!--                   start   outer   inner    end   -->
  <script><![CDATA[ draw.swell([0,-2], [1,-1], [.5,-1], [0,0]); ]]></script>
</g>
```

Both edges run from start to end, one through `outer` and one through `inner`, and they meet in a
point at each end. The gap between the two middle points is the thickness there: here 1 − .5 = .5.
Put `inner` on the straight line between the ends for a flat edge, like a D. A swell is a filled
shape, not a line, so color it with `fill`; a `stroke` would thicken it and blunt its points. The template's
style does this for swells and tapers, by the class `draw.js` gives each, `swell` or `taper`.

`draw.taper` draws a stroke that is thick at one end and narrows evenly to the other. It takes the
same three points as `draw.arc`, which are the middle of the stroke, then its two thicknesses:

```xml
<g fill="black" stroke="none">
  <!--                   start   peak    end   width tip -->
  <script><![CDATA[ draw.taper([0,0], [2,-1], [4,0], .5, .1); ]]></script>
</g>
```

- `width` is the thickness at `start`. Without it, it is a tenth of the distance between the ends.
- `tip` is the thickness at `end`. Without it, it is 0, a point.
- To put the wide end at the other side, swap `start` and `end`.
- `peak` can be a bend: `draw.taper([0,0], .1, [3,1], .25)`. For a straight taper, use `0`.

A taper is a filled shape too. Give it its real coordinates rather than stretching it with
`--stretch-x` or `--stretch-y`, which would distort its thickness.

Published pieces depend on this code. To change it safely:

1. Add code only if it is genuinely not unique to a work.
2. Keep existing functions and names behaving as they do. For different behavior, add a new one.
3. Run `sage png --all --force` and review the result in `git diff`. The committed PNGs show
   whether any published piece changed.

A `.svg` that uses the library doesn't work alone outside the site. `sage export` makes a copy that
does (see *Exporting*), and the PNG is the picture of it.
The Source tab links each library file a piece loads, under its code.

### Transforms

`src/lib/transforms.css` places, scales, stretches, flips and spins any element, usually a
`<use>` or a `<g>`, with plain numbers that say what they do. Load it as the first rule of the piece's `<style>`, as
the template does:

```xml
<style>
@import url("/lib/transforms.css");
</style>

<use href="#arc" class="flip-x" style="--x: 3; --y: 2"/>
<use href="#arc" style="--x: 10; --y: 3; --spin: 90"/>
<use href="#arc" style="--x: 0; --y: 6; --scale: 1.5"/>
```

- `--x` and `--y` place it, in the piece's own units.
- `--scale` resizes it: `calc(1/2)` halves it, `2` doubles it.
- `--stretch-x` and `--stretch-y` resize it in one direction only: `--stretch-x: 3` makes it three
  times as wide. They multiply with `--scale`.
- `--spin` turns it clockwise, in degrees.
- `--turn` turns it clockwise too, in fractions of a whole turn: `calc(1/4)` is a quarter turn.
- `class="flip-x"` mirrors it left to right, and `class="flip-y"` top to bottom.

The order is fixed: scale, stretch and flip, then spin, then place. Each happens around the placement point,
the `--x, --y` you typed, so a shape on a grid point stays on it.

**Choosing the pivot.** The placement point is where the shape's own 0,0 lands, so draw each shape
with 0,0 at the point that should hold still when it turns, flips or resizes: the joint of a part,
the end of a line, or the middle of a whole letter. If a shape is easier to draw from another point,
wrap its contents in a group that moves the middle to 0,0. For a glyph that runs from -1 to 4 across
and -2 to 1 down, the middle is 1.5, -.5:

```xml
<g id="glyph">
  <g style="--x: -1.5; --y: .5">
    <!-- the drawing -->
  </g>
</g>

<use href="#glyph" class="flip-x" style="--x: 12"/>   <!-- mirrored in place, centered on 12 -->
```

A ratio goes in `calc()`, which keeps whole numbers and shows where a value comes from:
`--scale: calc(2/3)`, `--turn: calc(1/7)`, `--x: calc(10/3)`. A bare `2/3` isn't a number, so it
is ignored.

**Stretching** follows the shape's own x and y, before any spin, so a line stretched along x and
then spun is a longer line at an angle, not a skewed one. Strokes stretch too, so an arc's line
becomes uneven and round caps become ovals. A straight line along x or y, stretched along its
length, keeps its thickness, so a line's length can come from a variable:

```xml
<line x2="1" style="--stretch-x: var(--length)"/>
```

**`--spin` or `--turn`?** They are two ways to write one rotation. Pick whichever matches how you
thought of the angle:
- **`--spin`, in degrees,** for angles that are whole numbers: `90`, `60`, `45`, `30`, `15`.
- **`--turn`, in fractions of a turn,** for dividing a circle: a seventh is `calc(1/7)`, and the
  k-th of n petals is `calc(k/n)`. In degrees, a seventh would be `calc(360/7)`.

`--spin: 90` and `--turn: calc(1/4)` give the same result. Use one per element: if both are set,
they add, so `--spin: 45; --turn: calc(1/8)` turns 90°.

The variables apply to one element only, so a scaled group doesn't scale its children twice; a
child's `--x` is in its group's units, as with nested `transform` attributes. A value that isn't a
number is ignored, as if it weren't set, and the rest of the element's transforms still apply. A
misspelled name such as `--spinn` is ignored too.

Don't put a `transform` attribute on the same element: the attribute applies first, and the
variables after it, around another point. Place each element with one or the other. `sage check`
reports an element that has both, with its line number.

Don't set `translate`, `rotate`, `scale`, `transform`, `transform-origin` or `transform-box` in the
piece's own CSS either. One such rule, anywhere in the file, silently moves every element it
matches, however far it is from them. `sage check` reports each one, with its line number.

**Where it works:** in browsers, through the gallery or with the `.svg` opened directly. Shown as
an `<img>` on another page, a piece doesn't load `@import`ed files. Tools outside the browser,
such as Inkscape, rsvg and design apps, ignore these CSS properties. Either way, every placed
shape lands at 0, 0. To use a piece elsewhere, `sage export` copies the library into the file,
which works as an `<img>`; the PNG is the copy for everything else.

## Alternates

A **work** is a `.svg` and its front matter. A **main work** has its own folder, date and tags. An
**alternate** is another concept of the same piece, kept in its main work's `alts/`: a work too,
which takes its main work's year and date and has no tags of its own. `<slug>` names the main work,
and `<name>` describes the variation within it.

```sh
sage alt moon-gate warm-palette    # create it from the main piece, then edit it
sage edit moon-gate warm-palette   # reopen it
```

An alternate is shown like any work, with all three tabs:
- **On its work's page**, after the work's tags, every alternate follows in turn, with
  "Moon Gate · alternates" as the running head.
- **On its own page**, at `/works/2026/moon-gate/alts/warm-palette/`, with "Alternate of Moon Gate"
  under its year, linking to the work. Editing an alternate opens this page.
- **Never in the home, tag or year lists.**

`sage alt` writes `alts/warm-palette.md` beside the `.svg`, holding just a title made from the name.
You never have to touch it, but it can set:
- `title`, and text below the front matter, shown under the piece.
- `background-color`, `art-width`, `defaultTab` and `toggles`, as for a work. Otherwise an
  alternate takes its work's background, art width and toggles.
- `order`, a number. Alternates are listed by `order` where set, then by name.

An alternate takes its year and published date from its work, so it goes live with the work, and
it has no tags of its own. `sage check` reports `tags` or `published` in an alternate's `.md`, an
alternate named like its work (their addresses on the work page would collide), a missing `.md`,
and a `.md` with no `.svg`.

To mention an alternate in a work's text, link to its page: `[warm palette](alts/warm-palette/)`.
The link works on the list pages too, like any relative link in a work's text.
**Never use Markdown image syntax on a `.svg`**: scripts don't run in an `<img>`, so script-drawn
geometry disappears. `sage check` reports this. A `.png` is fine.

The file moves down into `alts/`, so adjust any relative paths it uses.

## Importing existing work

```sh
sage add ~/old/Chess_board_blank.svg --year 2019
```

This creates `src/works/2019/chess-board-blank/` as a draft and leaves the original untouched. Use
`--slug` to choose the name. `--year` is the creation year, and is required because file dates
aren't reliable evidence of it. If the file has no `viewBox`, one is added from its numeric `width`
and `height`. If those are missing too, nothing is created. `sage add` then checks the new work.

You can also copy files in by hand, as long as the work directory holds `<slug>.svg` and `index.md`.
Run `sage check` afterward, because a directory missing either is otherwise silently absent from
the site.

Either way:
- Don't bring existing PNGs: `sage png` regenerates them.
- Put alternate versions in `alts/`, and other supporting files in `assets/`.
- A dependency outside the work's directory, such as an `@import` at a root-relative path, is lost.
  Move that code into the piece or into `src/lib/`. `sage check` reports these paths.

## Rules for artwork

- **Seed all randomness.** An unseeded `Math.random()` draws a new picture on each view, which the
  PNG can't match. A piece that deliberately varies per view says so on its page.
- **Fonts are linked.** Put woff2 files in `src/fonts/` with their license file, and declare them
  in the piece with `@font-face { src: url("/fonts/…woff2"); font-display: block }`, plus a
  fallback stack. A script that measures text waits for `document.fonts.ready`. `sage export`
  copies each declared font into the export and names its license file there.
- **The Source tab publishes the whole file**, comments included, by design. Working notes and
  `TODO` lists in a `.svg` become public.

## Exporting

To use a piece on another site of yours, such as a logo, export it:

```sh
sage export hillbrow                 # writes export/hillbrow.svg
sage export moon-gate warm-palette   # an alternate: export/moon-gate-warm-palette.svg
```

The export is the piece with everything it loads copied into it: `/lib/` scripts and stylesheets,
fonts as `data:` URIs, and any image beside it. It still runs its scripts and draws itself, and it
loads no other file. A comment at its top gives the work's title, copyright and license, where its
source is, the commit it was made from, the license of each file copied in, and how to show it on a
page.

Show it with `<object>`, as the gallery does, so its CSS, IDs and scripts stay apart from the
page's:

```html
<object data="hillbrow.svg" type="image/svg+xml" style="width: 100%; aspect-ratio: 22 / 7"></object>
```

`<img>` runs no scripts, so it suits only a piece without them. Pasting the file into the page's
HTML runs its scripts too, but its CSS then applies to the whole page.

After writing the file, `sage export` renders the piece as the gallery shows it and the export
alone, from disk with no server, and says whether they match. If they differ, it saves both PNGs
beside the export and exits nonzero. It also warns about anything still loaded from elsewhere, and
about a font with no `@font-face` in the piece, which shows only where it is installed.

`export/` is gitignored: an export is a snapshot, made when you need one. The `.svg` in
`src/works/` stays the only source, so after changing a piece, export it again and copy the new
file over.

## Deploying

The site must be served at a domain's root, which the `/lib/` and `/fonts/` paths in the pieces
and the site's own links depend on. It won't work under a path such as `<account>.github.io/sage/`.
Either name the repository `<account>.github.io` (a user site), or give any repository a custom
domain, which GitHub serves at the root.

Once, to set it up:

1. Keep `repoUrl` in `src/_data/site.json` pointing at the repository.
2. In the repository's Settings > Pages, set the source to GitHub Actions.
3. For a custom domain, enter it in the same settings, and point the domain's DNS at GitHub Pages.

Then each push to `main` builds and deploys the site. Run `sage check` first. PNGs are committed, so
the build doesn't need Chrome. A published work or alternate with a missing `.svg`, `.png` or
`viewBox` fails the build, and the live site stays as it was.

### Repository size

Git keeps every committed version of a PNG, but the files are small: a thousand versions at 40 KB
each come to about 40 MB, and GitHub recommends staying under 1 GB. Only commits count, so however
often a PNG is regenerated, commit it when the piece reaches a state worth keeping. Large photos or
scans in a work's `assets/` matter more: resize them before their first commit. To see the
repository's size, run `git count-objects -vH`.

## Licenses

| Part | License | File |
|---|---|---|
| SAGE's code | MIT | `LICENSE` |
| The starting templates in `templates/` | CC0 1.0, public domain | `templates/LICENSE` |
| The works: everything under `src/works/` | CC BY-NC-SA 4.0 | `LICENSE-WORKS` |
| The fonts in `src/fonts/` | SIL Open Font License | `src/fonts/OFL.txt` |

`LICENSES/` holds unaltered copies of the Creative Commons legal code, so the terms stay with the
works even if a link stops working. The templates are public domain so that a work started from
them owes them nothing. Others may
share and adapt the works with credit, not commercially, and under the same license. As the
copyright holder, you can still license your own works on any terms, including commercially.

## Configuration

`src/_data/site.json`:

| Setting | Value | Meaning |
|---|---|---|
| `title` | `"SAGE"` | The site title, shown in lower case at the bottom of each page |
| `subtitle` | `"SVG Authoring and Gallery Environment"` | Shown under the title |
| `copyright` | `"Adam Smith"` | The copyright holder. The footer adds © and the years the published works were made, such as "© 2019–2026 Adam Smith" |
| `repoUrl` | the repository's URL | The "Source" link |
| `worksLicense` | CC BY-NC-SA 4.0 and its address | The works' license, named in the footer |
| `codeLicense` | MIT, in `LICENSE` | The code's license, named in the footer and linked in the repository |
| `pageSize` | `4` | How many works each page of the home, tag and year lists shows |
| `defaultBackground` | `"white"` | A work's background unless it sets `background-color` |
| `artWidth` | `"90%"` | A work's art width unless it sets `art-width` |
| `defaultTab` | `"rendered"` | The tab shown first, unless a work sets `defaultTab` |
| `pngLongEdge` | `1600` | The pixel length of a PNG's longer side |
| `port` | `8080` | The port for editing sessions and `sage png` |

`sage check` reports an `artWidth` that isn't a percentage.

### The site's look

All of the site's styling is in `src/css/site.css`. The colors, margins and main text size are
variables at the top:

- `--page`, `--shade`, `--ink`, `--quiet` and `--accent` are the page, the footer block, the text,
  the gray secondary text and the orange of links. Never add `color-scheme: dark`: it makes
  transparent pieces show white instead of their background.
- `--text` sets the size of the year, tags, paging line and footer links together. The work
  title, the site title and the `index.md` text have their own sizes, in the rules for `h1`,
  `footer > header` and `article > div`.
- `--gutter` is the margin at the sides of the text, lists and footer.
- `--chrome` is the height of the tab line. The art fits the rest of the window, so change it only
  together with the tab line's own height.

Judge sizes on the external monitor. The laptop's screen is dense, so everything looks smaller
there than most visitors will see it.

Headings use Jost, self-hosted in `src/fonts/` with its license, `OFL.txt`. To change the font, put
the new woff2 file and its license there, then update the `@font-face` rule and the `h1, h2,
footer > header` rule at the top of `site.css`.
