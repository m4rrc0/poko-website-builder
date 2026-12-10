// Brand data loading — Node-only (fs). Merges `_data/brand/*.yaml` files over
// the legacy `_data/brand.yaml` exactly like Eleventy's data cascade does:
// every `brand/<name>.yaml` file lands on `brand.<name>` and wins that key;
// legacy `brand.yaml` keys that have no dedicated file survive untouched.
import fs from "node:fs";
import path from "node:path";
import yaml from "js-yaml";

const readYaml = (file) => {
  try {
    return yaml.load(fs.readFileSync(file, "utf-8"));
  } catch {
    return undefined;
  }
};

export function loadBrandData(dataDir) {
  const dataPath = path.join(dataDir, "_data");
  const brand = readYaml(path.join(dataPath, "brand.yaml")) ?? {};

  // readdir, not a glob: a glob pattern embeds the path as *pattern syntax*
  // — `\` separators (every path.join on win32) and `()[]{}`-style metachars
  // in the directory name are read as escapes and silently match nothing.
  const brandDir = path.join(dataPath, "brand");
  const files = fs.existsSync(brandDir)
    ? fs
        .readdirSync(brandDir, { withFileTypes: true })
        .filter(
          (e) =>
            e.isFile() &&
            !e.name.startsWith(".") &&
            /\.(yml|yaml)$/.test(e.name),
        )
        .map((e) => path.join(brandDir, e.name))
        .sort()
    : [];

  for (const file of files) {
    const key = path.basename(file).replace(/\.(yml|yaml)$/, "");
    const value = readYaml(file);
    if (value !== undefined) brand[key] = value;
  }
  return brand;
}
