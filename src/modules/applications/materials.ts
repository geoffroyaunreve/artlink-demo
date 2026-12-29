import { detectMaterialType } from "./reuse";

// Only these two fields ever cross the boundary between the file picker and the database.
export function materialRecord({ name, size }: Pick<File, "name" | "size">, itemId?: string) {
  if (!name.trim() || Array.from(name).length > 255 || !Number.isSafeInteger(size) || size < 1) {
    throw new Error("invalid-file");
  }
  const category = detectMaterialType(name, itemId);
  return { name, size, category, reusable: Boolean(category) };
}
