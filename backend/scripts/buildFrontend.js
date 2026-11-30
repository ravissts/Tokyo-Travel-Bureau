const { spawnSync } = require("node:child_process");
const { cpSync, existsSync, mkdtempSync, rmSync } = require("node:fs");
const { tmpdir } = require("node:os");
const path = require("node:path");

const frontend = path.resolve(__dirname, "../../frontend");
if (!existsSync(path.join(frontend, "package-lock.json"))) {
  console.log("Frontend source is unavailable. Installing the API only.");
  process.exit(0);
}

const workspace = mkdtempSync(path.join(tmpdir(), "tokio-frontend-"));
try {
  for (const entry of ["package.json", "package-lock.json", "index.html", "vite.config.js", "src", "public"]) {
    cpSync(path.join(frontend, entry), path.join(workspace, entry), { recursive: true });
  }
  for (const args of [
    ["ci", "--include=dev", "--no-audit", "--no-fund"],
    ["run", "build", "--", "--outDir", path.resolve(__dirname, "../dist"), "--emptyOutDir"],
  ]) {
    const result = spawnSync(process.execPath, [process.env.npm_execpath, ...args], {
      cwd: workspace,
      stdio: "inherit",
    });
    if (result.error) throw result.error;
    if (result.status !== 0) {
      process.exitCode = result.status ?? 1;
      break;
    }
  }
} finally {
  rmSync(workspace, { recursive: true, force: true });
}
