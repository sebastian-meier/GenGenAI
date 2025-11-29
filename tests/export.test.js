/* eslint-disable no-console */
const assert = require("assert");
const fs = require("fs");
const http = require("http");
const path = require("path");
const { chromium } = require("playwright");

const PORT = 3000;
const ROOT = path.resolve(__dirname, "..");
const DOWNLOAD_DIR = path.join(ROOT, "tmp-downloads");

const CONTENT_TYPES = {
  ".html": "text/html",
  ".js": "application/javascript",
  ".css": "text/css",
  ".svg": "image/svg+xml",
  ".json": "application/json",
};

const startStaticServer = () =>
  new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      const safePath = req.url.split("?")[0];
      const target =
        safePath === "/" ? path.join(ROOT, "index.html") : path.join(ROOT, safePath);

      fs.stat(target, (err, stats) => {
        if (err || !stats.isFile()) {
          res.statusCode = 404;
          res.end("Not found");
          return;
        }

        const ext = path.extname(target);
        res.setHeader("Content-Type", CONTENT_TYPES[ext] || "application/octet-stream");
        fs.createReadStream(target).pipe(res);
      });
    });

    server.on("error", reject);
    server.listen(PORT, () => resolve(server));
  });

(async () => {
  const server = await startStaticServer();
  fs.mkdirSync(DOWNLOAD_DIR, { recursive: true });

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ acceptDownloads: true });
  const page = await context.newPage();

  try {
    await page.goto(`http://localhost:${PORT}/`, { waitUntil: "domcontentloaded" });
    await page.waitForSelector("canvas", { timeout: 10000 });

    const [downloadA, downloadB] = await Promise.all([
      page.waitForEvent("download", { timeout: 20000 }),
      page.waitForEvent("download", { timeout: 20000 }),
      page.keyboard.press("KeyS"),
    ]);

    const saves = [];
    for (const dl of [downloadA, downloadB]) {
      const filename = dl.suggestedFilename();
      const targetPath = path.join(DOWNLOAD_DIR, filename);
      await dl.saveAs(targetPath);
      saves.push(targetPath);
    }

    const hasPNG = saves.some((file) => file.toLowerCase().endsWith(".png") && fs.existsSync(file));
    const hasSVG = saves.some((file) => file.toLowerCase().endsWith(".svg") && fs.existsSync(file));

    assert.ok(hasPNG, "PNG export was not downloaded");
    assert.ok(hasSVG, "SVG export was not downloaded");
  } finally {
    await browser.close();
    server.close();
  }

  console.log("Export test passed: PNG and SVG downloads detected.");
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
