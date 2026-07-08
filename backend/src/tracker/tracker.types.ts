export const ENTRY_TYPES = ['film', 'episode'] as const;

export type EntryType = (typeof ENTRY_TYPES)[number];
