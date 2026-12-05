// Bound decoded JSON because the Sites Worker still reads the library snapshot in memory.
export const librarySaveLimitMiB = 32;
export const librarySaveLimit = librarySaveLimitMiB * 1024 * 1024;
