-- Health App Offline Storage Schema
-- SQLite with FTS5 Full-Text Search Support
-- Created: 2025-09-10

-- ============================================================================
-- CLINICS TABLE - Store healthcare clinic information
-- ============================================================================
CREATE TABLE clinics (
  id TEXT PRIMARY KEY,
  name_km TEXT,           -- Clinic name in Khmer
  name_en TEXT,           -- Clinic name in English  
  lat REAL NOT NULL,      -- Latitude coordinate
  lon REAL NOT NULL,      -- Longitude coordinate
  services TEXT,          -- Comma-separated service tags
  phone TEXT,             -- Contact phone number
  hours TEXT,             -- Operating hours
  region TEXT,            -- Geographic region/district
  updated_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now'))
);

-- Full-text search index for clinics
CREATE VIRTUAL TABLE clinics_fts USING fts5(
  name_km, 
  name_en, 
  services, 
  content='clinics',
  content_rowid='rowid'
);

-- Triggers to keep FTS index in sync
CREATE TRIGGER clinics_fts_insert AFTER INSERT ON clinics BEGIN
  INSERT INTO clinics_fts(rowid, name_km, name_en, services) 
  VALUES (new.rowid, new.name_km, new.name_en, new.services);
END;

CREATE TRIGGER clinics_fts_delete AFTER DELETE ON clinics BEGIN
  INSERT INTO clinics_fts(clinics_fts, rowid, name_km, name_en, services) 
  VALUES ('delete', old.rowid, old.name_km, old.name_en, old.services);
END;

CREATE TRIGGER clinics_fts_update AFTER UPDATE ON clinics BEGIN
  INSERT INTO clinics_fts(clinics_fts, rowid, name_km, name_en, services) 
  VALUES ('delete', old.rowid, old.name_km, old.name_en, old.services);
  INSERT INTO clinics_fts(rowid, name_km, name_en, services) 
  VALUES (new.rowid, new.name_km, new.name_en, new.services);
END;

-- ============================================================================
-- FAQ ENTRIES TABLE - Store health FAQ content
-- ============================================================================
CREATE TABLE faq_entries (
  id TEXT PRIMARY KEY,
  topic TEXT NOT NULL,         -- FAQ topic/category
  lang TEXT NOT NULL CHECK (lang IN ('km','en')), -- Language code
  question TEXT NOT NULL,      -- FAQ question
  answer TEXT NOT NULL,        -- FAQ answer
  tags TEXT,                   -- Comma-separated tags
  updated_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now'))
);

-- Full-text search index for FAQ entries
CREATE VIRTUAL TABLE faq_fts USING fts5(
  topic, 
  question, 
  answer, 
  tags, 
  content='faq_entries',
  content_rowid='rowid'
);

-- Triggers to keep FAQ FTS index in sync
CREATE TRIGGER faq_fts_insert AFTER INSERT ON faq_entries BEGIN
  INSERT INTO faq_fts(rowid, topic, question, answer, tags) 
  VALUES (new.rowid, new.topic, new.question, new.answer, new.tags);
END;

CREATE TRIGGER faq_fts_delete AFTER DELETE ON faq_entries BEGIN
  INSERT INTO faq_fts(faq_fts, rowid, topic, question, answer, tags) 
  VALUES ('delete', old.rowid, old.topic, old.question, old.answer, old.tags);
END;

CREATE TRIGGER faq_fts_update AFTER UPDATE ON faq_entries BEGIN
  INSERT INTO faq_fts(faq_fts, rowid, topic, question, answer, tags) 
  VALUES ('delete', old.rowid, old.topic, old.question, old.answer, old.tags);
  INSERT INTO faq_fts(rowid, topic, question, answer, tags) 
  VALUES (new.rowid, new.topic, new.question, new.answer, new.tags);
END;

-- ============================================================================
-- SYNONYMS TABLE - Store term variants and spelling alternatives
-- ============================================================================
CREATE TABLE synonyms (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  term TEXT NOT NULL,          -- Canonical term
  variant TEXT NOT NULL,       -- Spelling variant or alias
  lang TEXT NOT NULL CHECK (lang IN ('km','en')), -- Language code
  created_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now')),
  UNIQUE(term, variant, lang)
);

-- Index for fast synonym lookups
CREATE INDEX idx_synonyms_variant ON synonyms(variant, lang);
CREATE INDEX idx_synonyms_term ON synonyms(term, lang);

-- ============================================================================
-- META VERSIONS TABLE - Track resource versions and integrity
-- ============================================================================
CREATE TABLE meta_versions (
  key TEXT PRIMARY KEY,        -- Resource path (e.g. 'db/clinics.db')
  version TEXT NOT NULL,       -- Version string (e.g. '2025.09.v1')
  checksum TEXT NOT NULL,      -- SHA256 hash for integrity
  updated_at INTEGER NOT NULL DEFAULT (strftime('%s', 'now'))
);

-- ============================================================================
-- INDEXES FOR PERFORMANCE
-- ============================================================================
CREATE INDEX idx_clinics_region ON clinics(region);
CREATE INDEX idx_clinics_updated ON clinics(updated_at);
CREATE INDEX idx_faq_lang_topic ON faq_entries(lang, topic);
CREATE INDEX idx_faq_updated ON faq_entries(updated_at);

-- ============================================================================
-- INITIAL DATA SETUP
-- ============================================================================

-- Insert initial version metadata
INSERT INTO meta_versions (key, version, checksum) VALUES 
('db/schema.db', '2025.09.v1', 'initial'),
('db/seed.db', '2025.09.v1', 'pending');

-- Example synonym entries for common medical terms
INSERT INTO synonyms (term, variant, lang) VALUES 
('fever', 'high temperature', 'en'),
('fever', 'hot body', 'en'),
('headache', 'head pain', 'en'),
('stomach', 'belly', 'en'),
('ចុកពោះ', 'ពោះឈឺ', 'km'),
('គ្រុនក្តៅ', 'ក្តៅខ្លួន', 'km');

