// Making a piece self-contained, for use outside the gallery: used by sage export.
// Everything the piece loads from a file (scripts, stylesheets, fonts, images)
// is copied into it, so it still runs and draws itself, and loads nothing else.

const fs = require("fs");
const path = require("path");

const SRC = path.resolve(__dirname, "../src");

const TYPES = {
  ".woff2": "font/woff2", ".woff": "font/woff", ".ttf": "font/ttf", ".otf": "font/otf",
  ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".gif": "image/gif",
  ".webp": "image/webp", ".svg": "image/svg+xml",
};

// A reference to a file on this site, as opposed to a fragment (#arc), a data:
// URI or another site (https:, //host), which are left as they are.
const isLocal = ref => !/^(#|[a-z][a-z0-9+.-]*:|\/\/)/i.test(ref.trim());

// The file a reference names: /lib/draw.js is src/lib/draw.js, as the site
// serves it, and anything else is relative to the file it appears in.
function fileOf(ref, from) {
  const clean = decodeURI(ref.trim().replace(/[?#].*$/, ""));
  const file = clean.startsWith("/") ? path.join(SRC, clean) : path.resolve(path.dirname(from), clean);
  if (!fs.existsSync(file)) throw new Error(`${ref}, loaded by ${path.relative(SRC, from)}, does not exist`);
  return file;
}

// Text that goes inside a CDATA section, where only "]]>" needs escaping.
const cdataSafe = text => text.replaceAll("]]>", "]]]]><![CDATA[>");
const cdata = text => `<![CDATA[\n${cdataSafe(text)}\n]]>`;

// Replace each match of a pattern, skipping XML comments.
const outsideComments = (text, pattern, replace) =>
  text.replace(new RegExp(`<!--[\\s\\S]*?-->|${pattern.source}`, "g"),
    (match, ...groups) => match.startsWith("<!--") ? match : replace(match, ...groups));

// One pass over a piece, collecting what it copied in.
function bundle(text, file) {
  const inlined = [];
  const note = (ref, from) => {
    const found = fileOf(ref, from);
    if (!inlined.some(entry => entry.file === found)) inlined.push({ ref, file: found });
    return found;
  };
  const dataUri = (ref, from) => {
    const found = note(ref, from);
    const type = TYPES[path.extname(found).toLowerCase()] ?? "application/octet-stream";
    return `data:${type};base64,${fs.readFileSync(found).toString("base64")}`;
  };

  // CSS with its @import rules replaced by the files' own CSS, and its url()s
  // by data: URIs. place() wraps an imported file's text for where it lands.
  const CSS_PARTS = /\/\*[\s\S]*?\*\/|@import\s+(?:url\(\s*(["']?)([^"')]+)\1\s*\)|(["'])([^"']+)\3)[^;]*;|url\(\s*(["']?)([^"')]+)\5\s*\)/g;
  const inlineCss = (css, from, importing, place = text => text) =>
    css.replace(CSS_PARTS, (match, q1, urlImport, q2, stringImport, q3, url) => {
      if (match.startsWith("/*")) return match;
      const ref = urlImport ?? stringImport;
      if (ref !== undefined) {
        if (!isLocal(ref)) return match;
        const found = note(ref, from);
        if (importing.includes(found)) throw new Error(`${ref} imports itself`);
        const imported = inlineCss(fs.readFileSync(found, "utf8"), found, [...importing, found]);
        return place(`/* ${ref}, copied in by sage export */\n${imported.trim()}\n/* end of ${ref} */`);
      }
      return isLocal(url) ? `url("${dataUri(url, from)}")` : match;
    });

  // <script href="…"></script> becomes the script itself.
  text = outsideComments(text,
    /<script\b([^>]*?)\s(?:xlink:)?href\s*=\s*(["'])(.*?)\2([^>]*?)\s*(?:\/>|>\s*<\/script\s*>)/,
    (match, before, quote, ref, after) => {
      if (!isLocal(ref)) return match;
      const code = fs.readFileSync(note(ref, file), "utf8").trim();
      return `<script${before}${after}>${cdata(`// ${ref}, copied in by sage export\n${code}`)}</script>`;
    });

  // A <style>: imported CSS lands inside a CDATA section, so its "<" and "&"
  // need no escaping. One already in a CDATA section only escapes "]]>".
  text = outsideComments(text, /(<style\b[^>]*>)([\s\S]*?)(<\/style\s*>)/, (match, open, body, close) => {
    const parts = body.split(/(<!\[CDATA\[[\s\S]*?\]\]>)/).map(part => part.startsWith("<![CDATA[")
      ? `<![CDATA[${inlineCss(part.slice(9, -3), file, [file], cdataSafe)}]]>`
      : inlineCss(part, file, [file], css => /[<&]/.test(css) ? cdata(css) : css));
    return open + parts.join("") + close;
  });

  // An image's file becomes a data: URI.
  text = outsideComments(text,
    /(<(?:image|feImage)\b[^>]*?\s(?:xlink:)?href\s*=\s*)(["'])(.*?)\2/,
    (match, start, quote, ref) => isLocal(ref) ? `${start}${quote}${dataUri(ref, file)}${quote}` : match);

  return { text, inlined };
}

// The piece's markup and CSS without comments or inline scripts, which may
// mention files without loading them.
const loadingText = text => text
  .replace(/<!--[\s\S]*?-->/g, "")
  .replace(/<script\b(?![^>]*\shref)[^>]*>[\s\S]*?<\/script\s*>/g, "")
  .replace(/\/\*[\s\S]*?\*\//g, "");

// What the file would still load from elsewhere: anything but a fragment or a
// data: URI. Links (<a href>) are not loads and are left out.
function externalReferences(text) {
  const found = pattern => [...loadingText(text).matchAll(pattern)].map(match => match[1]);
  return [...new Set([
    ...found(/<(?:script|image|feImage|use)\b[^>]*?\s(?:xlink:)?href\s*=\s*["']([^"']*)["']/g),
    ...found(/@import\s+(?:url\(\s*)?["']?([^"')\s;]+)/g),
    ...found(/url\(\s*["']?([^"')]+)/g),
  ])].filter(ref => !/^(#|data:)/.test(ref.trim()));
}

const GENERIC = new Set(["serif", "sans-serif", "monospace", "cursive", "fantasy", "system-ui",
  "ui-serif", "ui-sans-serif", "ui-monospace", "ui-rounded", "math", "emoji", "fangsong",
  "inherit", "initial", "unset", "revert", "revert-layer"]);

const families = list => list.split(",").map(name => name.trim().replace(/^["']|["']$/g, ""))
  .filter(name => name && !name.startsWith("var("));

// Font families the piece asks for that no @font-face in it provides, other
// than generic ones such as sans-serif. Each shows only where it is installed.
function undeclaredFonts(text) {
  const plain = loadingText(text);
  const faces = [...plain.matchAll(/@font-face\s*\{[^}]*?font-family\s*:\s*([^;}]+)/g)]
    .flatMap(match => families(match[1])).map(name => name.toLowerCase());
  const rest = plain.replace(/@font-face\s*\{[^}]*\}/g, "");
  const shorthand = [...rest.matchAll(/(?:^|[\s;{])font\s*:\s*([^;}]+)/g)]
    .map(match => match[1].match(/(?:^|\s)[\d.]+[a-z%]*(?:\/\S+)?\s+(.+)$/i)?.[1] ?? "");
  const asked = [
    ...[...rest.matchAll(/font-family\s*:\s*([^;}]+)/g)].map(match => match[1]),
    ...[...rest.matchAll(/\sfont-family\s*=\s*"([^"]*)"/g)].map(match => match[1]),
    ...shorthand,
  ].flatMap(families);
  return [...new Set(asked)].filter(name =>
    !GENERIC.has(name.toLowerCase()) && !faces.includes(name.toLowerCase()));
}

// The note at the top of an exported file: what it is, its license, what was
// copied into it, and how to show it on a page.
function header(info) {
  const safe = value => String(value).replace(/-{2,}/g, dashes => dashes.split("").join(" "));
  const lines = [
    `${info.title}, ${info.year}, by ${info.author}.`,
    "",
    `Copyright (c) ${info.year} ${info.author}. Licensed under ${info.license.name}:`,
    info.license.url,
    "You may share and adapt it with credit, not for commercial purposes, and under the",
    "same license. The copyright holder may license it on other terms.",
    "",
    `Source: ${info.source}`,
    `Exported by sage export on ${info.date}, ${info.provenance}.`,
  ];

  if (info.inlined.length) {
    lines.push("", "This copy loads no other file. sage export copied in what the source loads:");
    for (const entry of info.inlined) {
      lines.push(`  ${entry.ref}`);
      if (entry.note) lines.push(`    ${entry.note}`);
    }
  }

  lines.push("", "To show it on a web page:", "");
  if (info.scripts) {
    lines.push(
      "  It draws itself with scripts, so use an element that runs them:",
      "",
      `    <object data="${info.fileName}" type="image/svg+xml" style="width: 100%; aspect-ratio: ${info.ratio}"></object>`,
      "",
      "  The <object> gives it a document of its own, so its CSS, IDs and scripts stay",
      "  apart from the page's, as in the gallery. An <iframe> works the same way.",
      "  Not <img> or a CSS background-image: they run no scripts, so whatever the",
      "  scripts draw would be missing.",
      "",
      "  Pasting the file into a page's HTML also runs its scripts, but its CSS then",
      "  applies to the whole page, and its IDs must be unique there.");
  } else {
    lines.push(
      "  It runs no scripts, so <img> works as well as <object>:",
      "",
      `    <img src="${info.fileName}" alt="${info.title}" style="width: 100%; aspect-ratio: ${info.ratio}">`);
  }

  const named = kind => info.toggles.filter(toggle => toggle.kind === kind).map(toggle => toggle.name);
  const layers = named("layer"), styles = named("style");
  if (info.toggles.length) {
    lines.push("");
    if (layers.length) lines.push(`  Layers that can be shown or hidden, each a class in this file: ${layers.join(", ")}.`);
    if (styles.length) lines.push(`  Styles that can be switched on or off, each a class on the root <svg>: ${styles.join(", ")}.`);
    lines.push(
      "  Each starts as this file sets it. To change one from the page, when the file",
      "  comes from the page's own site, after the <object>'s load event:",
      "",
      "    const piece = document.querySelector(\"object\").contentDocument;");
    if (layers.length) lines.push(`    for (const element of piece.getElementsByClassName("${layers[0]}")) element.style.display = "inline";`);
    if (styles.length) lines.push(`    piece.documentElement.classList.toggle("${styles[0]}");`);
  }

  return `<!--\n${lines.map(safe).join("\n")}\n-->\n`;
}

// The file with the header before its root element, after any XML declaration.
const withHeader = (text, note) => {
  const declaration = text.match(/^\s*<\?xml[^>]*\?>\s*/)?.[0] ?? "";
  return declaration + note + text.slice(declaration.length).replace(/^\s+/, "");
};

module.exports = { bundle, externalReferences, undeclaredFonts, header, withHeader };
