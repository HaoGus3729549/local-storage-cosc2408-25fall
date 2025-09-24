/**
 * @fileoverview Node.js Mock adapter implementation for offline health storage
 * Provides an in-memory implementation for testing and demonstration
 */

import { readFileSync, existsSync, mkdirSync, writeFileSync } from 'fs';
import { join, dirname } from 'path';
import { createHash } from 'crypto';
import {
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
  StorageError,
  StorageErrorCode,
  Lang,
  DEFAULT_CONFIG,
  DEFAULT_SEARCH_OPTIONS
} from '@health-storage/core';

/**
 * In-memory mock implementation of StorageRepository
 * Provides full functionality without external database dependencies
 */
export class NodeMockAdapter implements StorageRepository {
  private clinics = new Map<string, Clinic>();
  private faqs = new Map<string, FaqEntry>();
  private synonyms = new Map<string, SynonymEntry[]>();
  private versions = new Map<string, VersionEntry>();
  private config: Required<StorageConfig> = DEFAULT_CONFIG;
  private performanceMonitoring = false;
  private performanceMetrics: PerformanceMetrics[] = [];
  private initialized = false;

  /**
   * Initialize the mock adapter
   */
  async init(config?: StorageConfig): Promise<void> {
    try {
      this.config = { ...DEFAULT_CONFIG, ...config };
      
      // Initialize version metadata
      this.versions.set('db/schema.db', {
        key: 'db/schema.db',
        version: '2025.09.v1',
        checksum: 'initial',
        updated_at: Math.floor(Date.now() / 1000)
      });

      this.initialized = true;
      
      // Add some initial synonyms
      const initialSynonyms: SynonymEntry[] = [
        { term: 'fever', variant: 'high temperature', lang: 'en' },
        { term: 'fever', variant: 'hot body', lang: 'en' },
        { term: 'headache', variant: 'head pain', lang: 'en' },
        { term: 'stomach', variant: 'belly', lang: 'en' },
        { term: 'គ្រុនក្តៅ', variant: 'ក្តៅខ្លួន', lang: 'km' },
        { term: 'ឈឺក្បាល', variant: 'ក្បាលឈឺ', lang: 'km' }
      ];
      
      await this.upsertSynonyms(initialSynonyms);

      if (this.config.debug) {
        console.log('[NodeMockAdapter] Initialized successfully');
      }
    } catch (error) {
      throw new StorageError(
        StorageErrorCode.INIT_FAILED,
        `Failed to initialize adapter: ${error instanceof Error ? error.message : 'Unknown error'}`,
        { config, error }
      );
    }
  }

  /**
   * Close the adapter
   */
  async close(): Promise<void> {
    this.initialized = false;
  }

  private ensureInitialized(): void {
    if (!this.initialized) {
      throw new StorageError(StorageErrorCode.DB_CONNECTION_ERROR, 'Adapter not initialized');
    }
  }

  // ========================================================================
  // CLINIC OPERATIONS
  // ========================================================================

  async getClinicById(id: string): Promise<Clinic | null> {
    this.ensureInitialized();
    const start = this.performanceMonitoring ? Date.now() : 0;
    
    const clinic = this.clinics.get(id) || null;
    this.recordMetrics('getClinicById', start);
    return clinic;
  }

  async searchClinics(
    query: string, 
    region?: string, 
    options: SearchOptions = {}
  ): Promise<SearchResult<Clinic>[]> {
    this.ensureInitialized();
    const opts = { ...DEFAULT_SEARCH_OPTIONS, ...options };
    const start = this.performanceMonitoring ? Date.now() : 0;

    try {
      const queryTerms = query.toLowerCase().split(/\s+/).filter(Boolean);
      const results: SearchResult<Clinic>[] = [];

      for (const clinic of this.clinics.values()) {
        // Region filter
        if (region && clinic.region !== region) continue;

        // Calculate relevance score
        let score = 0;
        const searchableText = [
          clinic.name_en || '',
          clinic.name_km || '',
          clinic.services || ''
        ].join(' ').toLowerCase();

        for (const term of queryTerms) {
          if (searchableText.includes(term)) {
            score += 1;
          }
        }

        if (score > 0) {
          const highlights = opts.includeHighlights ? 
            this.generateHighlights(searchableText, queryTerms) : undefined;

          results.push({
            item: clinic,
            score: score / queryTerms.length,
            highlights
          });
        }
      }

      // Sort by relevance and apply pagination
      results.sort((a, b) => (b.score || 0) - (a.score || 0));
      const paginatedResults = results.slice(opts.offset, opts.offset + opts.limit);

      this.recordMetrics('searchClinics', start);
      return paginatedResults;
    } catch (error) {
      throw new StorageError(
        StorageErrorCode.SEARCH_FAILED,
        `Failed to search clinics: ${error instanceof Error ? error.message : 'Unknown error'}`,
        { query, region, options, error }
      );
    }
  }

