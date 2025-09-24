/**
 * @fileoverview Core storage module exports
 * Main entry point for the offline health storage system
 */

// Type definitions
export type { 
  Lang,
  Clinic,
  FaqEntry,
  SynonymEntry,
  VersionEntry,
  SearchResult,
  SearchOptions,
  ContentPackManifest,
  ContentPackItem,
  StorageResult,
  PerformanceMetrics,
  StorageConfig
} from './types.js';

// Error handling
export { 
  StorageErrorCode,
  StorageError 
} from './types.js';

// Core interface
export type { StorageRepository } from './repository.js';

// Import types for default configs
import type { StorageConfig, SearchOptions, SynonymEntry } from './types.js';

/**
 * Version information for the core storage package
 */
export const VERSION = '1.0.0';

/**
 * Default configuration values
 */
export const DEFAULT_CONFIG: Required<StorageConfig> = {
  dbPath: ':memory:',
  debug: false,
  maxCacheSize: 50, // MB
  ftsTokenizer: 'unicode61',
  customSynonyms: [] as SynonymEntry[]
};

/**
 * Default search options
 */
export const DEFAULT_SEARCH_OPTIONS: Required<SearchOptions> = {
  limit: 20,
  offset: 0,
  minScore: 0.1,
  includeHighlights: false
};

