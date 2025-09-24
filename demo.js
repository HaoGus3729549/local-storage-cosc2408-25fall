#!/usr/bin/env node

import { NodeMockAdapter } from './packages/adapter-node-mock/dist/index.js';

async function runDemo() {
  console.log('Offline Storage System - Sprint 1 Demo\n');
  
  const adapter = new NodeMockAdapter();
  
  try {
    // 1. Initialize
    console.log('1. Initialize storage adapter...');
    await adapter.init({ debug: true });
    console.log('Initialize successy\n');
    
    // 2. Insert example data
    console.log('2. Insert example clinic data...');
    const testClinic = {
      id: 'demo_clinic_001',
      name_km: 'មន្ទីរពេទ្យកាកបាទ',
      name_en: 'Calmette Hospital',
      lat: 11.5564,
      lon: 104.9282,
      services: 'emergency,surgery,cardiology',
      phone: '+855-23-426-948',
      hours: '24/7',
      region: 'phnom_penh',
      updated_at: Math.floor(Date.now() / 1000)
    };
    
    const clinicResult = await adapter.upsertClinic(testClinic);
    console.log(`Insert clinic ${clinicResult.success ? 'success' : 'failed'}\n`);
    
    // 3. Insert FAQ data
    console.log('3. Insert example FAQ data...');
    const testFaq = {
      id: 'demo_faq_001',
      topic: 'fever',
      lang: 'en',
      question: 'What should I do if I have a fever?',
      answer: 'Rest, drink fluids, and take paracetamol. See a doctor if fever persists.',
      tags: 'fever,temperature,medication',
      updated_at: Math.floor(Date.now() / 1000)
    };
    
    const faqResult = await adapter.upsertFaq(testFaq);
    console.log(`Insert FAQ ${faqResult.success ? 'success' : 'failed'}\n`);
    
    // 4. Test search functionality
    console.log('4. Test clinic search functionality...');
    const clinicSearch = await adapter.searchClinics('hospital');
    console.log(`Search "hospital" found ${clinicSearch.length} clinics`);
    if (clinicSearch.length > 0) {
      console.log(`   - ${clinicSearch[0].item.name_en} (relevance: ${clinicSearch[0].score?.toFixed(2)})`);
    }
    console.log();
    
    // 5. Test FAQ search
    console.log('5. Test FAQ search functionality...');
    const faqSearch = await adapter.searchFaq('fever', 'en');
    console.log(`Search "fever" found ${faqSearch.length} FAQs`);
    if (faqSearch.length > 0) {
      console.log(`   - ${faqSearch[0].item.question}`);
    }
    console.log();
    
    // 6. Test synonym expansion
    console.log('6. Test synonym expansion functionality...');
    const expandedTerms = await adapter.expandTerms('fever', 'en');
    console.log(`"fever" expanded to: [${expandedTerms.join(', ')}]\n`);
    
    // 7. Geographic search
    console.log('7. Test geographic search functionality...');
    const bounds = [11.5, 104.9, 11.6, 105.0];
    const nearbyClinics = await adapter.getClinicsInBounds(bounds);
    console.log(`Found ${nearbyClinics.length} clinics in the bounding box\n`);
    
    // 8. Storage statistics
    console.log('8. Storage statistics...');
    const stats = await adapter.getStorageStats();
    console.log(` Statistics:`);
    console.log(`   - Clinic count: ${stats.clinicCount}`);
    console.log(`   - FAQ count: ${stats.faqCount}`);
    console.log(`   - Synonym count: ${stats.synonymCount}`);
    console.log(`   - Storage size: ${(stats.totalSize / 1024).toFixed(1)} KB\n`);
    

    console.log('9. Run performance benchmark...');
    const metrics = await adapter.benchmark(5);
    console.log(`Performance metrics:`);
    metrics.forEach(metric => {
      console.log(`   - ${metric.operation}: P50=${metric.p50}ms, P95=${metric.p95}ms`);
    });
    console.log();
    

    console.log('10. Version management information...');
    const versions = await adapter.listVersions();
    console.log(`Tracked versions:`);
    versions.forEach(v => {
      console.log(`   - ${v.key}: ${v.version} (${v.checksum.substring(0, 8)}...)`);
    });
    
    console.log('\nSprint 1 Demo completed!');
    
  } catch (error) {
    console.error('Error during demo:', error.message);
  } finally {
    await adapter.close();
  }
}

runDemo().catch(console.error);

