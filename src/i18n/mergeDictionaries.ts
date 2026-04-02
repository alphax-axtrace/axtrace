/* ======================================================================
   src/i18n/mergeDictionaries.ts

   CHANGELOG
   ----------------------------------------------------------------------
   2026-04-01
   - ADD: deep merge utility for dictionary + tenant override composition
   - KEEP: recursive merge
   - KEEP: override wins
   - KEEP: no mutation
   - KEEP: no any
   - KEEP: arrays replaced, not merged
   ====================================================================== */

type JsonPrimitive = string | number | boolean | null;

type JsonValue = JsonPrimitive | JsonObject | JsonValue[];

type JsonObject = {
  [key: string]: JsonValue;
};

function isPlainObject(value: unknown): value is JsonObject {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value) &&
    Object.prototype.toString.call(value) === "[object Object]"
  );
}

function cloneJsonValue<T extends JsonValue>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => cloneJsonValue(item)) as T;
  }

  if (isPlainObject(value)) {
    const result: JsonObject = {};

    for (const [key, childValue] of Object.entries(value)) {
      result[key] = cloneJsonValue(childValue);
    }

    return result as T;
  }

  return value;
}

function mergeJsonObjects<TBase extends JsonObject, TOverride extends JsonObject>(
  base: TBase,
  override: TOverride
): TBase & TOverride {
  const result: JsonObject = {};

  for (const [key, value] of Object.entries(base)) {
    result[key] = cloneJsonValue(value);
  }

  for (const [key, overrideValue] of Object.entries(override)) {
    const baseValue = result[key];

    if (isPlainObject(baseValue) && isPlainObject(overrideValue)) {
      result[key] = mergeJsonObjects(baseValue, overrideValue);
      continue;
    }

    result[key] = cloneJsonValue(overrideValue);
  }

  return result as TBase & TOverride;
}

export function mergeDictionaries<
  TBase extends Record<string, unknown>,
  TOverride extends Record<string, unknown> | null | undefined
>(base: TBase, override: TOverride): TBase {
  if (!override) {
    return { ...base };
  }

  return mergeJsonObjects(
    base as unknown as JsonObject,
    override as unknown as JsonObject
  ) as TBase;
}