// Syncs the canonical version from version.json into every file that needs it:
//   - index.html   (build stat pill)
//   - package.json (npm version field)
// Usage:  node tools/sync-version.js
// Run this after bumping version.json.
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const { version } = JSON.parse(fs.readFileSync(path.join(root, "version.json"), "utf8"));
if (!/^\d+\.\d+\.\d+$/.test(version)) {
  console.error(`version.json version "${version}" must be semver x.y.z`);
  process.exit(1);
}
const vTag = `v${version}`;

const edits = [
  {
    file: "index.html",
    pattern: /(<span class="stat-pill__value">)v\d+\.\d+\.\d+(<\/span>)/,
    replace: `$1${vTag}$2`,
    label: "build pill",
  },
  {
    file: "package.json",
    pattern: /("version":\s*")[^"]+(")/,
    replace: `$1${version}$2`,
    label: "package.json version",
  },
];

let changed = 0;
for (const { file, pattern, replace, label } of edits) {
  const target = path.join(root, file);
  if (!fs.existsSync(target)) {
    console.warn(`skip ${file} (missing)`);
    continue;
  }
  const before = fs.readFileSync(target, "utf8");
  if (!pattern.test(before)) {
    console.warn(`no match in ${file} for ${label}`);
    continue;
  }
  pattern.lastIndex = 0;
  const after = before.replace(pattern, replace);
  if (after === before) {
    console.log(`already ${vTag} in ${file}  (${label})`);
    continue;
  }
  fs.writeFileSync(target, after, "utf8");
  console.log(`updated ${file}  (${label} -> ${vTag})`);
  changed++;
}
console.log(`\nsync-version: ${changed} file(s) synced to ${vTag}`);
