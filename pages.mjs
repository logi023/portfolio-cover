import { execFileSync } from "node:child_process";
import { cpSync, rmSync, writeFileSync } from "node:fs";
const name = process.argv[2] ?? "portfolio-cover";
if (!/^[\w.-]+$/.test(name)) throw Error("저장소 이름을 확인해주세요.");
process.env.NEXT_PUBLIC_BASE_PATH = name.endsWith(".github.io")
  ? ""
  : "/" + name;
execFileSync("npm", ["run", "build"], { stdio: "inherit" });
rmSync("docs", { recursive: true, force: true });
cpSync("out", "docs", { recursive: true });
writeFileSync("docs/.nojekyll", "");
