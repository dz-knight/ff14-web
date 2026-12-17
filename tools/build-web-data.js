// Derive the browser assets from the same two authoritative client exports.
const fs = require("node:fs");
const path = require("node:path");
const { createHash } = require("node:crypto");
const dir = path.join(__dirname, "../data");
const source = name => JSON.parse(fs.readFileSync(path.join(dir, name + ".json"), "utf8"));
const items = source("item_mapping.min").Entries;
const catalog = source("catalog.min");
const versions = {};
const output = path.join(dir, "web");
fs.mkdirSync(output, { recursive: true });
function emit(name, data) {
  const text = JSON.stringify(data);
  versions[name] = createHash("sha256").update(text).digest("hex").slice(0, 16);
  fs.writeFileSync(path.join(output, name + ".json"), text);
}

// Chinese search and English search can be loaded independently.
const aliases = source("item_aliases").aliases;
const normalize = require("../search-ranking.js").normalizeSearchKey;
const compact = i => [i.ItemId, i.ZhName, Number(i.IconPath.slice(7, 13))];
emit("items", { names: items.map(compact), aliases });
// A small first-character lookup lets a cold browser search while the full index loads.
const prefixes = Array.from({ length: 32 }, () => []);
for (const i of items) {
  prefixes[normalize(i.ZhName).charCodeAt(0) % prefixes.length].push(compact(i));
}
prefixes.forEach((names, i) => emit("prefix-" + i, { names, aliases }));
emit("english", items.map(i => [i.ItemId, i.EnName, i.IconPath]));
const parts = 64;
const shards = Array.from({ length: parts }, () => ({
  version: 1, aliases, recipes: [], names: {}, shops: {}, prices: {}, vendors: {}, details: {},
}));
for (const i of items) {
  shards[i.ItemId % parts].details[i.ItemId] = [i.EnName, i.IconPath, i.ZhDescription, i.ZhName];
}
for (const row of catalog.recipes) {
  const ids = [row[1], ...row[5].filter((_, i) => i % 2 === 0)];
  // Include every input's reverse links, but only one copy per shard.
  for (const part of new Set(ids.map(id => id % parts))) {
    const shard = shards[part];
    shard.recipes.push(row);
    for (const id of ids) shard.names[id] = catalog.names[id];
  }
}
for (const [id, shops] of Object.entries(catalog.shops)) {
  const shard = shards[id % parts];
  shard.shops[id] = shops;
  shard.prices[id] = catalog.prices[id];
  for (const shop of shops) if (catalog.vendors[shop]) shard.vendors[shop] = catalog.vendors[shop];
}
shards.forEach((data, i) => emit("detail-" + i, data));
fs.writeFileSync(path.join(output, "manifest.json"), JSON.stringify({ schema: 1, parts, versions }));
console.log("Web data:", items.length, "items,", parts, "detail shards");
