const { artScale, isAlternate, workData, workUrl } = require("../../tools/work.js");

// A work is index.md beside <slug>.svg. An alternate is alts/<name>.md beside
// alts/<name>.svg. It takes its date from its work, and its background and art
// width too, unless it sets its own.
const inherit = (data, key) => isAlternate(data.page.inputPath)
  ? data[key] ?? workData(data.page.inputPath)[key] : data[key];

module.exports = {
  layout: "work.njk",
  eleventyComputed: {
    background: data => inherit(data, "background-color") || data.site.defaultBackground,
    // The toggles listed in front matter; a computed key cannot read its own
    // front matter, so this one has its own name. A name the piece does not use
    // is left out of its tab line, so an alternate can share its work's list.
    toggleNames: data => inherit(data, "toggles") ?? [],
    artScale: data => artScale(inherit(data, "art-width") ?? data.site.artWidth) ?? 1,   // sage check reports a bad value
    year: data => data.page.filePathStem.split("/")[2],
    // The work's published date, for an alternate too. A computed key cannot
    // read its own front matter, so this one has its own name (tested).
    workPublished: data => isAlternate(data.page.inputPath)
      ? workData(data.page.inputPath).published : data.published,
    parent: data => isAlternate(data.page.inputPath)
      ? { url: workUrl(data.page.inputPath), title: workData(data.page.inputPath).title } : null,
    permalink: data => (data.workPublished || process.env.ELEVENTY_RUN_MODE === "serve")
      ? undefined : false,                                   // drafts get no production page
  },
};
