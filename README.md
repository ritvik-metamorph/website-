# Metamorph Capital: the website, for review

A working draft of the Metamorph Capital website, shared for your review. It is a static site: it
runs entirely in the browser, with nothing to install. Nothing here is final, and some of the
content is placeholder (listed below).

## How to look at it

- Start on a laptop, in an up-to-date Chrome, Safari or Edge, then look again on a phone. The heroes
  are drawn live in 3D, so a laptop shows them best.
- The home page goes by device: a phone gets the simple home with the film, a laptop or desktop the home with the
  orbits. To see the other one, add `?ink` to `ink.html` on a laptop, or `?light` to `index.html` on a phone.
- On a laptop the site opens with "the way in": a silver cocoon that opens into a butterfly, and a choice of two
  versions, **Ink**, the simple version, and **Light**, the creative version. The choice now decides only the investor
  corner, the one page still in two versions.
- About, the team, Services and Sectors are one version for everyone. On either home page, scroll on from the hero into
  About (who we are, what we do, the deal, the practice, our values, the founders), then the team on their coins. The
  butterfly from the way in follows you down, settling on each part's heading.
- Menu, at the top, opens every page of the site.
- The way in shows once per visit. To see it again, add `?intro` to the end of the address.

## The pages

| Page | File | What is on it |
|---|---|---|
| Home | `index.html` | The way in, the hero options, then About and the team on coins |
| Services | `services.html` | Your four services from the Notion, each a chapter that comes up over the last: the deal's three hands, the eight services, the family's wealth as rings, the founder's journey (change the working style), the statement and the practice's stamp; the butterfly settles on each service's heading |
| Sectors | `ink-sectors.html` | The founder's grid of 27 disciplines and 48 sectors drawn, then every sector as an index you can search; each opens its own page (`sectors.html#` and the sector) |
| Creative corner | `creative.html` | A walk into a museum at the blue hour for the art of the day, the week and the month, then the gallery five ways, one under the other (floating, the globe, the world in dots, the city in districts, set as pages); one page for both versions |
| Investor corner | `investors.html` | Where money becomes wealth: the four rings of Earn, Spend, Invest and Save; things worth spending on; saving and investing on a line of risk, where to keep savings and a strategy finder; then the Family Wealth Picture, answered by a home that grows with the family's money, in a picture and a sentence, no figures |
| Home, simple | `ink.html` | The film hero, then the same About and team as the creative home |
| Investor corner, simple | `ink-investors.html` | The same page on paper |

Every page ends with a suggestion of where to go next (the next part of the site you have not seen yet: from the home Services, then Sectors, the investor corner, and the creative corner last; Talk to us once you have seen everything), then the same foot: an index of the whole site, then the Metamorph wordmark, where the butterfly from the way in comes back to settle.

## Two versions of the site

- Only the home page's hero and the investor corner come in two versions now. About, the team, Services and Sectors are
  one version for everyone: your words, on paper with the site's own gradients (the night, the blue before dawn, first
  light) running through it rather than plain white.
- The brand's colours: the night, the deep blue, the blue hour, first light and the paper, made as the orbits blurred
  into light. They show wherever the night gives way to paper, in the Talk to us button, at the end of the menu's tab and
  under the foot. Add `?brand=off` to any address to see the site without them.
- **Ink, the simple version** (`ink.html`, `ink-investors.html`): for a quick read and a decision, light to load. The
  hero will be a film of the evolution of people; until then a reel of the silver cocoon becoming a butterfly stands in.
- **Light, the creative version** (`index.html`, `investors.html`): for the whole vision.
- The home pages have Talk to us at the bottom left, as every other page; the investor corner follows the version chosen
  on the way in. The creative corner (`creative.html`), Services and Sectors are one page for both.

## Choices we would like from you

1. **The hero.** Four options run one after another on the home page, each named at the top right:
   Hero 9, the ascent in grain (the camera rises round the outside of the seven orbits, stopping at each one with its
   name, then over the circle of sectors, settling into the flat orbits; point at a discipline or a sector to see what it
   moves); Hero 10, the ascent inside the orbits (the same, with the camera inside the column looking up, each orbit
   ringing the screen in turn); Hero 7, the ascent (a journey up through the seven
   orbits); Hero 8, the orbits, in grain (drag to turn them, hold to open them). To see one alone, as it would be once chosen, add
   `?hero=` and its number to the address (for example `index.html?hero=8`).
2. **The creative corner's opening: the walk.** A first-person walk into a museum at the blue hour, with your own hands in
   view (scroll to walk, drag to look round). The hall's lamps come on one after another as you arrive; the art of the day,
   the week and the month hang on its walls, each lit by a framing light cut to its edges, a soft warm pool round it on a
   night-blue wall, the art reflected in a black polished floor; the sky through the butterfly in the ceiling goes from
   night to the blue before dawn as you walk. Point at a piece and your hand points; under each, a thumbs up (your hand
   gives one), Hire and See in detail. The art of the month is a film (a placeholder): it lights the room in its own
   colours, plays silent, and has a Sound button under it. At the door your hand pushes it and the room goes to black,
   into the gallery; "Enter the gallery" at the bottom right goes straight there. To see the hands in white cotton gloves
   instead, add `?hands=gloves` to the address.
