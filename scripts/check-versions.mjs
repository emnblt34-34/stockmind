import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";

const readJson = async (path) => JSON.parse(await readFile(path, "utf8"));
const selected = await readJson("docs/dogrulama/asama-C-surumler.json");
const manifest = await readJson("package.json");
const lockBytes = await readFile("package-lock.json");
const lock = JSON.parse(lockBytes);
const direct = { ...manifest.dependencies, ...manifest.devDependencies };
const npmVersion =
  process.env.npm_config_user_agent?.match(/npm\/([^ ]+)/)?.[1];
assert.equal(process.version, `v${selected.runtime.selectedNode}`);
assert.equal(
  npmVersion,
  selected.runtime.selectedNpm,
  "Run through npm run check:versions.",
);
assert.equal(
  (await readFile(".nvmrc", "utf8")).trim(),
  selected.runtime.selectedNode,
);
assert.equal(manifest.engines.node, selected.runtime.hostingNodeMajor);
assert.equal(manifest.packageManager, `npm@${selected.runtime.selectedNpm}`);
assert.equal(manifest.engines.npm, selected.runtime.selectedNpm);
assert.equal(Object.keys(direct).length, selected.packages.length);
assert.deepEqual(lock.packages[""].dependencies, manifest.dependencies);
assert.deepEqual(lock.packages[""].devDependencies, manifest.devDependencies);
const packages = [];
for (const { package: name, version } of selected.packages) {
  const installed = await readJson(`node_modules/${name}/package.json`);
  assert.equal(direct[name], version);
  assert.equal(lock.packages[`node_modules/${name}`].version, version);
  assert.equal(installed.version, version);
  packages.push({
    name,
    selected: version,
    manifest: direct[name],
    locked: version,
    installed: installed.version,
  });
}
const result = {
  checkedAt: new Date().toISOString(),
  node: process.version,
  npm: npmVersion,
  nvmrc: selected.runtime.selectedNode,
  engines: manifest.engines,
  packageManager: manifest.packageManager,
  lockfileVersion: lock.lockfileVersion,
  lockSha256: createHash("sha256").update(lockBytes).digest("hex"),
  packages,
  differencesFromC: [],
};
await writeFile(
  "docs/dogrulama/faz-2-surumler.json",
  `${JSON.stringify(result, null, 2)}\n`,
);
console.log(
  `Matched ${packages.length} exact versions across C, package.json, lock and installed packages.`,
);
