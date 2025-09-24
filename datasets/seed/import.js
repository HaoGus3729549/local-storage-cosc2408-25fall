#!/usr/bin/env node

/**
 * @fileoverview Seed data import script
 * Imports CSV data into the SQLite database using the NodeMockAdapter
 */

import { readFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { NodeMockAdapter } from '../../packages/adapter-node-mock/dist/index.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

/**
 * Parse CSV content into objects
 */
function parseCSV(content, headers) {
  const lines = content.trim().split('\n');
  const dataLines = lines.slice(1); // Skip header row
  
  return dataLines.map(line => {
    const values = parseCSVLine(line);
    const obj = {};
    
    headers.forEach((header, index) => {
      const value = values[index] || '';
      // Convert numeric strings to numbers where appropriate
      if (header === 'lat' || header === 'lon' || header === 'updated_at') {
        obj[header] = parseFloat(value) || 0;
      } else {
        obj[header] = value;
      }
    });
    
    return obj;
  });
}

/**
 * Parse a CSV line handling quoted values and commas
 */
function parseCSVLine(line) {
  const values = [];
  let current = '';
  let inQuotes = false;
  
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    
    if (char === '"') {
      inQuotes = !inQuotes;
    } else if (char === ',' && !inQuotes) {
      values.push(current.trim());
      current = '';
    } else {
      current += char;
    }
  }
  
  values.push(current.trim());
  return values;
}

/**
 * Load and import clinic data
 */
async function importClinics(adapter) {
  console.log('Importing clinic data...');
  
  const csvPath = join(__dirname, 'clinics.csv');
  const content = readFileSync(csvPath, 'utf-8');
  const headers = ['id', 'name_km', 'name_en', 'lat', 'lon', 'services', 'phone', 'hours', 'region', 'updated_at'];
  const clinics = parseCSV(content, headers);
  
  let imported = 0;
  for (const clinic of clinics) {
    try {
      const result = await adapter.upsertClinic(clinic);
      if (result.success) {
        imported++;
      } else {
        console.error(`Failed to import clinic ${clinic.id}:`, result.error);
      }
    } catch (error) {
      console.error(`Error importing clinic ${clinic.id}:`, error.message);
    }
  }
  
  console.log(`✅ Imported ${imported}/${clinics.length} clinics`);
}

/**
 * Load and import FAQ data
 */
async function importFAQs(adapter) {
  console.log('Importing FAQ data...');
  
  // Import English FAQs
  const enCsvPath = join(__dirname, 'faq_en.csv');
  const enContent = readFileSync(enCsvPath, 'utf-8');
  const enHeaders = ['id', 'topic', 'question', 'answer', 'tags', 'updated_at'];
  const enFaqs = parseCSV(enContent, enHeaders).map(faq => ({ ...faq, lang: 'en' }));
  
  // Import Khmer FAQs
  const kmCsvPath = join(__dirname, 'faq_km.csv');
  const kmContent = readFileSync(kmCsvPath, 'utf-8');
  const kmHeaders = ['id', 'topic', 'question', 'answer', 'tags', 'updated_at'];
  const kmFaqs = parseCSV(kmContent, kmHeaders).map(faq => ({ ...faq, lang: 'km' }));
  
  const allFaqs = [...enFaqs, ...kmFaqs];
  
  let imported = 0;
  for (const faq of allFaqs) {
    try {
      const result = await adapter.upsertFaq(faq);
      if (result.success) {
        imported++;
      } else {
        console.error(`Failed to import FAQ ${faq.id}:`, result.error);
      }
    } catch (error) {
      console.error(`Error importing FAQ ${faq.id}:`, error.message);
    }
  }
  
  console.log(`✅ Imported ${imported}/${allFaqs.length} FAQ entries`);
}

/**
 * Load and import synonym data
 */
async function importSynonyms(adapter) {
  console.log('Importing synonym data...');
  
  const csvPath = join(__dirname, 'synonyms.csv');
  const content = readFileSync(csvPath, 'utf-8');
  const headers = ['term', 'variant', 'lang'];
  const synonyms = parseCSV(content, headers);
  
  try {
    const result = await adapter.upsertSynonyms(synonyms);
    if (result.success) {
      console.log(`✅ Imported ${synonyms.length} synonym mappings`);
    } else {
      console.error('Failed to import synonyms:', result.error);
    }
  } catch (error) {
    console.error('Error importing synonyms:', error.message);
  }
}

/**
 * Run data import
 */
async function main() {
  console.log('🚀 Starting seed data import...\n');
  
  const adapter = new NodeMockAdapter();
  
  try {
    // Initialize database
    console.log('Initializing database...');
    await adapter.init({
      dbPath: './data/health_storage.db',
      debug: true
    });
    console.log('✅ Database initialized\n');
    
    // Import all data
    await importClinics(adapter);
    await importFAQs(adapter);
    await importSynonyms(adapter);
    
    // Show statistics
    console.log('\n📊 Import Statistics:');
    const stats = await adapter.getStorageStats();
    console.log(`- Clinics: ${stats.clinicCount}`);
    console.log(`- FAQ entries: ${stats.faqCount}`);
    console.log(`- Synonyms: ${stats.synonymCount}`);
    console.log(`- Database size: ${(stats.totalSize / 1024).toFixed(1)} KB`);
    
    // Test search functionality
    console.log('\n🔍 Testing search functionality:');
    
    // Test clinic search
    const clinicResults = await adapter.searchClinics('hospital', 'phnom_penh');
    console.log(`- Clinic search for "hospital" in Phnom Penh: ${clinicResults.length} results`);
    
    // Test FAQ search
    const faqResults = await adapter.searchFaq('fever', 'en');
    console.log(`- FAQ search for "fever" in English: ${faqResults.length} results`);
    
    // Test synonym expansion
    const expandedTerms = await adapter.expandTerms('fever', 'en');
    console.log(`- Synonym expansion for "fever": [${expandedTerms.join(', ')}]`);
    
    console.log('\n✅ Seed data import completed successfully!');
    
  } catch (error) {
    console.error('❌ Import failed:', error.message);
    process.exit(1);
  } finally {
    await adapter.close();
  }
}

// Run the import
main().catch(console.error);

