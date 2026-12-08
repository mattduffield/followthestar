# Follow the Star

Website for [Follow the Star](https://followthestar.church), a live walkthrough nativity in Gladstone, Oregon.

It's a plain static site: HTML, CSS and a little JavaScript. There is no server code, build step or package manager.

## Project layout

```
src/                    ← the website (deploy this folder)
├── index.html          home page
├── faq/index.html      FAQ page (served at /faq/)
├── 404.html            "page not found" page
├── assets/
│   ├── css/base.css    reset and utility styles
│   ├── css/site.css    shared header, footer and layout styles
│   ├── js/site.js      scroll effects, photo flip cards, footer year
│   └── images/         global/, home/, faq/
├── favicon.ico
├── manifest.json
├── browserconfig.xml
├── robots.txt
└── sitemap.xml
tools/                  ← helper scripts run on your computer (not part of the website)
└── script-scenes.py    makes the volunteers page's script PDFs, one per scene, and the script online (find your part)
```

Styles used by only one page are kept in a `<style>` block inside that page. The header and footer are repeated in each HTML file, so if you change them, update every page.

## Previewing locally

Serve the `src` folder with any static web server, for example:

```sh
cd src
python3 -m http.server 8022
```

Then open http://localhost:8000.

Opening the files directly (`file://`) won't work properly, because the pages use root-relative paths like `/assets/...`.

## Common updates

Each year:

- **Dates and times:** in `src/index.html`, update the "Performances start…" and "Tickets go on sale…" text and the rows in the performance schedule (`<div class="schedule">`).
- **Year count:** in `src/faq/index.html`, update the "this will be our Nth year" answer.

## The script by scene (volunteers page)

The volunteers page (`src/volunteers/index.html`, under **Script**) has a Download button for each scene: the Assistant Guide's introduction and Scenes 1 to 8, in `src/volunteers/script/` (`introduction.pdf`, `scene-1.pdf` … `scene-8.pdf`). The "Open the full script" button goes to the Google Doc itself.

It also has the script online, at `/volunteers/script/` ("Show me my lines", and a Read button for each scene): a volunteer picks their part (Wiseman 2, Shepherd 1, Mary…) and sees their lines highlighted, in the whole script or one scene, on a phone or printed. A part can be linked straight to: `/volunteers/script/?part=wiseman-2&scene=3`. Every spoken line is in double quotes. Buttons at the bottom jump to the part's next or previous spoken line (to the name that starts the turn); stage directions are marked only for the parts with no lines (Mary, Joseph, the Angel, the Angel Choir), and for those the buttons go through them; with a scene picked, the parts list shows only the parts in that scene (with their lines in it); Start over keeps the part and scene and goes back to the first line, ready for the next group.

The PDFs and the online script are copies, made from the Google Doc: **after the script is edited in Google Docs, make them again**, then commit and push:

```sh
python3 tools/script-scenes.py
git add src/volunteers/script
git commit -m 'Volunteers: the scene scripts updated from the Google Doc'
git push
```

It needs only Python 3 and Google Chrome (which turns each scene into a PDF), and reads the Doc through its public link, so the Doc must stay shared as "Anyone with the link: Viewer". The file names never change, so the page's links don't need touching.

How it splits the script:

- Everything before the **SCENE 1** heading is the introduction.
- Each scene runs from its **SCENE n** heading (a paragraph starting with "SCENE" and the number) to the next one, so the guide's lines walking to the next scene stay with the scene they end. The line after the heading (or after a line break in the same paragraph) is the scene's title.
- Each PDF keeps the Doc's own formatting and has a small line at the top: the scene and the date it was made.

How the online script knows whose line is whose (`src/volunteers/script/index.html`, made from `tools/script-page.html`, which holds its look and workings):

- A centred line in capitals is who speaks (MOM, WISEMAN 2). Shared lines count for each person: WISEMAN 1 & 2, WISEMEN & GUIDE, ANNA & SIMEON.
- Text in italics is a stage direction. A direction counts for the parts it names in capitals, and the groups mean their members (WISEMEN, SHEPHERDS, PRIESTS, TEACHERS, ALL ACTORS); a short one with no names, right after a line, is what the speaker does ("Pointing"). One starting "To …" (To WISEMEN) is who the speaker turns to, so it counts for the speaker.
- Parts without lines, named only in the directions, are listed in `SILENT` in `tools/script-scenes.py` (Mary, Joseph, the Angel Choir, the Angel). Add a new one there; a new speaking part appears by itself.
- So keep the Doc's habits: speakers' names centred and in capitals, directions in italics.

If a SCENE heading is renamed or removed, it stops with an error ("expected the introduction and scenes 1 to 8") instead of making wrong PDFs. If scenes are added or removed for good, update the check in `tools/script-scenes.py` (`range(9)`: the introduction plus 8 scenes) and the list on the volunteers page, then add the new wording to `src/lang/es/volunteers.json`, `src/lang/ru/volunteers.json` and `src/lang/uk/volunteers.json` and run `python3 docs/site-lang.py build` so the Spanish, Russian and Ukrainian pages match.

## Adding a page

1. Create `src/<name>/index.html` by copying an existing page, so it keeps the header, footer and `<head>` tags.
2. Update the `<title>`, the description and `og:` meta tags, and the `application/ld+json` block.
3. Link to it as `/<name>/`.
4. Add it to `src/sitemap.xml`.

## External services

| Service | Used for |
|---|---|
| [TicketLeap](https://ftsgladstone.ticketleap.com/) | Ticket sales ("Buy Tickets" button) |
| [Church Center](https://oregonadventist.churchcenter.com/people/forms/579221) | Volunteer form (opens in a modal via `js.churchcenter.com`) |
| PayPal | Donate button on the home page |
| Google Tag Manager (`GTM-KBN7NC3`) | Analytics |
| Google Fonts | Inter and Merienda fonts |
| Google Maps | Embedded map on the home page |

## Deployment

The site is hosted on Cloudflare Workers as static assets, connected to this GitHub repository. Every push to `main` deploys automatically.

`wrangler.jsonc` tells Cloudflare to publish the `src` folder and to use `src/404.html` for missing pages. The Worker project name in Cloudflare must match `name` in that file (`followthestar`).

To deploy manually, run `npx wrangler deploy`. To check the config without deploying, run `npx wrangler deploy --dry-run`.

The domain is set up in the Cloudflare dashboard:

- `followthestar.church` and `www.followthestar.church` are added under the Worker's Settings → Domains & Routes
- a Redirect Rule sends `www.followthestar.church` to `followthestar.church`
- SSL/TLS → Edge Certificates → Always Use HTTPS is turned on

To send extra response headers (such as `Strict-Transport-Security` or `X-Content-Type-Options: nosniff`), add a `src/_headers` file. Cloudflare applies it and doesn't publish it as a page.

## Stack the Stable (the game, `/play/`)

A small game for kids waiting after the walk: drop the pieces of the Christmas story (hay, a lamb, gifts, a manger…) and stack them up to the star. Held upright on a phone, one hand. Not linked from the site yet and `noindex`; share the address (or a QR code for it).

- `src/play/index.html` (the page and its look), `src/play/stack.js` (the game), `src/play/matter.min.js` (the physics, Matter.js 0.20.0, MIT: `matter-LICENSE.txt`). After changing `stack.js`, change its `?v=` stamp in `index.html` so phones load the new file.
- Everything is in `stack.js`: `TYPES` (the pieces and their verses, King James), `STARS` (the 8 heights to reach and the verse each unlocks, one for each scene), the feel (`engine.gravity.y`, the dropper's `speed`, the floor's width in `newEngine`, 3 lives).
- What a phone remembers (best height, stars found) is in its own `localStorage` (`fts-stack`); nothing is sent anywhere.
- To try it with the test hooks: `/play/?test` (adds `window.__stack`).

### Stack the Stable, Phaser version (`/play2/`, in progress)

The rebuild on Phaser 3.80.1 (from the CDN, like the Code Academy games) with real artwork. The first version in `src/play/` stays until the new one replaces it.

- `src/play2/src/`: `data.js` (pieces, verses, stars, save), `scenes/` Boot, Menu, Game; physics is Phaser's built-in Matter (`?debug` draws the outlines, `?test` adds `window.__stack2`).
- Words and Bible questions (English, Spanish, Russian, Ukrainian): everything a player reads is in `tools/game-text/lang/{en,es,ru,uk}.json` (interface text, piece and star names, level names, 48 questions: 16 Shepherd, 16 Priest, 16 Wise Man "finish the verse"). `tools/game-text/fetch-verses.py` gets the verses (KJV and the Synodal and Ohienko texts from getbible.net, RVR1960 from BibleGateway, as in The Journey) into `verses.json`; `tools/game-text/build-content.py` checks every question against the verse text (a "finish the verse" answer must really be in that language's verse) and writes `src/play2/src/questions.js` and `src/play2/src/lang/xx.js` (never edit those by hand). After changing a JSON file, run the build, then change the `?v=` stamps in `src/play2/index.html`. The game picks the language from `?lang=es` (use it for QR codes), then the player's saved choice, then the browser's language; the menu has the four language names to tap. A right answer slows the next 3 swings, 3 right in a row adds a try (up to 5) and offers the next level; a wrong answer shows the verse. The level, the language and the questions already asked are remembered on the phone (`fts-level`, `fts-lang`, `fts-seen-N`).
- Games and levels: the first screen (`HubScene`) offers three games: Stack the Stable, Picture Puzzle (`PuzzleScene`, drag the pieces of one of the 8 verse pictures; 4, 9, 16 or 25 pieces) and Memory Match (`MemoryScene`; 6, 12, 16 or 20 cards). The four levels are shared: Little Lamb (pictures and a voice, no reading; unlimited tries), Shepherd, Priest, Wise Man (Stack: drag the piece and let go; Wise Man swings it instead). The voice is the phone's own speech (`FTS.speak` in `i18n.js`; on by default only for Little Lamb; a button on the first screen and a Listen button on the cards). Little Lamb questions have pictures for answers (`QPIC` in `tools/game-text/build-content.py`). `tools/game-art/cut-cards.py` also makes the larger puzzle pictures (`pz1-8.webp`, loaded only when the puzzle opens).
- Art: `src/play2/assets/pieces.png` + `pieces.json` (the atlas) + `shapes.json` (physics outline for each piece). Built by `python3 tools/game-art/build-atlas.py pack SRC_DIR`, where SRC_DIR holds one trimmed PNG per frame (`hay_1.png`, `lamb_2.png` ...). `placeholder SRC_DIR` draws stand-in pieces. `tools/game-art/cut-sheets.py` cuts the Firefly sheets (in `~/Documents/followthestar-art/firefly`) into those PNGs: it needs a venv with numpy, scipy and pillow (`python3 -m venv ~/.fts-art-venv && ~/.fts-art-venv/bin/pip install numpy scipy pillow`), then `~/.fts-art-venv/bin/python tools/game-art/cut-sheets.py`, `tools/game-art/cut-pip.py` does the same for Pip (writes `assets/pip.png`, 6 frames of 256 x 256), `tools/game-art/cut-sky.py` makes `sky1-4.jpg` and `stars1-2.jpg` (the game cross-fades the four skies as the tower climbs; the star fields are added over them), `tools/game-art/cut-scenery.py` makes the transparent WebP ground pictures (`hills-far`, `hills-near`, `stable`, `platform`), `tools/game-art/cut-extras.py` (clouds, star) and `tools/game-art/cut-ui.py` (parchment verse card, plaque button), `tools/game-art/cut-cards.py` (the eight verse pictures, `card1-8.webp`), then `build-atlas.py pack /tmp/fts-cut`. Sizes are in the script and match the Firefly prompt sheet (canvas 1080 x 1920, 1 art pixel = 1 game pixel).

