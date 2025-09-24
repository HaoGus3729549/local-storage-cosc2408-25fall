/**
 * @fileoverview Node.js mock adapter exports
 * Main entry point for the SQLite-based storage adapter
 */

export { NodeMockAdapter } from './adapter.js';

// Re-export core types for convenience
export type {
  StorageRepository,
  Clinic,
  FaqEntry,
  VersionEntry,
  SynonymEntry,
  SearchResult,
  SearchOptions,
  ContentPackManifest,
  StorageResult,
  PerformanceMetrics,
  StorageConfig,
  Lang
} from '@health-storage/core';

export {
  StorageError,
  StorageErrorCode,
  DEFAULT_CONFIG,
  DEFAULT_SEARCH_OPTIONS
} from '@health-storage/core';

