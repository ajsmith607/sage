const fs = require("fs");
const path = require("path");
const prism = require("prismjs");
const { viewBox, toggles, libraryFiles } = require("./tools/svg.js");
const { TABS, workDir } = require("./tools/work.js");

const { pageSize } = require("./src/_data/site.json");

const editing = process.env.ELEVENTY_RUN_MODE === "serve";

const publishedWorks = api => api.getFilteredByGlob("src/works/**/index.md")
  .filter(work => work.data.published)
  .sort((a, b) => b.data.published - a.data.published);       // newest first

// The home page opens with any pinned work, then the rest. Sorting keeps each
// group newest first.
const pinnedFirst = works => [...works].sort((a, b) =>
  (b.data.pinned === true) - (a.data.pinned === true));

// Drafts have no date, so the most recently changed .svg comes first, as in
// the sage edit picker. Only the local server lists them, at /drafts/.
const changed = work => {
  const svg = path.join(path.dirname(work.inputPath), `${work.fileSlug}.svg`);
  return fs.statSync(fs.existsSync(svg) ? svg : work.inputPath).mtimeMs;
};
const draftWorks = api => api.getFilteredByGlob("src/works/**/index.md")
  .filter(work => !work.data.published)
  .sort((a, b) => changed(b) - changed(a));

// Alternates, shown under their work: by `order` where set, then by name.
const alternates = api => api.getFilteredByGlob("src/works/**/alts/*.md")
  .sort((a, b) => (a.data.order ?? Infinity) - (b.data.order ?? Infinity)
    || a.fileSlug.localeCompare(b.fileSlug));

const publishedTags = api =>
  [...new Set(publishedWorks(api).flatMap(work => work.data.tags || []))].sort();
const publishedYears = api =>
  [...new Set(publishedWorks(api).map(work => work.data.year))].sort().reverse();

const tagTitle = tag => tag.split("-")
  .map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(" ");

// One list split into pages of site.pageSize. The first page is at `base`, the
// rest at base/page/2/ and on; each page links to its newer and older neighbor.
function listPages(works, base, title = "") {
  const count = Math.max(1, Math.ceil(works.length / pageSize));
  const url = number => number === 1 ? base : `${base}page/${number}/`;
  return Array.from({ length: count }, (_, i) => ({
    title,
    url: url(i + 1),
    number: i + 1,
    count,
    works: works.slice(i * pageSize, (i + 1) * pageSize),
    newer: i > 0 ? url(i) : "",
    older: i + 1 < count ? url(i + 2) : "",
  }));
}

// What a page needs to know about its piece, <slug>.svg beside index.md or
// alts/<name>.svg beside alts/<name>.md. `file` is the piece's address without
// its extension. `names` are the toggles its front matter lists. Eleventy renders a draft's layout even though it gets no page,
// so only a published piece in a production build fails on a missing .svg,
// missing .png or missing viewBox.
function piece(inputPath, slug, published, names) {
  const strict = published && !editing;
  const dir = path.dirname(inputPath);
  const svg = path.join(dir, `${slug}.svg`);
  const png = path.join(dir, `${slug}.png`);
  const file = `/${path.relative("src", path.join(dir, slug))}`;

  if (!fs.existsSync(svg)) {
    if (strict) throw new Error(`missing ${svg}`);
    return { missing: true, file, width: 1, height: 1, source: "", libraries: [], toggles: [] };
  }
  if (strict && !fs.existsSync(png)) throw new Error(`missing ${png}`);

  const text = fs.readFileSync(svg, "utf8");
  const box = viewBox(text);
  if (!box && strict) throw new Error(`no viewBox in ${svg}`);
  return {
    file,
    width: box?.width ?? 1,
    height: box?.height ?? 1,
    source: prism.highlight(text, prism.languages.markup, "markup"),
    libraries: libraryFiles(text),
    toggles: toggles(text, names),
  };
}

module.exports = function (eleventyConfig) {
  eleventyConfig.addWatchTarget("src/works/**/*.svg");         // a save reloads the page
  eleventyConfig.addPassthroughCopy("src/works/**/*.{svg,png}");
  eleventyConfig.addPassthroughCopy("src/works/**/assets/**");
  eleventyConfig.addPassthroughCopy("src/lib");
  eleventyConfig.addPassthroughCopy("src/fonts");
  eleventyConfig.addPassthroughCopy("src/css");
  eleventyConfig.ignores.add("src/works/**/assets/**");        // never templates

  eleventyConfig.addCollection("publishedWorks", publishedWorks);
  eleventyConfig.addCollection("publishedTags", publishedTags);
  eleventyConfig.addCollection("publishedYears", publishedYears);
  eleventyConfig.addCollection("draftWorks", draftWorks);
  eleventyConfig.addCollection("alternates", alternates);

  // Every list page on the site: the home page, then each tag and each year, and
  // on the local server the drafts.
  eleventyConfig.addCollection("listPages", api => {
    const works = publishedWorks(api);
    return [
      ...listPages(pinnedFirst(works), "/"),
      ...publishedTags(api).flatMap(tag => listPages(
        works.filter(work => (work.data.tags || []).includes(tag)), `/tags/${tag}/`, tagTitle(tag))),
      ...publishedYears(api).flatMap(year => listPages(
        works.filter(work => work.data.year === year), `/works/${year}/`, year)),
      ...(editing ? listPages(draftWorks(api), "/drafts/", "Drafts") : []),
    ];
  });

  eleventyConfig.addFilter("tagTitle", tagTitle);

  // A work's text appears on list pages too, where a relative address would
  // resolve against the list's own. So each relative src and href is made to
  // start from the folder of the .md file it was written in: assets/x.png in
  // index.md, or ../assets/x.png in alts/<name>.md, works wherever it is shown.
  eleventyConfig.addFilter("fromFile", (html, inputPath) => {
    const folder = `/${path.relative("src", path.dirname(inputPath))}/`;
    return (html || "").replace(/(\s(?:src|href)=)(["'])(?![a-z][a-z0-9+.-]*:|[\/#?])([^"']+)\2/gi,
      (match, attribute, quote, address) => {
        const url = new URL(address, `http://site${folder}`);     // resolves ../ properly
        return `${attribute}${quote}${url.pathname}${url.search}${url.hash}${quote}`;
      });
  });

  // The alternates of the work whose page this is; none on an alternate's page.
  eleventyConfig.addFilter("alternatesOf", (alts, page) =>
    alts.filter(alt => workDir(alt.inputPath) === path.dirname(page.inputPath)));

  eleventyConfig.addFilter("piece", piece);

  // The tabs to render, with the default first: it is the one shown on arrival.
  eleventyConfig.addFilter("tabOrder", first => {
    const tabs = editing ? TABS.filter(tab => tab !== "png") : TABS;
    return [...tabs].sort((a, b) => (b === first) - (a === first));
  });

  return { dir: { input: "src", output: "_site" } };
};
