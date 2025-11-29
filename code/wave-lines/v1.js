const sketchConfig = {
  name: "wave-lines",
  version: "v1",
  width: 1400,
  height: 1800,
  pixelDensity: 1, // set to 2 for retina PNGs, keep 1 for matching exact export size
  seed: 12345,
  background: "#f6f4ef",
  palette: ["#1b263b", "#415a77", "#778da9", "#e0e1dd"],
  lineCount: 70,
  amplitude: 110,
};

const drawArtwork = (pg) => {
  pg.push();
  pg.background(sketchConfig.background);
  pg.noFill();
  pg.strokeWeight(1.6);

  const margin = pg.width * 0.08;
  const usableHeight = pg.height - margin * 2;
  const usableWidth = pg.width - margin * 2;
  const yStep = usableHeight / (sketchConfig.lineCount - 1);
  const noiseScale = 0.003;

  for (let i = 0; i < sketchConfig.lineCount; i++) {
    const yBase = margin + i * yStep;
    const hue = pg.map(i, 0, sketchConfig.lineCount - 1, 0.2, 0.9);
    pg.stroke(pg.color(sketchConfig.palette[i % sketchConfig.palette.length]));
    pg.beginShape();

    for (let x = 0; x <= usableWidth; x += 8) {
      const normalizedX = x / usableWidth;
      const noiseVal = pg.noise(normalizedX * pg.width * noiseScale, i * 0.12);
      const offset = pg.sin(normalizedX * pg.TWO_PI * 2 + noiseVal * pg.TWO_PI) * sketchConfig.amplitude * noiseVal;
      const y = yBase + offset;
      pg.curveVertex(margin + x, y);
    }

    pg.endShape();
  }

  pg.pop();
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

  const exportOutputs = (pInst) => {
    const stamp = new Date().toISOString().replace(/[:.]/g, "-");
    const baseName = `${sketchConfig.name}-${sketchConfig.version}-${sketchConfig.width}x${sketchConfig.height}-${stamp}`;

    pInst.saveCanvas(baseName, "png");

    if (pInst.SVG) {
      const svg = pInst.createGraphics(sketchConfig.width, sketchConfig.height, pInst.SVG);
      svg.pixelDensity(sketchConfig.pixelDensity);
      svg.randomSeed(sketchConfig.seed);
      svg.noiseSeed(sketchConfig.seed);
      drawArtwork(svg);
      svg.save(`${baseName}.svg`);
      svg.remove();
    } else {
      console.warn("SVG renderer unavailable: make sure p5.js-svg is loaded.");
    }
  };
};

new p5(sketch, document.getElementById("app"));
