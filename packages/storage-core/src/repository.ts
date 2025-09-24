/**
 * @fileoverview Core storage repository interface for offline health data
 * Defines the contract for cross-platform storage adapters
 */

import {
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
} from './types.js';

/**
 * Primary storage interface for offline health data management
 * 
 * This interface provides a unified API for:
 * - Clinic and FAQ data storage and retrieval
 * - Full-text search capabilities
 * - Synonym expansion for ASR integration
 * - Version management and atomic updates
 * - Performance monitoring and optimization
 * 
 * @example
 * ```typescript
 * const repo = new SqliteStorageAdapter();
 * await repo.init();
 * 
 * // Search for clinics
 * const clinics = await repo.searchClinics('hospital', 'phnom_penh');
 * 
 * // Search FAQ with term expansion
 * const terms = await repo.expandTerms('fever', 'km');
 * const faqs = await repo.searchFaq(terms.join(' '), 'km');
 * ```
 */
export interface StorageRepository {
  /**
   * Initialize the storage repository and establish database connections.
   * This method is idempotent and safe to call multiple times.
   * 
   * @param config - Optional configuration parameters
   * @throws {StorageError} When initialization fails
   */
  init(config?: StorageConfig): Promise<void>;

  /**
   * Close database connections and cleanup resources.
   * Should be called when the repository is no longer needed.
   */
  close(): Promise<void>;

  // ========================================================================
  // CLINIC DATA OPERATIONS
  // ========================================================================

  /**
   * Retrieve a specific clinic by its unique identifier.
   * 
   * @param id - Unique clinic identifier
   * @returns The clinic data or null if not found
   */
  getClinicById(id: string): Promise<Clinic | null>;

  /**
   * Search for clinics using full-text search with optional filtering.
   * Searches across clinic names (both languages) and services.
   * 
   * @param query - Search query string
   * @param region - Optional region filter
   * @param options - Search configuration options
   * @returns Array of matching clinics with relevance scoring
   */
  searchClinics(
    query: string, 
    region?: string, 
    options?: SearchOptions
  ): Promise<SearchResult<Clinic>[]>;

  /**
   * Get all clinics within a geographic bounding box.
   * Useful for map-based queries.
   * 
   * @param bounds - Geographic bounding box [minLat, minLon, maxLat, maxLon]
   * @param options - Search options including limit
   * @returns Array of clinics within the specified area
   */
  getClinicsInBounds(
    bounds: [number, number, number, number],
    options?: SearchOptions
  ): Promise<Clinic[]>;

  /**
   * Insert or update a clinic record.
   * 
   * @param clinic - Clinic data to store
   * @returns Operation result with success status
   */
  upsertClinic(clinic: Clinic): Promise<StorageResult<Clinic>>;

  // ========================================================================
  // FAQ DATA OPERATIONS  
  // ========================================================================

  /**
   * Retrieve a specific FAQ entry by its unique identifier.
   * 
   * @param id - Unique FAQ identifier
   * @returns The FAQ entry or null if not found
   */
  getFaqById(id: string): Promise<FaqEntry | null>;

  /**
   * Search FAQ entries using full-text search with language filtering.
   * Searches across topics, questions, answers, and tags.
   * 
   * @param query - Search query string
   * @param lang - Language filter ('km' or 'en')
   * @param options - Search configuration options
   * @returns Array of matching FAQ entries with relevance scoring
   */
  searchFaq(
    query: string, 
    lang: Lang, 
    options?: SearchOptions
  ): Promise<SearchResult<FaqEntry>[]>;

  /**
   * Get FAQ entries by topic and language.
   * 
   * @param topic - FAQ topic/category
   * @param lang - Language filter
   * @param options - Search options
   * @returns Array of FAQ entries for the specified topic
   */
  getFaqsByTopic(
    topic: string, 
    lang: Lang, 
    options?: SearchOptions
  ): Promise<FaqEntry[]>;

  /**
   * Insert or update a FAQ entry.
   * 
   * @param faq - FAQ data to store
   * @returns Operation result with success status
   */
  upsertFaq(faq: FaqEntry): Promise<StorageResult<FaqEntry>>;

  // ========================================================================
  // SYNONYM EXPANSION (for ASR integration)
  // ========================================================================

