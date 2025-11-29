#!/usr/bin/env node
/* eslint-disable no-console */
const fs = require("fs");
const http = require("http");
const path = require("path");
const { chromium } = require("playwright");

const ROOT = path.resolve(__dirname, "..");

const parseArgs = (argv) =>
  argv.reduce(
    (acc, curr, idx) => {
      if (curr.startsWith("--")) {
        const [rawKey, rawVal] = curr.slice(2).split("=");
        const key = rawKey.trim();
        const val = rawVal !== undefined ? rawVal : argv[idx + 1];
        acc[key] = val === undefined ? true : val;
      } else {
        acc._.push(curr);
      }
      return acc;
    },
    { _: [] }
  );

const args = parseArgs(process.argv.slice(2));
const experiment = args.experiment || args.name || args._[0] || "wave-lines";
const version = args.version || args._[1] || "v1";
const port = Number(args.port || 8000);
const serveOnly = Boolean(args["serve-only"] || args.serve);

const safeJoin = (root, targetPath) => {
  const resolved = path.resolve(root, targetPath);
  if (!resolved.startsWith(root)) {
    throw new Error(`Blocked path traversal: ${targetPath}`);
  }
  return resolved;
};

const CONTENT_TYPES = {
  ".html": "text/html",
  ".js": "application/javascript",
  ".css": "text/css",
  ".svg": "image/svg+xml",
  ".json": "application/json",
};

const startServer = () =>
  new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      const safePath = req.url.split("?")[0];
      const target =
        safePath === "/" ? safeJoin(ROOT, "index.html") : safeJoin(ROOT, safePath);

      if (!fs.existsSync(target) || !fs.statSync(target).isFile()) {
        res.statusCode = 404;
        res.end("Not found");
        return;
      }

      const ext = path.extname(target);
      res.setHeader("Content-Type", CONTENT_TYPES[ext] || "application/octet-stream");
      fs.createReadStream(target).pipe(res);
    });

    server.on("error", reject);
    server.listen(port, () => resolve(server));
  });

const runHeadlessExport = async (url, exportDir) => {
  fs.mkdirSync(exportDir, { recursive: true });

  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({ acceptDownloads: true });
  const page = await context.newPage();

  try {
    await page.goto(url, { waitUntil: "domcontentloaded" });
    await page.waitForSelector("canvas", { timeout: 10000 });

    const [downloadA, downloadB] = await Promise.all([
      page.waitForEvent("download", { timeout: 20000 }),
      page.waitForEvent("download", { timeout: 20000 }),
      page.keyboard.press("KeyS"),
    ]);

    const downloads = [downloadA, downloadB];
    for (const dl of downloads) {
      const filename = dl.suggestedFilename();
      const targetPath = path.join(exportDir, filename);
      await dl.saveAs(targetPath);
      console.log(`Saved ${filename} -> ${targetPath}`);
    }
  } finally {
    await browser.close();
  }
};

(async () => {
  const server = await startServer();
  const url = `http://localhost:${port}/?experiment=${experiment}&version=${version}`;
  const exportDir = path.join(ROOT, "exports", experiment, version);

  if (serveOnly) {
    console.log(`Serving GenGenAI at ${url}`);
    console.log("Press Ctrl+C to stop.");
    return;
  }

  try {
    console.log(`Running headless export for ${experiment}/${version}...`);
    await runHeadlessExport(url, exportDir);
    console.log("Done. Server shutting down.");
  } catch (err) {
    console.error("Export failed:", err);
    process.exitCode = 1;
  } finally {
    server.close();
  }
})();