  async getClinicsInBounds(
    bounds: [number, number, number, number],
    options: SearchOptions = {}
  ): Promise<Clinic[]> {
    this.ensureInitialized();
    const opts = { ...DEFAULT_SEARCH_OPTIONS, ...options };
    const [minLat, minLon, maxLat, maxLon] = bounds;
    const start = this.performanceMonitoring ? Date.now() : 0;

    const results: Clinic[] = [];
    for (const clinic of this.clinics.values()) {
      if (clinic.lat >= minLat && clinic.lat <= maxLat &&
          clinic.lon >= minLon && clinic.lon <= maxLon) {
        results.push(clinic);
      }
    }

    // Sort by updated_at and apply pagination
    results.sort((a, b) => b.updated_at - a.updated_at);
    const paginatedResults = results.slice(opts.offset, opts.offset + opts.limit);

    this.recordMetrics('getClinicsInBounds', start);
    return paginatedResults;
  }

  async upsertClinic(clinic: Clinic): Promise<StorageResult<Clinic>> {
    this.ensureInitialized();
    const start = this.performanceMonitoring ? Date.now() : 0;

    try {
      const now = Math.floor(Date.now() / 1000);
      const clinicWithTimestamp = { ...clinic, updated_at: now };
      
      this.clinics.set(clinic.id, clinicWithTimestamp);
      
      this.recordMetrics('upsertClinic', start);
      return { success: true, data: clinicWithTimestamp };
    } catch (error) {
      return {
        success: false,
        error: `Failed to upsert clinic: ${error instanceof Error ? error.message : 'Unknown error'}`,
        details: { clinic, error }
      };
    }
  }

  // ========================================================================
  // FAQ OPERATIONS
  // ========================================================================

  async getFaqById(id: string): Promise<FaqEntry | null> {
    this.ensureInitialized();
    const start = this.performanceMonitoring ? Date.now() : 0;
    
    const faq = this.faqs.get(id) || null;
    this.recordMetrics('getFaqById', start);
    return faq;
  }

  async searchFaq(
    query: string, 
    lang: Lang, 
    options: SearchOptions = {}
  ): Promise<SearchResult<FaqEntry>[]> {
    this.ensureInitialized();
    const opts = { ...DEFAULT_SEARCH_OPTIONS, ...options };
    const start = this.performanceMonitoring ? Date.now() : 0;

    try {
      const queryTerms = query.toLowerCase().split(/\s+/).filter(Boolean);
      const results: SearchResult<FaqEntry>[] = [];

      for (const faq of this.faqs.values()) {
        // Language filter
        if (faq.lang !== lang) continue;

        // Calculate relevance score
        let score = 0;
        const searchableText = [
          faq.topic,
          faq.question,
          faq.answer,
          faq.tags || ''
        ].join(' ').toLowerCase();

        for (const term of queryTerms) {
          if (searchableText.includes(term)) {
            score += 1;
          }
        }

        if (score > 0) {
          const highlights = opts.includeHighlights ? 
            this.generateHighlights(searchableText, queryTerms) : undefined;

          results.push({
            item: faq,
            score: score / queryTerms.length,
            highlights
          });
        }
      }

      // Sort by relevance and apply pagination
      results.sort((a, b) => (b.score || 0) - (a.score || 0));
      const paginatedResults = results.slice(opts.offset, opts.offset + opts.limit);

      this.recordMetrics('searchFaq', start);
      return paginatedResults;
    } catch (error) {
      throw new StorageError(
        StorageErrorCode.SEARCH_FAILED,
        `Failed to search FAQ: ${error instanceof Error ? error.message : 'Unknown error'}`,
        { query, lang, options, error }
      );
    }
  }

