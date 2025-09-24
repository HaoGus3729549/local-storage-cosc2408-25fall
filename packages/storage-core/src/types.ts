/**
 * @fileoverview Core type definitions for offline health storage system
 * Provides TypeScript interfaces for clinics, FAQ entries, and version management
 */

/**
 * Supported language codes for multilingual content
 */
export type Lang = 'km' | 'en';

/**
 * Healthcare clinic information with location and service details
 */
export interface Clinic {
  /** Unique clinic identifier */
  id: string;
  /** Clinic name in Khmer language */
  name_km?: string;
  /** Clinic name in English language */
  name_en?: string;
  /** Latitude coordinate (required for mapping) */
  lat: number;
  /** Longitude coordinate (required for mapping) */
  lon: number;
  /** Comma-separated list of available services */
  services?: string;
  /** Contact phone number */
  phone?: string;
  /** Operating hours description */
  hours?: string;
  /** Geographic region or district */
  region?: string;
  /** Last update timestamp (Unix epoch) */
  updated_at: number;
}

/**
 * FAQ entry with multilingual support and categorization
 */
export interface FaqEntry {
  /** Unique FAQ identifier */
  id: string;
  /** FAQ topic or category */
  topic: string;
  /** Language code for this entry */
  lang: Lang;
  /** FAQ question text */
  question: string;
  /** FAQ answer text */
  answer: string;
  /** Comma-separated tags for categorization */
  tags?: string;
  /** Last update timestamp (Unix epoch) */
  updated_at: number;
}

/**
 * Synonym mapping for term expansion and search enhancement
 */
export interface SynonymEntry {
  /** Canonical term */
  term: string;
  /** Alternative spelling or variant */
  variant: string;
  /** Language code */
  lang: Lang;
}

/**
 * Version tracking entry for content integrity and rollback
 */
export interface VersionEntry {
  /** Resource path identifier (e.g., 'db/clinics.db') */
  key: string;
  /** Version string (e.g., '2025.09.v1') */
  version: string;
  /** SHA256 checksum for integrity verification */
  checksum: string;
  /** Last update timestamp (Unix epoch) */
  updated_at: number;
}

/**
 * Search result with relevance scoring
 */
export interface SearchResult<T> {
  /** The matched item */
  item: T;
  /** Search relevance score (0-1, higher = more relevant) */
  score?: number;
  /** Highlighted text snippets */
  highlights?: string[];
}

/**
 * Search options for customizing query behavior
 */
export interface SearchOptions {
  /** Maximum number of results to return */
  limit?: number;
  /** Offset for pagination */
  offset?: number;
  /** Minimum relevance score threshold */
  minScore?: number;
  /** Whether to include highlights in results */
  includeHighlights?: boolean;
}

/**
 * Content pack manifest for atomic updates
 */
export interface ContentPackManifest {
  /** Content pack identifier */
  pack: string;
  /** List of resources in this pack */
  items: ContentPackItem[];
  /** Pack creation timestamp */
  created_at: number;
  /** Optional description */
  description?: string;
}

/**
 * Individual item within a content pack
 */
export interface ContentPackItem {
  /** Resource key/path */
  key: string;
  /** Resource version */
  version: string;
  /** SHA256 checksum */
  sha256: string;
  /** File size in bytes */
  size?: number;
}

/**
 * Storage operation result with success/error information
 */
export interface StorageResult<T = void> {
  /** Whether the operation succeeded */
  success: boolean;
  /** Result data (if successful) */
  data?: T;
  /** Error message (if failed) */
  error?: string;
  /** Additional error details */
  details?: Record<string, any>;
}

/**
 * Performance metrics for benchmarking
 */
export interface PerformanceMetrics {
  /** Operation name */
  operation: string;
  /** P50 latency in milliseconds */
  p50: number;
  /** P95 latency in milliseconds */
  p95: number;
  /** Total operations measured */
  samples: number;
  /** Timestamp of measurement */
  timestamp: number;
}

/**
 * Storage configuration options
 */
export interface StorageConfig {
  /** Database file path or connection string */
  dbPath?: string;
  /** Enable debug logging */
  debug?: boolean;
  /** Maximum cache size in MB */
  maxCacheSize?: number;
  /** FTS tokenizer configuration */
  ftsTokenizer?: string;
  /** Custom synonym expansion rules */
  customSynonyms?: SynonymEntry[];
}

/**
 * Error codes for consistent error handling across adapters
 */
export enum StorageErrorCode {
  /** Generic initialization error */
  INIT_FAILED = 'INIT_FAILED',
  /** Database connection error */
  DB_CONNECTION_ERROR = 'DB_CONNECTION_ERROR',
  /** Item not found */
  NOT_FOUND = 'NOT_FOUND',
  /** Invalid input parameters */
  INVALID_INPUT = 'INVALID_INPUT',
  /** Content pack verification failed */
  PACK_VERIFICATION_FAILED = 'PACK_VERIFICATION_FAILED',
  /** Checksum mismatch */
  CHECKSUM_MISMATCH = 'CHECKSUM_MISMATCH',
  /** Rollback operation failed */
  ROLLBACK_FAILED = 'ROLLBACK_FAILED',
  /** Search operation failed */
  SEARCH_FAILED = 'SEARCH_FAILED',
  /** Insufficient storage space */
  INSUFFICIENT_SPACE = 'INSUFFICIENT_SPACE',
  /** Operation timeout */
  TIMEOUT = 'TIMEOUT'
}

/**
 * Custom error class for storage operations
 */
export class StorageError extends Error {
  constructor(
    public code: StorageErrorCode,
    message: string,
    public details?: Record<string, any>
  ) {
    super(message);
    this.name = 'StorageError';
  }
}

