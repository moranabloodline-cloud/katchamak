// Bound incoming JSON per request. Stored libraries span independent objects.
export const libraryRequestLimitMiB = 32;
export const libraryRequestLimit = libraryRequestLimitMiB * 1024 * 1024;
