# @health-storage/adapter-node-mock

Node.js SQLite adapter for the offline health storage system. This adapter provides a complete implementation using `better-sqlite3` for development, testing, and server-side applications.

## Features

- **High Performance**: Synchronous SQLite operations with better-sqlite3
- **Full-Text Search**: SQLite FTS5 for fast multilingual search
- **ACID Transactions**: Reliable data consistency
- **Performance Monitoring**: Built-in benchmarking and metrics
- **Memory & File Storage**: Supports both in-memory and persistent databases

## Installation

```bash
npm install @health-storage/adapter-node-mock
```

## Quick Start

```typescript
import { NodeMockAdapter } from '@health-storage/adapter-node-mock';

const adapter = new NodeMockAdapter();

// Initialize with file-based storage
await adapter.init({
  dbPath: './data/health.db',
  debug: true
});

// Search for clinics
const clinics = await adapter.searchClinics('hospital', 'phnom_penh');
console.log(`Found ${clinics.length} clinics`);

// Search FAQs with term expansion
const terms = await adapter.expandTerms('fever', 'en');
const faqs = await adapter.searchFaq(terms.join(' '), 'en');
console.log(`Found ${faqs.length} FAQs about fever`);

// Clean up
await adapter.close();
```

## Configuration Options

```typescript
interface StorageConfig {
  dbPath?: string;           // ':memory:' or file path
  debug?: boolean;           // Enable debug logging
  maxCacheSize?: number;     // Cache size in MB
  ftsTokenizer?: string;     // FTS tokenizer ('unicode61')
  customSynonyms?: SynonymEntry[];
}
```

## Examples

### Basic CRUD Operations

```typescript
import { NodeMockAdapter } from '@health-storage/adapter-node-mock';

const adapter = new NodeMockAdapter();
await adapter.init();

// Insert a clinic
const clinic = {
  id: 'clinic_001',
  name_en: 'General Hospital',
  name_km: 'មន្ទីរពេទ្យទូទៅ',
  lat: 11.5564,
  lon: 104.9282,
  services: 'emergency,surgery',
  region: 'phnom_penh',
  updated_at: Date.now()
};

const result = await adapter.upsertClinic(clinic);
if (result.success) {
  console.log('Clinic saved successfully');
}

// Retrieve by ID
const retrieved = await adapter.getClinicById('clinic_001');
console.log('Retrieved:', retrieved?.name_en);
```

### Full-Text Search

```typescript
// Search clinics by name and services
const clinicResults = await adapter.searchClinics('emergency hospital');

// Search with region filter
const regionalClinics = await adapter.searchClinics('clinic', 'phnom_penh', {
  limit: 10,
  includeHighlights: true
});

// Search FAQs by language
const englishFaqs = await adapter.searchFaq('fever headache', 'en', {
  limit: 5,
  minScore: 0.3
});

const khmerFaqs = await adapter.searchFaq('គ្រុនក្តៅ ឈឺក្បាល', 'km');
```

### Geographic Search

```typescript
// Find clinics within bounding box
const bounds = [11.5, 104.9, 11.6, 105.0]; // [minLat, minLon, maxLat, maxLon]
const nearbyClinics = await adapter.getClinicsInBounds(bounds, { limit: 20 });

console.log(`Found ${nearbyClinics.length} clinics in the area`);
```

### Synonym Expansion

```typescript
// Add custom synonyms
const synonyms = [
  { term: 'fever', variant: 'high temperature', lang: 'en' },
  { term: 'fever', variant: 'hot body', lang: 'en' },
  { term: 'គ្រុនក្តៅ', variant: 'ក្តៅខ្លួន', lang: 'km' }
];

await adapter.upsertSynonyms(synonyms);

// Expand search terms
const expandedTerms = await adapter.expandTerms('fever', 'en');
console.log('Expanded terms:', expandedTerms);
// Output: ['fever', 'high temperature', 'hot body']

// Use expanded terms in search
const searchQuery = expandedTerms.join(' OR ');
const results = await adapter.searchFaq(searchQuery, 'en');
```

### Performance Monitoring

```typescript
// Enable performance monitoring
adapter.setPerformanceMonitoring(true);

// Run operations
await adapter.searchClinics('hospital');
await adapter.searchFaq('health', 'en');

// Get performance metrics
const metrics = await adapter.getPerformanceMetrics();
metrics.forEach(metric => {
  console.log(`${metric.operation}: P50=${metric.p50}ms, P95=${metric.p95}ms`);
});

// Run comprehensive benchmark
const benchmarkResults = await adapter.benchmark(50);
console.log('Benchmark results:', benchmarkResults);
```

### Database Maintenance

```typescript
// Get storage statistics
const stats = await adapter.getStorageStats();
console.log('Storage stats:', {
  size: `${(stats.totalSize / 1024).toFixed(1)} KB`,
  clinics: stats.clinicCount,
  faqs: stats.faqCount,
  synonyms: stats.synonymCount
});

// Perform maintenance
await adapter.vacuum();           // Reclaim space and optimize
await adapter.rebuildFtsIndexes(); // Rebuild search indexes
```

### Version Management

```typescript
// List all tracked versions
const versions = await adapter.listVersions();
versions.forEach(v => {
  console.log(`${v.key}: ${v.version} (${v.checksum})`);
});

// Get specific version
const schemaVersion = await adapter.getVersion('db/schema.db');
if (schemaVersion) {
  console.log(`Schema version: ${schemaVersion.version}`);
}

// Create backup
const backupResult = await adapter.createBackup('./backup.db');
if (backupResult.success) {
  console.log('Backup created successfully');
}
```

## Error Handling

The adapter uses typed errors for consistent error handling:

```typescript
import { StorageError, StorageErrorCode } from '@health-storage/adapter-node-mock';

try {
  await adapter.searchClinics('test query');
} catch (error) {
  if (error instanceof StorageError) {
    switch (error.code) {
      case StorageErrorCode.DB_CONNECTION_ERROR:
        console.error('Database connection failed');
        break;
      case StorageErrorCode.SEARCH_FAILED:
        console.error('Search operation failed:', error.message);
        break;
      default:
        console.error('Storage error:', error.message);
    }
  }
}
```

## Testing

```bash
# Run unit tests
npm test

# Run tests with coverage
npm run test:coverage

# Run specific test file
npm test -- adapter.test.ts
```

## Performance Characteristics

Based on benchmarks with sample data:

- **Cold Start**: < 100ms (in-memory), < 500ms (file-based)
- **Search Latency**: P50 < 50ms, P95 < 100ms (1000+ records)
- **Insert Performance**: > 1000 records/second
- **Memory Usage**: ~10MB base + data size
- **Database Size**: ~50KB per 100 clinic records

## Limitations

- **Content Packs**: Not fully implemented (returns error)
- **Rollback**: Basic implementation only
- **Concurrent Access**: Limited by SQLite's file locking
- **Large Datasets**: Performance may degrade beyond 10,000+ records

## Development

```bash
# Build the package
npm run build

# Run linter
npm run lint

# Clean build artifacts
npm run clean
```

## License

MIT

