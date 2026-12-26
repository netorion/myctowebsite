# Seven Diskettes

Private, local portfolio for Victor Sylva. Vite, TypeScript, Three.js and GSAP ScrollTrigger. No remote fonts, analytics, backend or API keys.

## Run

Use Node 24 and npm. Run `npm ci`, then `npm run dev` and open the loopback URL printed by Vite. The review scripts use Chrome on port 5174, so use `npm run dev -- --port 5174` to repeat them.

## Edit

- `src/content.json` contains Victor’s copy, links, story order and URL slugs. A paragraph starting with "# " is a heading. Keep paragraph order when editing in place. If adding sections, update the leadership chapter and 90-day navigation targets in `src/page.ts` and `src/main.ts`.
- Set `cvUrl` to a public PDF path such as `/executive.pdf` and place that PDF in `public/` only when it is approved for public distribution. An empty string hides the link.
- The site uses the included WebP assets. To regenerate them, place the private originals in `../photos/` beside the repository and run `npm run photos`. The hero matte follows the supplied studio crop.
- `src/model.ts`, `src/stage.ts` and `src/worlds.ts` control the disk, camera and project miniatures. Run `node scripts/still.mjs` with the dev server active to refresh the static disk stills.
- The Index, archive and next-story links use hashes, for example `/#ngx` and `/#90-days`. The browser stores the edition and intro preference locally. Sound starts off on every load.

## Build and review

`npm run build` type checks and writes the static production site to `dist/`. Test it with `npm run preview`. Only the contents of `dist/` belong on a static host at its root. Keep the project directory, brief, original photos, and review files private. No deployment is configured.

With a local Chrome installation and the dev server on 5174, use `node scripts/look.mjs desktop tablet phone`, `node scripts/review.mjs`, `node scripts/review.mjs phone` and `node scripts/access.mjs`. Review images are written to `review/`. On Windows x64, `node scripts/film.mjs` captures the scroll transition in Chrome at stepped scroll positions and encodes the frames with FFmpeg. The clip illustrates the choreography and is not a performance benchmark.
