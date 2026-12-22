/**
 * Shared TanStack Query keys. Published and owner reads never share a key,
 * so cached drafts cannot leak across auth state.
 */
function createEntityKeys<
  Entity extends string,
  Filter extends Record<string, string>,
>(entity: Entity) {
  const published = [entity, "published"] as const;
  const owner = (ownerId: string) => [entity, "owner", ownerId] as const;

  return {
    all: [entity] as const,
    published: {
      all: published,
      list: (filter: Partial<Filter> = {}) =>
        [...published, "list", filter] as const,
      detail: (slug: string) => [...published, "detail", slug] as const,
    },
    owner: {
      all: owner,
      list: (ownerId: string) => [...owner(ownerId), "list"] as const,
      detail: (ownerId: string, id: string) =>
        [...owner(ownerId), "detail", id] as const,
    },
  };
}

export const noteKeys = createEntityKeys<"notes", { folderId: string }>(
  "notes"
);
export const folderKeys = createEntityKeys<"folders", { parentId: string }>(
  "folders"
);
