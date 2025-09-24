# Entity Relationship Diagram

## Health Storage System Data Model

```mermaid
erDiagram
    CLINICS {
        string id PK
        string name_km
        string name_en
        real lat
        real lon
        string services
        string phone
        string hours
        string region
        integer updated_at
    }
    
    CLINICS_FTS {
        string name_km
        string name_en
        string services
        integer rowid FK
    }
    
    FAQ_ENTRIES {
        string id PK
        string topic
        string lang
        string question
        string answer
        string tags
        integer updated_at
    }
    
    FAQ_FTS {
        string topic
        string question
        string answer
        string tags
        integer rowid FK
    }
    
    SYNONYMS {
        integer id PK
        string term
        string variant
        string lang
        integer created_at
    }
    
    META_VERSIONS {
        string key PK
        string version
        string checksum
        integer updated_at
    }
    
    CLINICS ||--|| CLINICS_FTS : "content sync"
    FAQ_ENTRIES ||--|| FAQ_FTS : "content sync"
```

## Entity Descriptions

### CLINICS
Healthcare facility information with multilingual support and geographic coordinates.

**Key Relationships:**
- 1:1 with CLINICS_FTS for full-text search indexing
- Geographic clustering by region field

**Search Patterns:**
- Full-text search on names and services
- Geographic bounding box queries
- Region-based filtering

### FAQ_ENTRIES  
Health FAQ content with language-specific entries and categorization.

**Key Relationships:**
- 1:1 with FAQ_FTS for full-text search indexing
- Language-based partitioning (km/en)
- Topic-based grouping

**Search Patterns:**
- Full-text search across question/answer content
- Language filtering
- Topic-based retrieval

### SYNONYMS
Term expansion mappings for improved search accuracy, particularly useful for ASR integration.

**Key Relationships:**
- Many-to-many relationship between terms and variants
- Language-specific mappings
- Used for query expansion before FTS search

**Usage Patterns:**
- Term expansion: `fever` → `[fever, high temperature, hot body]`
- Cross-language synonym support
- ASR keyword matching enhancement

### META_VERSIONS
Resource version tracking for atomic updates and rollback capabilities.

**Key Relationships:**
- Tracks versions for database files, content packs, and other resources
- SHA256 checksums for integrity verification
- Timestamp-based change tracking

**Update Patterns:**
- Atomic content pack application
- Rollback to previous versions
- Integrity verification workflow

## FTS Virtual Tables

### CLINICS_FTS
SQLite FTS5 virtual table providing full-text search capabilities for clinic data.

**Indexed Fields:**
- `name_km`: Khmer clinic names
- `name_en`: English clinic names  
- `services`: Comma-separated service tags

**Search Features:**
- Relevance ranking
- Snippet generation
- Boolean query support

### FAQ_FTS
SQLite FTS5 virtual table for FAQ content search.

**Indexed Fields:**
- `topic`: FAQ category/topic
- `question`: Question text
- `answer`: Answer content
- `tags`: Metadata tags

**Search Features:**
- Cross-field relevance scoring
- Language-aware tokenization
- Highlight generation

## Indexes and Performance

### Primary Indexes
- `clinics(id)` - Primary key
- `faq_entries(id)` - Primary key
- `synonyms(id)` - Auto-increment primary key
- `meta_versions(key)` - Primary key

### Secondary Indexes
- `idx_clinics_region` - Geographic filtering
- `idx_clinics_updated` - Temporal queries
- `idx_faq_lang_topic` - Language and topic filtering
- `idx_faq_updated` - Temporal queries
- `idx_synonyms_variant` - Variant lookup
- `idx_synonyms_term` - Term lookup

### FTS Indexes
- `clinics_fts` - Full-text search on clinic data
- `faq_fts` - Full-text search on FAQ content

## Data Flow Patterns

### Search Flow
1. **Term Expansion**: Query → Synonym lookup → Expanded terms
2. **FTS Query**: Expanded terms → FTS virtual table → Ranked results
3. **Join & Filter**: FTS results → Join with main table → Apply filters
4. **Result Assembly**: Main table data + FTS scores + Highlights

### Update Flow
1. **Content Pack**: ZIP file → Manifest validation → Checksum verification
2. **Atomic Update**: Temp files → Verification → Atomic rename
3. **Metadata Update**: Version tracking → Checksum storage
4. **FTS Sync**: Triggers maintain FTS index consistency

### Rollback Flow
1. **Version Lookup**: Current version → Previous version mapping
2. **File Restoration**: Backup files → Atomic replacement
3. **Metadata Revert**: Version table updates
4. **Index Rebuild**: FTS index reconstruction if needed

## Storage Characteristics

### Data Volumes (Estimated)
- **Clinics**: 500-1000 records, ~100KB-200KB
- **FAQ Entries**: 1000-2000 records, ~500KB-1MB  
- **Synonyms**: 200-500 mappings, ~20KB-50KB
- **FTS Indexes**: 2-3x base data size
- **Total Database**: 2-5MB for full dataset

### Performance Targets
- **Search Latency**: P50 < 100ms, P95 < 200ms
- **Insert/Update**: > 1000 operations/second
- **Cold Start**: < 2 seconds
- **FTS Rebuild**: < 10 seconds for full dataset