  async getFaqsByTopic(
    topic: string, 
    lang: Lang, 
    options: SearchOptions = {}
  ): Promise<FaqEntry[]> {
    this.ensureInitialized();
    const opts = { ...DEFAULT_SEARCH_OPTIONS, ...options };
    const start = this.performanceMonitoring ? Date.now() : 0;

    const results: FaqEntry[] = [];
    for (const faq of this.faqs.values()) {
      if (faq.topic === topic && faq.lang === lang) {
        results.push(faq);
      }
    }

    // Sort by updated_at and apply pagination
    results.sort((a, b) => b.updated_at - a.updated_at);
    const paginatedResults = results.slice(opts.offset, opts.offset + opts.limit);

    this.recordMetrics('getFaqsByTopic', start);
    return paginatedResults;
  }

  async upsertFaq(faq: FaqEntry): Promise<StorageResult<FaqEntry>> {
    this.ensureInitialized();
    const start = this.performanceMonitoring ? Date.now() : 0;

    try {
      const now = Math.floor(Date.now() / 1000);
      const faqWithTimestamp = { ...faq, updated_at: now };
      
      this.faqs.set(faq.id, faqWithTimestamp);
      
      this.recordMetrics('upsertFaq', start);
      return { success: true, data: faqWithTimestamp };
    } catch (error) {
      return {
        success: false,
        error: `Failed to upsert FAQ: ${error instanceof Error ? error.message : 'Unknown error'}`,
        details: { faq, error }
      };
    }
  }

  // ========================================================================
  // SYNONYM OPERATIONS
  // ========================================================================

  async expandTerms(query: string, lang: Lang): Promise<string[]> {
    this.ensureInitialized();
    const start = this.performanceMonitoring ? Date.now() : 0;
    
    try {
      const terms = query.toLowerCase().split(/\s+/).filter(Boolean);
      const expandedTerms = new Set(terms);

      // For each term, find synonyms
      for (const term of terms) {
        const langSynonyms = this.synonyms.get(`${lang}:${term}`) || [];
        langSynonyms.forEach(syn => {
          if (syn.term === term) {
            expandedTerms.add(syn.variant);
          } else if (syn.variant === term) {
            expandedTerms.add(syn.term);
          }
        });
      }

      const result = Array.from(expandedTerms);
      this.recordMetrics('expandTerms', start);
      return result;
    } catch (error) {
      throw new StorageError(
        StorageErrorCode.SEARCH_FAILED,
        `Failed to expand terms: ${error instanceof Error ? error.message : 'Unknown error'}`,
        { query, lang, error }
      );
    }
  }

