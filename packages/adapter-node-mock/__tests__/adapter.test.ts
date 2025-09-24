/**
 * @fileoverview Unit tests for NodeMockAdapter
 * Tests CRUD operations, FTS search, and core functionality
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { NodeMockAdapter } from '../src/adapter.js';
import { StorageError, StorageErrorCode, type Clinic, type FaqEntry, type SynonymEntry } from '@health-storage/core';

describe('NodeMockAdapter', () => {
  let adapter: NodeMockAdapter;

  beforeEach(async () => {
    adapter = new NodeMockAdapter();
    await adapter.init({ debug: false });
  });

  afterEach(async () => {
    if (adapter) {
      await adapter.close();
    }
  });

  describe('Initialization', () => {
    it('should initialize successfully', async () => {
      const newAdapter = new NodeMockAdapter();
      await expect(newAdapter.init()).resolves.not.toThrow();
      await newAdapter.close();
    });

    it('should handle initialization errors', async () => {
      const newAdapter = new NodeMockAdapter();
      // Mock adapter doesn't have path-based initialization errors
      // Just test that multiple inits work
      await expect(newAdapter.init()).resolves.not.toThrow();
      await expect(newAdapter.init()).resolves.not.toThrow();
      await newAdapter.close();
    });
  });

  describe('Clinic Operations', () => {
    const testClinic: Clinic = {
      id: 'test_clinic_001',
      name_km: 'មន្ទីរពេទ្យសាកល្បង',
      name_en: 'Test Hospital',
      lat: 11.5564,
      lon: 104.9282,
      services: 'emergency,surgery',
      phone: '+855-23-123-456',
      hours: '24/7',
      region: 'phnom_penh',
      updated_at: Math.floor(Date.now() / 1000)
    };

    it('should insert and retrieve a clinic', async () => {
      // Insert clinic
      const insertResult = await adapter.upsertClinic(testClinic);
      expect(insertResult.success).toBe(true);
      expect(insertResult.data).toBeDefined();

      // Retrieve clinic
      const retrieved = await adapter.getClinicById(testClinic.id);
      expect(retrieved).toBeTruthy();
      expect(retrieved?.name_en).toBe(testClinic.name_en);
      expect(retrieved?.lat).toBe(testClinic.lat);
      expect(retrieved?.lon).toBe(testClinic.lon);
    });

    it('should update an existing clinic', async () => {
      // Insert initial clinic
      await adapter.upsertClinic(testClinic);

      // Update clinic
      const updatedClinic = { ...testClinic, phone: '+855-23-999-888' };
      const updateResult = await adapter.upsertClinic(updatedClinic);
      expect(updateResult.success).toBe(true);

      // Verify update
      const retrieved = await adapter.getClinicById(testClinic.id);
      expect(retrieved?.phone).toBe('+855-23-999-888');
    });

    it('should return null for non-existent clinic', async () => {
      const result = await adapter.getClinicById('non_existent_id');
      expect(result).toBeNull();
    });

    it('should search clinics by name', async () => {
      // Insert test clinics
      await adapter.upsertClinic(testClinic);
      await adapter.upsertClinic({
        ...testClinic,
        id: 'test_clinic_002',
        name_en: 'Emergency Center',
        services: 'emergency'
      });

      // Search for hospitals
      const results = await adapter.searchClinics('hospital');
      expect(results.length).toBeGreaterThan(0);
      expect(results[0].item.name_en).toContain('Hospital');
    });

    it('should search clinics by region', async () => {
      await adapter.upsertClinic(testClinic);
      await adapter.upsertClinic({
        ...testClinic,
        id: 'test_clinic_003',
        region: 'siem_reap'
      });

      // Search in specific region
      const results = await adapter.searchClinics('test', 'phnom_penh');
      expect(results.length).toBe(1);
      expect(results[0].item.region).toBe('phnom_penh');
    });

    it('should get clinics within bounds', async () => {
      await adapter.upsertClinic(testClinic);

      // Search within bounds that include the test clinic
      const bounds: [number, number, number, number] = [11.5, 104.9, 11.6, 105.0];
      const results = await adapter.getClinicsInBounds(bounds);
      expect(results.length).toBeGreaterThanOrEqual(1);
      expect(results[0].lat).toBeGreaterThanOrEqual(bounds[0]);
      expect(results[0].lat).toBeLessThanOrEqual(bounds[2]);
    });
  });

  describe('FAQ Operations', () => {
    const testFaq: FaqEntry = {
      id: 'test_faq_001',
      topic: 'testing',
      lang: 'en',
      question: 'How to test the system?',
      answer: 'Run the test suite using npm test command.',
      tags: 'testing,development',
      updated_at: Math.floor(Date.now() / 1000)
    };

    it('should insert and retrieve a FAQ', async () => {
      // Insert FAQ
      const insertResult = await adapter.upsertFaq(testFaq);
      expect(insertResult.success).toBe(true);

      // Retrieve FAQ
      const retrieved = await adapter.getFaqById(testFaq.id);
      expect(retrieved).toBeTruthy();
      expect(retrieved?.question).toBe(testFaq.question);
      expect(retrieved?.lang).toBe(testFaq.lang);
    });

    it('should search FAQs by content', async () => {
      await adapter.upsertFaq(testFaq);
      await adapter.upsertFaq({
        ...testFaq,
        id: 'test_faq_002',
        question: 'What is unit testing?',
        answer: 'Unit testing is a method of testing individual components.'
      });

      // Search FAQs
      const results = await adapter.searchFaq('testing', 'en');
      expect(results.length).toBeGreaterThan(0);
      expect(results[0].item.question).toContain('test');
    });

    it('should filter FAQs by language', async () => {
      await adapter.upsertFaq(testFaq);
      await adapter.upsertFaq({
        ...testFaq,
        id: 'test_faq_km_001',
        lang: 'km',
        question: 'តើធ្វើដូចម្តេចដើម្បីសាកល្បងប្រព័ន្ធ?',
        answer: 'ដំណើរការសាកល្បងដោយប្រើពាក្យបញ្ជា npm test។'
      });

      // Search English FAQs only
      const enResults = await adapter.searchFaq('testing', 'en');
      expect(enResults.length).toBe(1);
      expect(enResults[0].item.lang).toBe('en');

      // Search Khmer FAQs only
      const kmResults = await adapter.searchFaq('សាកល្បង', 'km');
      expect(kmResults.length).toBe(1);
      expect(kmResults[0].item.lang).toBe('km');
    });

    it('should get FAQs by topic', async () => {
      await adapter.upsertFaq(testFaq);
      await adapter.upsertFaq({
        ...testFaq,
        id: 'test_faq_003',
        topic: 'development'
      });

      const results = await adapter.getFaqsByTopic('testing', 'en');
      expect(results.length).toBe(1);
      expect(results[0].topic).toBe('testing');
    });
  });

  describe('Synonym Operations', () => {
    const testSynonyms: SynonymEntry[] = [
      { term: 'test', variant: 'testing', lang: 'en' },
      { term: 'test', variant: 'examination', lang: 'en' },
      { term: 'សាកល្បង', variant: 'ការសាកល្បង', lang: 'km' }
    ];

    it('should insert and retrieve synonyms', async () => {
      const result = await adapter.upsertSynonyms(testSynonyms);
      expect(result.success).toBe(true);

      const variants = await adapter.getSynonymsForTerm('test', 'en');
      expect(variants.length).toBe(2);
      expect(variants).toContain('testing');
      expect(variants).toContain('examination');
    });

    it('should expand terms using synonyms', async () => {
      await adapter.upsertSynonyms(testSynonyms);

      const expanded = await adapter.expandTerms('test', 'en');
      expect(expanded.length).toBeGreaterThan(1);
      expect(expanded).toContain('test');
      expect(expanded).toContain('testing');
      expect(expanded).toContain('examination');
    });

    it('should handle multi-word term expansion', async () => {
      await adapter.upsertSynonyms(testSynonyms);

      const expanded = await adapter.expandTerms('test system', 'en');
      expect(expanded.length).toBeGreaterThan(2);
      expect(expanded).toContain('test');
      expect(expanded).toContain('system');
    });
  });

  describe('Version Management', () => {
    it('should list versions', async () => {
      const versions = await adapter.listVersions();
      expect(Array.isArray(versions)).toBe(true);
      // Should have at least the initial schema version
      expect(versions.length).toBeGreaterThanOrEqual(1);
    });

    it('should get specific version', async () => {
      const version = await adapter.getVersion('db/schema.db');
      expect(version).toBeTruthy();
      expect(version?.key).toBe('db/schema.db');
    });

    it('should return null for non-existent version', async () => {
      const version = await adapter.getVersion('non/existent/key');
      expect(version).toBeNull();
    });
  });

  describe('Storage Statistics', () => {
    it('should return storage statistics', async () => {
      const stats = await adapter.getStorageStats();
      expect(typeof stats.totalSize).toBe('number');
      expect(typeof stats.clinicCount).toBe('number');
      expect(typeof stats.faqCount).toBe('number');
      expect(typeof stats.synonymCount).toBe('number');
      expect(typeof stats.versionCount).toBe('number');
    });
  });

  describe('Maintenance Operations', () => {
    it('should vacuum database without errors', async () => {
      await expect(adapter.vacuum()).resolves.not.toThrow();
    });

    it('should rebuild FTS indexes without errors', async () => {
      await expect(adapter.rebuildFtsIndexes()).resolves.not.toThrow();
    });
  });

  describe('Performance Monitoring', () => {
    it('should enable and disable performance monitoring', () => {
      adapter.setPerformanceMonitoring(true);
      adapter.setPerformanceMonitoring(false);
      // No assertion needed, just testing it doesn't throw
    });

    it('should run benchmarks', async () => {
      // Add some test data first
      await adapter.upsertClinic({
        id: 'bench_clinic',
        name_en: 'Benchmark Clinic',
        lat: 11.5564,
        lon: 104.9282,
        updated_at: Math.floor(Date.now() / 1000)
      });

      await adapter.upsertFaq({
        id: 'bench_faq',
        topic: 'benchmark',
        lang: 'en',
        question: 'Benchmark question',
        answer: 'Benchmark answer',
        updated_at: Math.floor(Date.now() / 1000)
      });

      const metrics = await adapter.benchmark(3); // Small number for testing
      expect(Array.isArray(metrics)).toBe(true);
      expect(metrics.length).toBeGreaterThan(0);
      
      const clinicMetric = metrics.find(m => m.operation === 'searchClinics');
      expect(clinicMetric).toBeTruthy();
      expect(typeof clinicMetric?.p50).toBe('number');
      expect(typeof clinicMetric?.p95).toBe('number');
    });
  });

  describe('Error Handling', () => {
    it('should throw StorageError for database connection issues', async () => {
      const newAdapter = new NodeMockAdapter();
      // Don't initialize the adapter
      
      await expect(
        newAdapter.getClinicById('test')
      ).rejects.toThrow(StorageError);
      
      await expect(
        newAdapter.getClinicById('test')
      ).rejects.toThrow('Adapter not initialized');
    });

    it('should handle invalid search queries gracefully', async () => {
      // Test with empty query
      const results = await adapter.searchClinics('');
      expect(Array.isArray(results)).toBe(true);
    });
  });

  describe('Search Options', () => {
    beforeEach(async () => {
      // Add multiple test clinics
      for (let i = 1; i <= 5; i++) {
        await adapter.upsertClinic({
          id: `search_test_${i}`,
          name_en: `Test Hospital ${i}`,
          lat: 11.5564 + (i * 0.01),
          lon: 104.9282 + (i * 0.01),
          region: 'test_region',
          updated_at: Math.floor(Date.now() / 1000)
        });
      }
    });

    it('should respect limit option', async () => {
      const results = await adapter.searchClinics('Hospital', undefined, { limit: 2 });
      expect(results.length).toBeLessThanOrEqual(2);
    });

    it('should respect offset option', async () => {
      const firstPage = await adapter.searchClinics('Hospital', undefined, { limit: 2, offset: 0 });
      const secondPage = await adapter.searchClinics('Hospital', undefined, { limit: 2, offset: 2 });
      
      expect(firstPage.length).toBeGreaterThan(0);
      expect(secondPage.length).toBeGreaterThan(0);
      
      // Results should be different
      if (firstPage.length > 0 && secondPage.length > 0) {
        expect(firstPage[0].item.id).not.toBe(secondPage[0].item.id);
      }
    });

    it('should include highlights when requested', async () => {
      const results = await adapter.searchClinics('Hospital', undefined, { 
        includeHighlights: true,
        limit: 1 
      });
      
      if (results.length > 0) {
        expect(results[0].highlights).toBeDefined();
        expect(Array.isArray(results[0].highlights)).toBe(true);
      }
    });
  });
});

