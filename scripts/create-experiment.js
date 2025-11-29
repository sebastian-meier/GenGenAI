#!/usr/bin/env node
/* eslint-disable no-console */
const fs = require("fs");
const path = require("path");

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
const experiment = args.experiment || args.name || args._[0];
const version = args.version || args._[1] || "v1";

if (!experiment) {
  console.error("Usage: node scripts/create-experiment.js --experiment <name> [--version v1]");
  process.exit(1);
}

const codeDir = path.join(ROOT, "code", experiment);
const versionFile = path.join(codeDir, `${version}.js`);
const docFile = path.join(codeDir, "README.md");
const exportDir = path.join(ROOT, "exports", experiment, version);

if (fs.existsSync(versionFile)) {
  console.error(`Experiment file already exists: ${versionFile}`);
  process.exit(1);
}

fs.mkdirSync(codeDir, { recursive: true });
fs.mkdirSync(exportDir, { recursive: true });

const template = `const sketchConfig = {
  name: "${experiment}",
  version: "${version}",
  width: 1200,
  height: 1200,
  pixelDensity: 1,
  seed: 1,
  background: "#f8f9fb",
  palette: ["#0f172a", "#334155", "#cbd5e1", "#f8fafc"],
};

const drawArtwork = (p) => {
  p.push();
  p.background(sketchConfig.background);
  p.noFill();
  p.strokeWeight(2);
  p.stroke(p.color(sketchConfig.palette[0]));

  const steps = 22;
  const margin = 90;
  const cellW = (p.width - margin * 2) / steps;
  const cellH = (p.height - margin * 2) / steps;

  for (let y = 0; y <= steps; y++) {
    for (let x = 0; x <= steps; x++) {
      const noiseVal = p.noise(x * 0.1, y * 0.1);
      const angle = noiseVal * p.TWO_PI * 2;
      const cx = margin + x * cellW;
      const cy = margin + y * cellH;
      const r = cellW * 0.35;
      const x2 = cx + p.cos(angle) * r;
      const y2 = cy + p.sin(angle) * r;
      p.line(cx, cy, x2, y2);
    }
  }

  p.pop();
};

const sketch = (p) => {
  p.setup = () => {
    p.pixelDensity(sketchConfig.pixelDensity);
    p.createCanvas(sketchConfig.width, sketchConfig.height);
    p.noLoop();
    p.randomSeed(sketchConfig.seed);
    p.noiseSeed(sketchConfig.seed);
  };

  p.draw = () => {
    drawArtwork(p);
  };

  p.keyPressed = () => {
    if (p.key === "s" || p.key === "S") {
      exportOutputs(p);
    }
  };
};

const exportOutputs = (p) => {
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  const baseName = \`\${sketchConfig.name}-\${sketchConfig.version}-\${sketchConfig.width}x\${sketchConfig.height}-\${stamp}\`;

  p.saveCanvas(baseName, "png");

  if (p.SVG) {
    const svg = p.createGraphics(sketchConfig.width, sketchConfig.height, p.SVG);
    svg.pixelDensity(sketchConfig.pixelDensity);
    svg.randomSeed(sketchConfig.seed);
    svg.noiseSeed(sketchConfig.seed);
    drawArtwork(svg);
    svg.save(\`\${baseName}.svg\`);
    svg.remove();
  } else {
    console.warn("SVG renderer unavailable: make sure p5.js-svg is loaded.");
  }
};

new p5(sketch, document.getElementById("app"));
`;

const docTemplate = `# ${experiment}

- Version ${version}: describe your intent, parameters, and export notes here.
- Exports live in \`exports/${experiment}/${version}/\`.
`;

fs.writeFileSync(versionFile, template, "utf8");
if (!fs.existsSync(docFile)) {
  fs.writeFileSync(docFile, docTemplate, "utf8");
}
const gitkeep = path.join(exportDir, ".gitkeep");
if (!fs.existsSync(gitkeep)) {
  fs.writeFileSync(gitkeep, "", "utf8");
}

console.log(`Created experiment scaffold at ${versionFile}`);
console.log(`Docs: ${docFile}`);
console.log(`Exports folder ready: ${exportDir}`);
