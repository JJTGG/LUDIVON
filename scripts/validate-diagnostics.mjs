import { readFile } from "node:fs/promises";

const data = JSON.parse(await readFile(new URL("../src/data/diagnostics.json", import.meta.url), "utf8"));
const sourceIds = new Set(data.sources.map((source) => source.id));
if (data.status !== "draft") throw new Error("Diagnostic content must remain draft until editorial approval.");
if (data.games.length < 3) throw new Error("Expected at least three game flows.");
for (const source of data.sources) {
  if (!source.id || new URL(source.url).protocol !== "https:") throw new Error("Invalid evidence source.");
}
for (const game of data.games) {
  if (!game.id || !game.options.length) throw new Error(`Invalid game flow: ${game.id}`);
  for (const option of game.options) {
    if (!option.title || !option.body || !option.sources.length) throw new Error("Incomplete diagnostic option.");
    for (const id of option.sources) if (!sourceIds.has(id)) throw new Error(`Unknown source: ${id}`);
  }
}
console.log(`Validated ${data.games.length} draft game flows and ${data.sources.length} evidence sources.`);