3. **The gallery, three versions, one under the other** (each tagged at its top right; once one is chosen, the others go).
   Gallery 1, **floating**: every piece at once on one even field that floats on the night, the order changing each
   day, the field going on past every edge. Drag to look round (it leans a little as it moves); pinch (or the + and − at
   the foot) to come closer, down to one piece filling the screen. Choose a domain at the foot: its work rises towards you
   and the rest sinks back and dims, every piece staying where it is; All lays them level again.
   Gallery 2, **the world, a globe** (alone: `creative.html?corner=globe`). The Earth engraved, each region's land
   hatched in fine lines at its own angle, turning slowly; drag it to turn it. The nine domains are nine regions of it,
   each with a small tag; point at one to light it and see three of its pieces, click it to fly down into its own
   gallery, where the art floats over that region's own engraved land. (Which domain has which region is only a picture of
   the corner, not where its artists are.)
   Gallery 3, **the world, in dots** (alone: `creative.html?corner=dots`). The nine domains are nine lands printed in a
   dot screen, each artist a white dot; point at one and its dots light, with three of its pieces; click it to fly down
   into its own floating gallery, "The world" to fly back. "Every piece" shows the whole gallery at once.
   Gallery 4, **the city, in districts** (alone: `creative.html?corner=districts`). One land, divided into nine
   districts by their borders alone, black with silver lines, the edges of the screen fading out; it works as the dots do.
   Gallery 5, **set as pages** (alone: `creative.html?corner=editorial`): no dragging; the pieces are set down the page in
   spreads that each change, as a magazine's do: the month's film large at 16:9 with pieces beside it, a big banner of
   one wide piece, a tall piece on the other side with rows beside it, plain rows, and so on.
   Open any piece: it stands alone on black, with a white card beside it (below it on a phone) that has its maker,
   the ways to hire or enquire, more of the maker's work and more like it.

## What is placeholder

- **The logo.** "Metamorph" in the nav is set in type until we have the logo file.
- **The team.** The names, roles, answers and joining years on the coins are invented; the
  portraits are drawn stand-ins until we have photographs.
- **The creative corner.** The artists, titles, prices and availability are invented. The artwork
  shown is our studio's own design work, standing in until the real submissions arrive. The art of
  the day, week and month are yours to choose; for now they rotate by date.
- **Sector pages.** Each sector's own write-up, numbers and the companies Metamorph has worked with
  are still to come.
- **The simple version's pictures.** Drawn by us from the site's own scenes (the cocoon and the
  butterfly, the banknote, the founders' coins), standing in for photographs. The film for the simple
  home page is still to be made.
- **The investor corner.** The calculator uses the assumptions stated in the calculator you shared
  (earnings, prices, savings and investment returns, and its steps for the home, vehicles and pets);
  the starting household is our example. Still to come from you: the pieces worth spending on (with
  photographs), the saving table's rows confirmed, the investing strategies and their earnings bands,
  and where "Have a word with us" goes. The painted picture of the home is being made; until then a
  3D home stands in.
- **The featured film** in the creative corner's second opening (the art of the month there) is a placeholder drawn in
  code: a real film (an MP4) can take its place.
- **The metrics panel** (from an orbit, a discipline or a sector in the hero) is a placeholder for
  the metrics page.
- **Links with nowhere to go yet** (Hire, Enquire, Contact and some others) show a "coming next"
  note. We need a destination for each: an inbox, a form or a booking link.
- **The copy** is a draft for you to correct.

## Sending feedback

Name the page and the section (the hero number where there is one), and the device or
screen you used. A screenshot helps.

## Running it on your own computer

Serve the folder with any static web server, then open the address it gives. For example, from
inside this folder:

```bash
python3 -m http.server 8000
```

then open http://localhost:8000. Opening `index.html` straight from the folder does not work,
because the scripts need to be served.

## On GitHub Pages

The folder is the whole site, ready to be a repository as it is: the pages at the top, `css/`, `js/` and `assets/`
beside them, `.nojekyll` so GitHub serves every file untouched. In the repository's Settings, under Pages, choose
Deploy from a branch, the main branch and its root (/). Every link is relative, so it works at the address GitHub
gives (`https://<name>.github.io/<repository>/`).

## Built with

GSAP (with ScrollTrigger and CustomEase), Lenis and three.js, kept in `assets/vendor/` with their
licences (`assets/vendor/LICENSES.txt`). Fonts: Open Sauce One (from Fontsource), and from Google Fonts
Cormorant, Fragment Mono, Ibarra Real Nova, Monsieur La Doulaise and Pinyon Script. The pages ask search
engines not to index this draft.
