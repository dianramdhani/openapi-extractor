import { cloneDeep } from "lodash-es";
import { collectSchemas } from "./utils";

/**
 * Filter OpenAPI spec berdasarkan tag tertentu
 * dan hanya menyertakan schema + requestBody yang digunakan.
 */
export function extractByTag(openapi: any, tagName: string) {
  const result = cloneDeep(openapi);
  result.paths = {};
  result.components = {
    ...result.components,
    schemas: {},
    requestBodies: {},
  };

  const usedSchemas = new Set<string>();
  const usedReqBodies = new Set<string>();

  // --- Filter paths by tag ---
  for (const [pathKey, pathItem] of Object.entries(openapi.paths || {})) {
    const selectedOps: Record<string, any> = {};

    for (const [method, operation] of Object.entries(pathItem as any)) {
      if ((operation as any).tags?.includes(tagName)) {
        selectedOps[method] = operation;
      }
    }

    if (Object.keys(selectedOps).length > 0) {
      result.paths[pathKey] = selectedOps;
    }
  }

  // --- Collect used schemas & request bodies ---
  for (const pathItem of Object.values(result.paths)) {
    for (const operation of Object.values(pathItem as any)) {
      // Responses
      for (const response of Object.values(operation.responses || {})) {
        for (const content of Object.values(response?.content || {})) {
          const ref = (content as any).schema?.$ref;
          if (ref) usedSchemas.add(ref.split("/").pop()!);
        }
      }

      // Request bodies
      const req = operation.requestBody;
      if (!req) continue;

      // Case 1: requestBody pakai $ref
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

      // Case 2: inline schema
      if (req.content) {
        for (const content of Object.values(req.content)) {
          const ref = (content as any).schema?.$ref;
          if (ref) usedSchemas.add(ref.split("/").pop()!);
        }
      }
    }
  }

  // --- Resolve nested schemas secara rekursif ---
  collectSchemas(openapi, usedSchemas);

  // --- Build components hasil filter ---
  const schemas = openapi.components?.schemas || {};
  const reqBodies = openapi.components?.requestBodies || {};

  result.components.schemas = Object.fromEntries(
    Object.entries(schemas).filter(([key]) => usedSchemas.has(key))
  );

  result.components.requestBodies = Object.fromEntries(
    Object.entries(reqBodies).filter(([key]) => usedReqBodies.has(key))
  );

  // --- Keep only tag yang diambil ---
  result.tags = (openapi.tags || []).filter((t: any) => t.name === tagName);

  return result;
}
