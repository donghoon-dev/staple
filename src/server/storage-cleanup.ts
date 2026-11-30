/**
 * Recursive storage listing & chunked deletion helpers for removing all private user photos
 * under `<user_id>/...` before account deletion (ADR 0015). Purely parameterized so unit tests
 * can exercise nested folders, pagination, and deduplication without touching Supabase.
 */

export interface StorageListEntry {
  name: string;
  /** Folders returned by Supabase Storage `list()` have `id: null`; files have a string UUID. */
  id: string | null;
}

export type StorageListFn = (
  prefix: string,
  options: { limit: number; offset: number },
) => Promise<{ data: StorageListEntry[] | null; error: { message: string } | null }>;

export type StorageRemoveFn = (
  paths: string[],
) => Promise<{ error: { message: string } | null }>;

const PAGE_SIZE = 100;
const REMOVE_CHUNK_SIZE = 100;
const MAX_DEPTH = 4;

/** Walk `<rootPrefix>` recursively and return every object key (files only, not folders). */
export async function collectStoragePaths(
  list: StorageListFn,
  rootPrefix: string,
  depth = 0,
): Promise<string[]> {
  if (depth > MAX_DEPTH) return [];
  const files: string[] = [];
  let offset = 0;

  while (true) {
    const { data, error } = await list(rootPrefix, { limit: PAGE_SIZE, offset });
    if (error) throw new Error(`storage list (${rootPrefix}): ${error.message}`);
    const entries = data ?? [];
    for (const entry of entries) {
      if (!entry.name || entry.name === ".emptyFolderPlaceholder") continue;
      const fullPath = `${rootPrefix}/${entry.name}`;
      if (entry.id === null) {
        const nested = await collectStoragePaths(list, fullPath, depth + 1);
        files.push(...nested);
      } else {
        files.push(fullPath);
      }
    }
    if (entries.length < PAGE_SIZE) break;
    offset += PAGE_SIZE;
  }

  return files;
}

/** Deduplicate and delete storage paths in chunks of 100. */
export async function removeStoragePaths(
  remove: StorageRemoveFn,
  paths: readonly string[],
): Promise<number> {
  const unique = [...new Set(paths.map((p) => p.trim()).filter(Boolean))];
  for (let i = 0; i < unique.length; i += REMOVE_CHUNK_SIZE) {
    const chunk = unique.slice(i, i + REMOVE_CHUNK_SIZE);
    const { error } = await remove(chunk);
    if (error) throw new Error(`storage remove: ${error.message}`);
  }
  return unique.length;
}
