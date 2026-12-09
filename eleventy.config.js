import { HtmlBasePlugin } from "@11ty/eleventy";

const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

// "17:00" -> { h: 17, m: 0 }
function parseTime(t) {
  const [h, m] = String(t).split(":").map(Number);
  return { h, m: m || 0 };
}
function clock({ h, m }) {
  const hour = h % 12 === 0 ? 12 : h % 12;
  return m ? `${hour}:${String(m).padStart(2, "0")}` : `${hour}`;
}
function meridiem({ h }) {
  return h >= 12 ? "PM" : "AM";
}

export default function (eleventyConfig) {
  // Rewrites links when the site is served from a sub-folder (the preview build).
  eleventyConfig.addPlugin(HtmlBasePlugin);

  eleventyConfig.addPassthroughCopy("src/assets");
  eleventyConfig.addPassthroughCopy({ "src/_redirects": "_redirects" });

  eleventyConfig.addGlobalData("preview", process.env.PREVIEW === "1");
  eleventyConfig.addGlobalData("year", new Date().getFullYear());

  // "17:00", "19:00" -> "5–7 PM"; "10:00", "12:00" -> "10 AM–12 PM"
  eleventyConfig.addFilter("hoursRange", (open, close) => {
    const a = parseTime(open);
    const b = parseTime(close);
    return meridiem(a) === meridiem(b)
      ? `${clock(a)}–${clock(b)} ${meridiem(b)}`
      : `${clock(a)} ${meridiem(a)}–${clock(b)} ${meridiem(b)}`;
  });
  eleventyConfig.addFilter("dayShort", (day) => String(day).slice(0, 3));
  eleventyConfig.addFilter("readableDate", (d) => {
    const date = new Date(d);
    return `${MONTHS[date.getUTCMonth()]} ${date.getUTCDate()}, ${date.getUTCFullYear()}`;
  });
  eleventyConfig.addFilter("weekday", (d) => DAYS[new Date(d).getUTCDay()]);
  eleventyConfig.addFilter("isoDate", (d) => new Date(d).toISOString().slice(0, 10));
  // Safe to place inside a <script type="application/json"> tag.
  eleventyConfig.addFilter("jsonSafe", (value) => JSON.stringify(value).replace(/</g, "\\u003c"));
  // Wraps the first occurrence of `word` in <em> for the marigold accent.
  eleventyConfig.addFilter("highlight", (text, word) => {
    const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
    if (!word || !String(text).includes(word)) return esc(text);
    const [before, ...rest] = String(text).split(word);
    return `${esc(before)}<em>${esc(word)}</em>${esc(rest.join(word))}`;
  });
  eleventyConfig.addFilter("where", (list, key, value) => (list || []).filter((item) => item[key] === value));
  eleventyConfig.addFilter("absoluteUrl", (path, base) => new URL(path, base).href);

  eleventyConfig.addCollection("news", (api) =>
    api.getFilteredByGlob("src/news/*.md").sort((a, b) => b.date - a.date)
  );
  eleventyConfig.addCollection("events", (api) =>
    api.getFilteredByGlob("src/events/*.md").sort((a, b) => a.date - b.date)
  );

  return {
    dir: { input: "src", output: "_site", includes: "_includes", data: "_data" },
    markdownTemplateEngine: "njk",
    htmlTemplateEngine: "njk",
  };
}