  /**
   * Expand search terms using synonym mappings.
   * This is particularly useful for ASR keyword matching where
   * spoken terms may have multiple written variants.
   * 
   * @param query - Original search query
   * @param lang - Language for synonym expansion
   * @returns Array of expanded terms including original and synonyms
   * 
   * @example
   * ```typescript
   * // Input: "fever"
   * // Output: ["fever", "high temperature", "hot body"]
   * const terms = await repo.expandTerms('fever', 'en');
   * ```
   */
  expandTerms(query: string, lang: Lang): Promise<string[]>;

  /**
   * Add or update synonym mappings.
   * 
   * @param synonyms - Array of synonym entries to store
   * @returns Operation result with success status
   */
  upsertSynonyms(synonyms: SynonymEntry[]): Promise<StorageResult<void>>;

  /**
   * Get all synonym variants for a canonical term.
   * 
   * @param term - Canonical term
   * @param lang - Language filter
   * @returns Array of synonym variants
   */
  getSynonymsForTerm(term: string, lang: Lang): Promise<string[]>;

  // ========================================================================
  // VERSION MANAGEMENT & ATOMIC UPDATES
  // ========================================================================

  /**
   * List all tracked resource versions.
   * 
   * @returns Array of version entries with checksums
   */
  listVersions(): Promise<VersionEntry[]>;

  /**
   * Get version information for a specific resource.
   * 
   * @param key - Resource key/path
   * @returns Version entry or null if not tracked
   */
  getVersion(key: string): Promise<VersionEntry | null>;

  /**
   * Apply a content pack with atomic update semantics.
   * The operation either succeeds completely or rolls back all changes.
   * 
   * Process:
   * 1. Verify ZIP integrity and extract to temp directory
   * 2. Validate each item's SHA256 checksum
   * 3. Perform atomic replacement using temporary filenames
   * 4. Update version metadata
   * 5. Cleanup temporary files
   * 
   * @param localZipPath - Path to content pack ZIP file
   * @returns Operation result with applied manifest
   * @throws {StorageError} If verification fails or rollback is needed
   */
  applyContentPack(localZipPath: string): Promise<StorageResult<ContentPackManifest>>;

  /**
   * Rollback a specific resource to its previous version.
   * 
   * @param key - Resource key to rollback
   * @returns Operation result with rollback details
   */
  rollback(key: string): Promise<StorageResult<VersionEntry>>;

  /**
   * Create a backup of current data state.
   * 
   * @param backupPath - Path where backup should be stored
   * @returns Operation result with backup metadata
   */
  createBackup(backupPath: string): Promise<StorageResult<VersionEntry>>;

  // ========================================================================
  // MAINTENANCE & OPTIMIZATION
  // ========================================================================

  /**
   * Perform database maintenance operations.
   * This includes:
   * - VACUUM to reclaim space
   * - ANALYZE to update query planner statistics
   * - FTS index optimization
   * - Cleanup of temporary files
   */
  vacuum(): Promise<void>;

  /**
   * Rebuild full-text search indexes.
   * Should be called after bulk data imports or if search performance degrades.
   */
  rebuildFtsIndexes(): Promise<void>;

  /**
   * Get storage statistics and health metrics.
   * 
   * @returns Object containing size, record counts, and performance data
   */
  getStorageStats(): Promise<{
    totalSize: number;
    clinicCount: number;
    faqCount: number;
    synonymCount: number;
    versionCount: number;
    lastVacuum?: number;
    ftsIndexSize?: number;
  }>;

  // ========================================================================
  // PERFORMANCE MONITORING
  // ========================================================================

  /**
   * Run performance benchmarks on key operations.
   * Tests search latency with standard queries and measures P50/P95 metrics.
   * 
   * @param iterations - Number of test iterations per operation
   * @returns Performance metrics for each tested operation
   */
  benchmark(iterations?: number): Promise<PerformanceMetrics[]>;

  /**
   * Enable or disable performance monitoring.
   * When enabled, operations will be timed and metrics collected.
   * 
   * @param enabled - Whether to enable monitoring
   */
  setPerformanceMonitoring(enabled: boolean): void;

  /**
   * Get collected performance metrics.
   * 
   * @param operation - Optional filter by operation name
   * @returns Array of performance metrics
   */
  getPerformanceMetrics(operation?: string): Promise<PerformanceMetrics[]>;
}

