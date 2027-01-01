// What the tools that log on Start's cards accept, shared by the checks and the schemas.

/** The most glasses of water of a day, 10 litres; more is a mistake. */
export const MAX_GLASSES = 40;
/** The longest id of an entry. */
export const MAX_ENTRY_ID_LENGTH = 64;
/** The entries delete_day_entry can take back. */
export const DELETABLE_ENTRIES = ['caffeine', 'sauna', 'stress', 'sleep', 'activity', 'alcohol', 'contacts', 'sunscreen', 'smoking'] as const;
/** The most drinks of one kind in one call; more is a mistake. */
export const MAX_DRINKS_AT_ONCE = 12;
/** The most days one call reads. */
export const MAX_LOG_DAYS = 31;
