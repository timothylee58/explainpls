import { readFileSync, writeFileSync } from "node:fs";

const { packages } = JSON.parse(readFileSync("package-lock.json", "utf8"));
const root = packages[""];
const runtime = [];
const development = [];
const indirect = [];

for (const path of Object.keys(packages).sort()) {
  if (!path) continue;
  const { name, version, optional } = packages[path];
  const parents = path.split("node_modules/").filter(Boolean);
  const alias = parents.pop();
  const spec = name && name !== alias ? `${alias}@npm:${name}` : alias;
  const via = parents.length
    ? ` (nested under ${parents.join("").slice(0, -1)})`
    : "";
  const entry = `# ${spec}@${version}${via}${optional ? " (optional)" : ""}`;
  if (!via && Object.hasOwn(root.dependencies, alias)) runtime.push(entry);
  else if (!via && Object.hasOwn(root.devDependencies, alias))
    development.push(entry);
  else indirect.push(entry);
}

const lines = [
  "# ExplainPls dependency inventory",
  "# Generated from package-lock.json by npm run requirements.",
  `# Node.js ${root.engines.node}. Install with npm ci. No Python packages are required.`,
  "# For browser tests, install Chromium with npx playwright install chromium.",
  "# Includes platform-specific packages. npm selects the applicable ones.",
  "",
  `# Direct runtime dependencies (${runtime.length})`,
  ...runtime,
  "",
  `# Direct development and test dependencies (${development.length})`,
  ...development,
  "",
  `# Indirect dependencies (${indirect.length})`,
  ...indirect,
];
writeFileSync("requirements.txt", lines.join("\n") + "\n");
