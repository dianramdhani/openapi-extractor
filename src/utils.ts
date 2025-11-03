/**
 * Rekursif mencari semua $ref di dalam schemas
 * dan menambahkannya ke daftar `usedSchemas`.
 */
export function collectSchemas(openapi: any, usedSchemas: Set<string>) {
  let foundNew = true;
  while (foundNew) {
    foundNew = false;

    for (const name of Array.from(usedSchemas)) {
      const schema = openapi.components?.schemas?.[name];
      if (!schema) continue;

      for (const ref of findRefs(schema)) {
        const refName = ref.split("/").pop();
        if (refName && !usedSchemas.has(refName)) {
          usedSchemas.add(refName);
          foundNew = true;
        }
      }
    }
  }
}

/**
 * Cari semua $ref secara rekursif dalam object.
 */
function findRefs(obj: any): string[] {
  if (!obj || typeof obj !== "object") return [];
  const refs: string[] = [];

  for (const [key, val] of Object.entries(obj)) {
    if (key === "$ref" && typeof val === "string") {
      refs.push(val);
    } else if (typeof val === "object") {
      refs.push(...findRefs(val));
    }
  }
  return refs;
}
