# GenGenAI · p5 generative art workspace

## Folder layout
- `index.html` — loads p5.js + p5.js-svg and your chosen experiment file.
- `code/<experiment-name>/<version>.js|ts` — the sketch itself.
- `exports/<experiment-name>/<version>/` — drop your saved PNG/SVG files here for organization.

An example experiment is provided at `code/wave-lines/v1.js`.

## Running locally
1. From the repo root, start a simple server (prevents CORS issues):
   ```bash
   python -m http.server 8000
   ```
2. Open `http://localhost:8000` in the browser.
3. Pass query params to load a specific sketch: `?experiment=<name>&version=<version>` (defaults to `wave-lines`/`v1`).
4. Press **S** to export both PNG and SVG. Files download to your browser default download folder—move them into the matching `exports/<experiment>/<version>/` directory.

## Creating a new experiment
1. Copy `code/wave-lines/v1.js` to `code/<experiment>/<version>.js` (or `.ts` if you prefer TypeScript with your own tooling).
2. Edit the `sketchConfig` at the top of the file to set:
   - `width`/`height` (output dimensions)
   - `pixelDensity` (`1` for exact sizes, `2` for retina PNGs)
   - `seed`, palette, and any custom parameters
3. Point `index.html` to your new file by changing the script import near the bottom:
   ```html
   <script type="module" src="./code/<experiment>/<version>.js"></script>
   ```
4. Reload the page and press **S** to export both PNG and SVG.

The sketch structure renders once (`noLoop`) and uses the shared `drawArtwork` function for both the on-screen preview and exports, keeping PNG and SVG outputs consistent.

## Helper scripts
- Run an experiment headlessly (downloads PNG + SVG into `exports/<experiment>/<version>/` without opening a browser):
  ```bash
  npm run run:experiment -- --experiment wave-lines --version v1 --port 8000
  ```
  Add `--serve-only` to keep the server running for manual browsing instead.
- Create a new experiment scaffold (code + exports folder + docs file):
  ```bash
  npm run new:experiment -- --experiment my-study --version v2
  ```
  This writes `code/my-study/v2.js`, `code/my-study/README.md`, and `exports/my-study/v2/.gitkeep`.

## Automated export test
This test spins up a local static server, opens the page in headless Chromium (Playwright), presses **S**, and asserts that both PNG and SVG downloads occur.

1. Install dev dependencies (requires network access):
   ```bash
   npm install
   ```
2. Run the test:
   ```bash
   npm test
   ```
