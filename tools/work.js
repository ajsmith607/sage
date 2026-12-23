// Reading a work's front matter values: shared by bin/sage and the Eleventy data.

const fs = require("fs");
const path = require("path");
const matter = require("gray-matter");

// The share of the display area the art may use, as a fraction: "90%" is 0.9.
// Returns null unless the value is a percentage above 0 and at most 100.
function artScale(value) {
  const match = String(value ?? "").trim().match(/^(\d*\.?\d+)%$/);
  const percent = match ? Number(match[1]) : NaN;
  return percent > 0 && percent <= 100 ? percent / 100 : null;
}

// The work's tabs, in display order. defaultTab must name one of them.
const TABS = ["rendered", "source", "png"];

// An alternate's page is alts/<name>.md, inside its work's directory.
const isAlternate = file => path.basename(path.dirname(file)) === "alts";
const workDir = file => path.dirname(file).replace(/\/alts$/, "");

// The front matter of the work a page belongs to: its own index.md, or for an
// alternate, its work's.
function workData(file) {
  const index = path.join(workDir(file), "index.md");
  return fs.existsSync(index) ? matter(fs.readFileSync(index, "utf8")).data : {};
}

// The work's page address, from any of its files: /works/2026/moon-gate/.
const workUrl = file => `/${path.relative("src", workDir(path.normalize(file)))}/`;

module.exports = { artScale, TABS, isAlternate, workDir, workData, workUrl };
