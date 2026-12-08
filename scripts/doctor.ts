/**
 * Check that the Deadbolt CLI answers and that search matching behaves.
 * Run: bun scripts/doctor.ts [path-to-deadbolt]
 * Exits non-zero on the first failure. Never prints secret values.
 */
import { spawn } from "child_process";
import { metadataText } from "../src/deadbolt";
import { matchSource } from "../src/match";

const bin = process.argv[2] ?? "deadbolt";
const TIMEOUT_MS = 5000;

/** Run a deadbolt command with a timeout so a wedged agent fails fast. */
function run(args: string[]): Promise<string> {
  return new Promise((resolve, reject) => {
    const child = spawn(bin, args, { stdio: ["ignore", "pipe", "pipe"] });
    const timer = setTimeout(
      () =>
        reject(
          new Error(
            `${bin} ${args.join(" ")} produced no answer in ${TIMEOUT_MS / 1000}s — the CLI or agent is wedged; restart the Deadbolt app/agent`,
          ),
        ),
      TIMEOUT_MS,
    );
    const out: Buffer[] = [];
    child.stdout.on("data", (chunk: Buffer) => out.push(chunk));
    child.on("error", (err) => {
      clearTimeout(timer);
      reject(err);
    });
    child.on("close", (code) => {
      clearTimeout(timer);
      if (code === 0) resolve(out.join(""));
      else reject(new Error(`${bin} ${args.join(" ")} exited ${code}`));
    });
  });
}

let failures = 0;

function check(name: string, ok: boolean, detail?: string) {
  if (ok) {
    console.log(`ok   ${name}`);
  } else {
    failures++;
    console.log(`FAIL ${name}${detail ? `: ${detail}` : ""}`);
  }
}

function assertEqual(actual: unknown, expected: unknown, name: string) {
  check(
    name,
    actual === expected,
    `got ${String(actual)} want ${String(expected)}`,
  );
}

async function main() {
  // 1. The CLI answers at all — the reported "search hangs" symptom.
  const t0 = Date.now();
  await run(["whoami"]);
  console.log(`ok   whoami answers (${Date.now() - t0}ms)`);

  // 2. Item listing works; parsed the same way the extension does it.
  const t1 = Date.now();
  const ls = await run(["ls"]);
  const items = ls
    .split("\n")
    .filter((line) => line.trim())
    .map((line) => {
      const [id, label, extra] = line.split("\t");
      return { id, label, extra: extra?.length ? extra : undefined };
    });
  console.log(`ok   ls lists ${items.length} items (${Date.now() - t1}ms)`);

  // 3. Metadata enrichment answers per item (one `show` per item is what
  //    loadVault does; a hanging item here is a load-time hang).
  const first = items[0];
  if (first) {
    const t2 = Date.now();
    const meta = await metadataText(bin, first, false);
    check(
      "metadataText answers",
      true,
      `(${Date.now() - t2}ms, ${meta.length} chars)`,
    );
  }

  // 4. Pure matching logic.
  const item = {
    id: "6c86",
    label: "Sherlock Baker Street",
    extra: undefined,
  };
  const meta = "github.com/work";
  assertEqual(
    matchSource(item, meta, "baker street"),
    "visible",
    "word-order-insensitive match",
  );
  assertEqual(
    matchSource(item, "", "baker street"),
    "visible",
    "no-metadata match",
  );
  assertEqual(
    matchSource(item, meta, "github"),
    "details",
    "metadata-only match flags details",
  );
  assertEqual(
    matchSource(item, meta, ""),
    "visible",
    "empty query matches all",
  );
  assertEqual(matchSource(item, meta, "zzz"), null, "no match returns null");
  assertEqual(
    matchSource(item, meta, "6c86"),
    "visible",
    "id-only match hits visible text",
  );

  if (failures > 0) {
    console.log(`doctor: ${failures} failure(s)`);
    process.exit(1);
  }
  console.log("doctor passed");
}

main().catch((err) => {
  console.log(`FAIL ${err instanceof Error ? err.message : err}`);
  process.exit(1);
});