  async upsertSynonyms(synonyms: SynonymEntry[]): Promise<StorageResult<void>> {
    this.ensureInitialized();
    const start = this.performanceMonitoring ? Date.now() : 0;

    try {
      for (const synonym of synonyms) {
        const key = `${synonym.lang}:${synonym.term}`;
        const existing = this.synonyms.get(key) || [];
        
        // Check if this variant already exists
        const variantExists = existing.some(s => s.variant === synonym.variant);
        if (!variantExists) {
          existing.push(synonym);
          this.synonyms.set(key, existing);
        }
      }

      this.recordMetrics('upsertSynonyms', start);
      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: `Failed to upsert synonyms: ${error instanceof Error ? error.message : 'Unknown error'}`,
        details: { synonyms, error }
      };
    }
  }

  async getSynonymsForTerm(term: string, lang: Lang): Promise<string[]> {
    this.ensureInitialized();
    const start = this.performanceMonitoring ? Date.now() : 0;

    const key = `${lang}:${term}`;
    const synonyms = this.synonyms.get(key) || [];
    const variants = synonyms.map(s => s.variant);
    
    this.recordMetrics('getSynonymsForTerm', start);
    return variants;
  }

  // ========================================================================
  // VERSION MANAGEMENT
  // ========================================================================

  async listVersions(): Promise<VersionEntry[]> {
    this.ensureInitialized();
    const start = this.performanceMonitoring ? Date.now() : 0;

    const versions = Array.from(this.versions.values())
      .sort((a, b) => b.updated_at - a.updated_at);
    
    this.recordMetrics('listVersions', start);
    return versions;
  }

  async getVersion(key: string): Promise<VersionEntry | null> {
    this.ensureInitialized();
    const start = this.performanceMonitoring ? Date.now() : 0;

    const version = this.versions.get(key) || null;
    this.recordMetrics('getVersion', start);
    return version;
  }

  async applyContentPack(localZipPath: string): Promise<StorageResult<ContentPackManifest>> {
    return {
      success: false,
      error: 'Content pack application not implemented in mock adapter',
      details: { localZipPath }
    };
  }

  async rollback(key: string): Promise<StorageResult<VersionEntry>> {
    return {
      success: false,
      error: 'Rollback not implemented in mock adapter',
      details: { key }
    };
  }

  async createBackup(backupPath: string): Promise<StorageResult<VersionEntry>> {
    this.ensureInitialized();

    try {
      // Create a simple JSON backup
      const backup = {
        clinics: Array.from(this.clinics.entries()),
        faqs: Array.from(this.faqs.entries()),
        synonyms: Array.from(this.synonyms.entries()),
        versions: Array.from(this.versions.entries()),
        timestamp: Date.now()
      };

      // Ensure directory exists
      const backupDir = dirname(backupPath);
      if (!existsSync(backupDir)) {
        mkdirSync(backupDir, { recursive: true });
      }

      writeFileSync(backupPath, JSON.stringify(backup, null, 2));
      
      const checksum = this.calculateStringChecksum(JSON.stringify(backup));
      const now = Math.floor(Date.now() / 1000);
      
      const versionEntry: VersionEntry = {
        key: `backup/${backupPath}`,
        version: `backup-${now}`,
        checksum,
        updated_at: now
      };

      return { success: true, data: versionEntry };
    } catch (error) {
      return {
        success: false,
        error: `Failed to create backup: ${error instanceof Error ? error.message : 'Unknown error'}`,
        details: { backupPath, error }
      };
    }
  }

  // ========================================================================
  // MAINTENANCE OPERATIONS
  // ========================================================================

  async vacuum(): Promise<void> {
    this.ensureInitialized();
    const start = this.performanceMonitoring ? Date.now() : 0;

    // Mock vacuum operation - just log
    if (this.config.debug) {
      console.log('[NodeMockAdapter] Vacuum operation completed (mock)');
    }
    
    this.recordMetrics('vacuum', start);
  }

  async rebuildFtsIndexes(): Promise<void> {
    this.ensureInitialized();
    const start = this.performanceMonitoring ? Date.now() : 0;

    // Mock FTS rebuild - just log
    if (this.config.debug) {
      console.log('[NodeMockAdapter] FTS indexes rebuilt (mock)');
    }
    
    this.recordMetrics('rebuildFtsIndexes', start);
  }

  async getStorageStats(): Promise<{
    totalSize: number;
    clinicCount: number;
    faqCount: number;
    synonymCount: number;
    versionCount: number;
    lastVacuum?: number;
    ftsIndexSize?: number;
  }> {
    this.ensureInitialized();
    const start = this.performanceMonitoring ? Date.now() : 0;

    const stats = {
      totalSize: this.calculateMemoryUsage(),
      clinicCount: this.clinics.size,
      faqCount: this.faqs.size,
      synonymCount: Array.from(this.synonyms.values()).reduce((sum, arr) => sum + arr.length, 0),
      versionCount: this.versions.size
    };

    this.recordMetrics('getStorageStats', start);
    return stats;
  }

  // ========================================================================
  // PERFORMANCE MONITORING
  // ========================================================================

  async benchmark(iterations: number = 10): Promise<PerformanceMetrics[]> {
    const metrics: PerformanceMetrics[] = [];
    const testQueries = [
      'hospital',
      'fever',
      'headache',
      'clinic',
      'medicine',
      'doctor',
      'emergency',
      'pharmacy',
      'treatment',
      'health'
    ];

    // Benchmark clinic search
    const clinicTimes: number[] = [];
    for (let i = 0; i < iterations; i++) {
      const query = testQueries[i % testQueries.length];
      const start = Date.now();
      await this.searchClinics(query);
      clinicTimes.push(Date.now() - start);
    }

    metrics.push({
      operation: 'searchClinics',
      p50: this.calculatePercentile(clinicTimes, 0.5),
      p95: this.calculatePercentile(clinicTimes, 0.95),
      samples: iterations,
      timestamp: Date.now()
    });

    // Benchmark FAQ search
    const faqTimes: number[] = [];
    for (let i = 0; i < iterations; i++) {
      const query = testQueries[i % testQueries.length];
      const start = Date.now();
      await this.searchFaq(query, 'en');
      faqTimes.push(Date.now() - start);
    }

    metrics.push({
      operation: 'searchFaq',
      p50: this.calculatePercentile(faqTimes, 0.5),
      p95: this.calculatePercentile(faqTimes, 0.95),
      samples: iterations,
      timestamp: Date.now()
    });

    return metrics;
  }

  setPerformanceMonitoring(enabled: boolean): void {
    this.performanceMonitoring = enabled;
    if (!enabled) {
      this.performanceMetrics = [];
    }
  }

  async getPerformanceMetrics(operation?: string): Promise<PerformanceMetrics[]> {
    if (operation) {
      return this.performanceMetrics.filter(m => m.operation === operation);
    }
    return [...this.performanceMetrics];
  }

  // ========================================================================
  // PRIVATE HELPER METHODS
  // ========================================================================

  private recordMetrics(operation: string, startTime: number): void {
    if (!this.performanceMonitoring || startTime === 0) return;

    const duration = Date.now() - startTime;
    this.performanceMetrics.push({
      operation,
      p50: duration,
      p95: duration,
      samples: 1,
      timestamp: Date.now()
    });

    // Keep only last 1000 metrics
    if (this.performanceMetrics.length > 1000) {
      this.performanceMetrics = this.performanceMetrics.slice(-1000);
    }
  }

  private calculatePercentile(values: number[], percentile: number): number {
    const sorted = values.slice().sort((a, b) => a - b);
    const index = Math.ceil(sorted.length * percentile) - 1;
    return sorted[Math.max(0, index)];
  }

  private calculateStringChecksum(content: string): string {
    const hash = createHash('sha256');
    hash.update(content, 'utf8');
    return hash.digest('hex');
  }

  private calculateMemoryUsage(): number {
    // Rough estimate of memory usage
    let size = 0;
    
    // Clinics
    for (const clinic of this.clinics.values()) {
      size += JSON.stringify(clinic).length;
    }
    
    // FAQs
    for (const faq of this.faqs.values()) {
      size += JSON.stringify(faq).length;
    }
    
    // Synonyms
    for (const synonymArray of this.synonyms.values()) {
      size += JSON.stringify(synonymArray).length;
    }
    
    return size;
  }

  private generateHighlights(text: string, terms: string[]): string[] {
    const highlights: string[] = [];
    
    for (const term of terms) {
      const regex = new RegExp(`(${term})`, 'gi');
      const match = text.match(regex);
      if (match) {
        const context = this.getContextAroundTerm(text, term, 50);
        highlights.push(context.replace(regex, '<mark>$1</mark>'));
      }
    }
    
    return highlights.slice(0, 3); // Limit to 3 highlights
  }

  private getContextAroundTerm(text: string, term: string, contextLength: number): string {
    const index = text.toLowerCase().indexOf(term.toLowerCase());
    if (index === -1) return '';
    
    const start = Math.max(0, index - contextLength);
    const end = Math.min(text.length, index + term.length + contextLength);
    
    let context = text.substring(start, end);
    if (start > 0) context = '...' + context;
    if (end < text.length) context = context + '...';
    
    return context;
  }
}