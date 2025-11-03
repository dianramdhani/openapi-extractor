import fs from "fs";
import path from "path";
import { Command } from "commander";
import yaml from "js-yaml";
import swagger2openapi from "swagger2openapi";
import { extractByTag } from "./extractByTag";
import { extractByOperationId } from "./extractByOperationId"; 

const program = new Command();
program
  .requiredOption("-i, --input <file>", "Path to Swagger 2.0 JSON file")
  .option("-t, --tag <tagName>", "Tag name to extract")
  .option("-o, --operation-id <operationId>", "Operation ID to extract")
  .option(
    "-v, --target-version <version>",
    "Target OpenAPI version (3.0.3 or 3.1.0)",
    "3.0.3"
  );

program.parse(process.argv);
const { input, tag, operationId, targetVersion } = program.opts();

if (!tag && !operationId) {
  console.error("❌ You must provide either --tag or --operation-id");
  process.exit(1);
}

function sanitizeRefs(obj: any): any {
  if (!obj || typeof obj !== "object") return obj;
  if (Array.isArray(obj)) return obj.map(sanitizeRefs);
  const clean: any = {};
  for (const [key, val] of Object.entries(obj)) {
    clean[key] =
      key === "$ref" && typeof val === "string"
        ? val.replace(/[«»<>]/g, "_")
        : sanitizeRefs(val);
  }
  return clean;
}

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

    openapi.openapi = targetVersion;

    const filtered = tag
      ? extractByTag(openapi, tag)
      : extractByOperationId(openapi, operationId);

    const outName = tag ? tag : operationId;
    const outPath = path.join(process.cwd(), `output-${outName}.yaml`);
    fs.writeFileSync(outPath, yaml.dump(filtered, { lineWidth: -1 }), "utf8");

    console.log(`✅ Done! Saved to ${outPath}`);
  } catch (err) {
    console.error("❌ Error:", (err as Error).message);
    process.exit(1);
  }
})();
