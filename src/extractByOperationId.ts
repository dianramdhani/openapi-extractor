import { cloneDeep } from "lodash-es";
import { collectSchemas } from "./utils";

/**
 * Filter OpenAPI spec berdasarkan operationId tertentu.
 * Hasil hanya berisi satu endpoint (method + path) yang cocok.
 */
export function extractByOperationId(openapi: any, operationId: string) {
  const result = cloneDeep(openapi);
  result.paths = {};
  result.components = {
    ...result.components,
    schemas: {},
    requestBodies: {},
  };

  const usedSchemas = new Set<string>();
  const usedReqBodies = new Set<string>();

  // --- Cari operation berdasarkan operationId ---
  for (const [pathKey, pathItem] of Object.entries(openapi.paths || {})) {
    for (const [method, operation] of Object.entries(pathItem as any)) {
      if ((operation as any).operationId === operationId) {
        result.paths[pathKey] = { [method]: operation };
      }
    }
  }

  if (!Object.keys(result.paths).length) {
    throw new Error(`OperationId '${operationId}' not found.`);
  }

  // --- Collect used schemas dan request bodies ---
  for (const path of Object.values(result.paths)) {
    for (const op of Object.values(path as any)) {
      // Responses
      for (const resp of Object.values(op.responses || {})) {
        for (const content of Object.values(resp?.content || {})) {
          const ref = (content as any).schema?.$ref;
          if (ref) usedSchemas.add(ref.split("/").pop()!);
        }
      }

      // Request body
      const req = op.requestBody;
      if (!req) continue;

      if (req.$ref) {
        const refName = req.$ref.split("/").pop()!;
        usedReqBodies.add(refName);

        const refBody = openapi.components?.requestBodies?.[refName];
        if (refBody?.content) {
          for (const content of Object.values(refBody.content)) {
            const ref = (content as any).schema?.$ref;
            if (ref) usedSchemas.add(ref.split("/").pop()!);
          }
        }
      }

      if (req.content) {
        for (const content of Object.values(req.content)) {
          const ref = (content as any).schema?.$ref;
          if (ref) usedSchemas.add(ref.split("/").pop()!);
        }
      }
    }
  }

  // --- Resolve nested schemas ---
  collectSchemas(openapi, usedSchemas);

  // --- Bangun ulang components yang terpakai ---
  const schemas = openapi.components?.schemas || {};
  const reqBodies = openapi.components?.requestBodies || {};

  result.components.schemas = Object.fromEntries(
    Object.entries(schemas).filter(([k]) => usedSchemas.has(k))
  );

  result.components.requestBodies = Object.fromEntries(
    Object.entries(reqBodies).filter(([k]) => usedReqBodies.has(k))
  );

  // --- Filter tags agar hanya yang relevan ---
  const allOps = Object.values(result.paths).flatMap((p: any) =>
    Object.values(p)
  );
  const usedTags = new Set(
    allOps.flatMap((op: any) => op.tags || []).filter(Boolean)
  );
  result.tags = (openapi.tags || []).filter((t: any) => usedTags.has(t.name));

  return result;
}
