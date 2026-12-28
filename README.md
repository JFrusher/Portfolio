# Portfolio

A blueprint that comes to life. Each project gets its own art style and a small game you can play. If you sign the drawing at the top, your signature becomes the line that runs through the page.

## Run it

Needs Node 22 or newer.

```
npm install
npm run dev
```

## Check it

```
npm run check   # types
npm test        # game rules
npm run build
npm run e2e     # the built site, on phone and desktop sizes
```

## Where things are

- `src/sections/<name>/`: one folder per section, with its words and layout (`Section.astro` or `Panel.astro`), its look (`style.css`), its drawing and controls (`game.ts`), and its rules with tests (`rules.ts`, `rules.test.ts`).
- `src/shared/`: the drawing loop, the signature and the line.
- `src/content/cv.ts`: the CV. `/cv` prints from this.
- `public/card.png`: the picture shown when someone shares the link.
