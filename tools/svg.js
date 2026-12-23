// Reading a piece's text: shared by bin/sage and eleventy.config.js.

const withoutComments = text => text.replace(/<!--[\s\S]*?-->/g, "");

// The root <svg ...> start tag, allowing ">" inside quoted attribute values.
const rootTag = text =>
  withoutComments(text).match(/<svg\b(?:[^>"']|"[^"]*"|'[^']*')*>/)?.[0] ?? null;

const rootAttribute = (text, name) => {
  const pattern = new RegExp(`\\s${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)')`);
  const match = rootTag(text)?.match(pattern);
  return match ? match[1] ?? match[2] : null;
};

// { x, y, width, height } from the root viewBox, or null.
function viewBox(text) {
  const parts = (rootAttribute(text, "viewBox") ?? "").trim().split(/[\s,]+/).map(Number);
  if (parts.length !== 4 || parts.some(Number.isNaN)) return null;
  const [x, y, width, height] = parts;
  return width > 0 && height > 0 ? { x, y, width, height } : null;
}

// A viewBox attribute value from a numeric root width and height, or null.
function viewBoxFromSize(text) {
  const size = name => rootAttribute(text, name)?.trim().match(/^(\d*\.?\d+)(px)?$/)?.[1];
  const width = size("width"), height = size("height");
  return width && height ? `0 0 ${width} ${height}` : null;
}

const addViewBox = (text, value) => text.replace(rootTag(text), tag =>
  tag.replace(/^<svg\b/, `<svg viewBox="${value}"`));

// A toggle is named for a class in the piece. Names are letters, digits, dashes
// and underscores, starting with a letter.
const TOGGLE_NAME = /^[A-Za-z][\w-]*$/;

const usesClass = (text, name) => TOGGLE_NAME.test(name) &&
  new RegExp(`\\sclass\\s*=\\s*["'](?:[^"']*\\s)?${name}[\\s"']`).test(withoutComments(text));

// Whether a <style> in the piece has a selector for the class, such as .nudge.
const stylesClass = (text, name) =>
  [...withoutComments(text).matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/g)]
    .some(([, css]) => new RegExp(`\\.${name}(?![\\w-])`).test(css.replace(/\/\*[\s\S]*?\*\//g, "")));

// What a toggle does, from where the piece uses its class. "layer": elements
// inside the root have it, and are shown and hidden. "style": only the root
// <svg> or the CSS has it, and it is added to and removed from the root. null:
// the piece doesn't use it.
function toggleKind(text, name) {
  if (!TOGGLE_NAME.test(name)) return null;
  const inside = withoutComments(text).replace(rootTag(text) ?? "", "");
  if (usesClass(inside, name)) return "layer";
  return usesClass(text, name) || stylesClass(text, name) ? "style" : null;
}

// A toggle's label from its class name: night-sky, night_sky and nightSky all
// read "night sky".
const toggleLabel = name =>
  name.replace(/([a-z0-9])([A-Z])/g, "$1 $2").split(/[-_]+/).join(" ").toLowerCase();

// The piece's toggles, in tab-line order: the underdrawing whenever an element
// has the class, then the names listed in front matter that the file uses. The
// template's CSS always names .underdrawing, so that alone doesn't count.
const toggles = (text, names = []) =>
  ["underdrawing", ...(Array.isArray(names) ? names : [])]
    .filter((name, i, all) => all.indexOf(name) === i)
    .map(name => ({ name, label: toggleLabel(name), kind: toggleKind(text, name) }))
    .filter(({ name, kind }) => name === "underdrawing" ? kind === "layer" : kind);

// File names under /lib/ that the piece loads: scripts with <script href>,
// then stylesheets with @import.
const libraryFiles = text => {
  const found = pattern => [...withoutComments(text).matchAll(pattern)].map(match => match[1]);
  return [
    ...found(/<script\b[^>]*href\s*=\s*["']\/lib\/([^"']+)["']/g),
    ...found(/@import\s+(?:url\(\s*)?["']?\/lib\/([^"')\s]+)/g),
  ];
};

// Line numbers of start tags that have a transform attribute and also use
// /lib/transforms.css (its variables, flip-x, flip-y or about-center). The
// attribute applies first, and the variables after it around another point.
function mixedTransforms(text) {
  const blanked = text.replace(/<!--[\s\S]*?-->/g, comment => comment.replace(/[^\n]/g, " "));
  const tags = blanked.matchAll(/<[a-zA-Z][^\s>\/]*(?:[^>"']|"[^"]*"|'[^']*')*>/g);
  const uses = tag =>
    /\sstyle\s*=\s*["'][^"']*--(?:x|y|scale|spin|turn|flip-x|flip-y)\s*:/.test(tag) ||
    /\sclass\s*=\s*["'](?:[^"']*\s)?(?:flip-x|flip-y|about-center)[\s"']/.test(tag);
  const lines = [];
  for (const match of tags) {
    if (/\stransform\s*=/.test(match[0]) && uses(match[0])) {
      lines.push(blanked.slice(0, match.index).split("\n").length);
    }
  }
  return lines;
}

// In a piece that loads /lib/transforms.css, the line and property of each
// declaration in its own CSS, in a <style> or a style attribute, that would
// override the library's placement or pivot: translate, rotate, scale,
// transform, transform-origin or transform-box. Any of these, even from a rule
// far from the element, silently moves what the variables placed.
const OVERRIDES = /(?<![\w-])(translate|rotate|scale|transform|transform-origin|transform-box)\s*:/g;
function transformOverrides(text) {
  if (!libraryFiles(text).includes("transforms.css")) return [];
  const blank = match => match.replace(/[^\n]/g, " ");
  const blanked = text.replace(/<!--[\s\S]*?-->/g, blank).replace(/\/\*[\s\S]*?\*\//g, blank);
  const lineAt = index => blanked.slice(0, index).split("\n").length;
  const css = [
    ...blanked.matchAll(/<style\b[^>]*>([\s\S]*?)<\/style>/g),
    ...blanked.matchAll(/\sstyle\s*=\s*(?:"([^"]*)"|'([^']*)')/g),
  ];
  const found = [];
  for (const match of css) {
    const body = match[1] ?? match[2] ?? "";
    const start = match.index + match[0].indexOf(body);
    for (const declaration of body.matchAll(OVERRIDES)) {
      found.push({ line: lineAt(start + declaration.index), property: declaration[1] });
    }
  }
  return found.sort((a, b) => a.line - b.line);
}

// Root-relative paths in attributes, url() and @import, except /lib/ and /fonts/.
function foreignRootPaths(text) {
  const found = withoutComments(text).matchAll(
    /(?:\s(?:xlink:)?(?:href|src)\s*=\s*["']|url\(\s*["']?|@import\s+["'])(\/(?!\/)[^"')\s]*)/g);
  return [...found].map(match => match[1])
    .filter(file => !/^\/(lib|fonts)\//.test(file));
}

module.exports = {
  viewBox, viewBoxFromSize, addViewBox, rootTag,
  TOGGLE_NAME, toggleKind, toggles, libraryFiles, mixedTransforms, transformOverrides, foreignRootPaths,
};
