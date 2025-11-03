import fs from "fs";
import path from "path";
import { Command } from "commander";
import yaml from "js-yaml";
import swagger2openapi from "swagger2openapi";
import { extractByTag } from "./extractByTag";

// --- CLI SETUP ---
const program = new Command();
program
  .requiredOption("-i, --input <file>", "Path to Swagger 2.0 JSON file")
  .requiredOption("-t, --tag <tagName>", "Tag name to extract")
  .option(
    "-v, --target-version <version>",
    "Target OpenAPI version (3.0.3 or 3.1.0)",
    "3.0.3"
  );

program.parse(process.argv);
const { input, tag, targetVersion } = program.opts();

// --- HELPER: Sanitize $ref agar tidak ada karakter aneh ---
function sanitizeRefs(obj: any): any {
  if (!obj || typeof obj !== "object") return obj;
  if (Array.isArray(obj)) return obj.map(sanitizeRefs);

  const clean: any = {};
  for (const [key, val] of Object.entries(obj)) {
    if (key === "$ref" && typeof val === "string") {
      clean[key] = val.replace(/[«»<>]/g, "_");
    } else {
      clean[key] = sanitizeRefs(val);
    }
  }
  return clean;
}

// --- MAIN EXECUTION ---
(async () => {
  try {
    const absPath = path.resolve(input);
    console.log(`📄 Loading Swagger file: ${absPath}`);

    const rawData = JSON.parse(fs.readFileSync(absPath, "utf8"));
    const sanitized = sanitizeRefs(rawData);

    console.log("🔄 Converting to OpenAPI...");
    const { openapi } = await swagger2openapi.convertObj(sanitized, {
      patch: true,
      warnOnly: true,
    });

    // Force version override
    openapi.openapi = targetVersion;

    console.log(`🎯 Extracting tag: ${tag}`);
    const filtered = extractByTag(openapi, tag);

    const outputYaml = yaml.dump(filtered, { lineWidth: -1 });
    const outPath = path.join(process.cwd(), `output-${tag}.yaml`);

    fs.writeFileSync(outPath, outputYaml, "utf8");
    console.log(`✅ Done! Saved to ${outPath}`);
  } catch (err) {
    console.error("❌ Error:", (err as Error).message);
    process.exit(1);
  }
})();
