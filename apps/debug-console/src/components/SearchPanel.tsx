import { useState } from 'react'
import { StorageRepository, Clinic, FaqEntry } from '@health-storage/core'
import './SearchPanel.css'

interface SearchPanelProps {
  repository: StorageRepository | null
}

function SearchPanel({ repository }: SearchPanelProps) {
  const [searchQuery, setSearchQuery] = useState('')
  const [searchType, setSearchType] = useState<'clinic' | 'faq'>('clinic')
  const [language, setLanguage] = useState<'km' | 'en'>('en')
  const [region, setRegion] = useState('')
  const [limit, setLimit] = useState(10)
  const [searchResults, setSearchResults] = useState<{ item: Clinic | FaqEntry; score?: number; highlights?: string[] }[]>([])
  const [isSearching, setIsSearching] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleSearch = async () => {
    if (!repository || !searchQuery.trim()) return

    setIsSearching(true)
    setError(null)

    try {
      let results: { item: Clinic | FaqEntry; score?: number; highlights?: string[] }[] = []

      if (searchType === 'clinic') {
        const clinicResults = await repository.searchClinics(searchQuery, region || undefined, { limit })
        results = clinicResults
      } else {
        const faqResults = await repository.searchFaq(searchQuery, language, { limit })
        results = faqResults
      }

      setSearchResults(results)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Search failed')
    } finally {
      setIsSearching(false)
    }
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleSearch()
    }
  }

  const clearResults = () => {
    setSearchResults([])
    setError(null)
  }

  return (
    <div className="search-panel">
      <h2>Search Test</h2>

      <div className="search-controls">
        <div className="control-group">
          <label>Search Type:</label>
          <div className="radio-group">
            <label>
              <input
                type="radio"
                value="clinic"
                checked={searchType === 'clinic'}
                onChange={(e) => setSearchType(e.target.value as 'clinic')}
              />
              Clinic
            </label>
            <label>
              <input
                type="radio"
                value="faq"
                checked={searchType === 'faq'}
                onChange={(e) => setSearchType(e.target.value as 'faq')}
              />
              FAQ
            </label>
          </div>
        </div>

        <div className="control-group">
          <label>Language:</label>
          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value as 'km' | 'en')}
            disabled={searchType === 'clinic'}
          >
            <option value="en">English</option>
            <option value="km">Khmer</option>
          </select>
        </div>

        <div className="control-group">
          <label>Region:</label>
          <input
            type="text"
            value={region}
            onChange={(e) => setRegion(e.target.value)}
            placeholder="Phnom Penh, Siem Reap, etc."
            disabled={searchType === 'faq'}
          />
        </div>

        <div className="control-group">
          <label>Result Count:</label>
          <input
            type="number"
            value={limit}
            onChange={(e) => setLimit(parseInt(e.target.value) || 10)}
            min="1"
            max="100"
          />
        </div>
      </div>

      <div className="search-input-group">
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          onKeyPress={handleKeyPress}
          placeholder={searchType === 'clinic' ? 'Search clinic name or services...' : 'Search FAQ content...'}
          className="search-input"
        />
        <button
          onClick={handleSearch}
          disabled={isSearching || !searchQuery.trim()}
          className="search-btn"
        >
          {isSearching ? 'Searching...' : 'Search'}
        </button>
      </div>

      {error && (
        <div className="error-message">
          <p>Error: {error}</p>
        </div>
      )}

      <div className="search-results">
        <div className="results-header">
          <h3>Search Results ({searchResults.length})</h3>
          {searchResults.length > 0 && (
            <button onClick={clearResults} className="clear-btn">
              Clear
            </button>
          )}
        </div>

        {searchResults.length === 0 ? (
          <p className="no-results">No search results found</p>
        ) : (
          <div className="results-list">
            {searchResults.map((result, index) => (
              <div key={index} className="result-item">
                {searchType === 'clinic' ? (
                  <div className="clinic-result">
                    <h4>{(result.item as Clinic).name_en}</h4>
                    {(result.item as Clinic).name_km && (
                      <p className="khmer-text">{(result.item as Clinic).name_km}</p>
                    )}
                    <div className="clinic-details">
                      <span>Location: {(result.item as Clinic).lat}, {(result.item as Clinic).lon}</span>
                      <span>Services: {(result.item as Clinic).services}</span>
                      <span>Phone: {(result.item as Clinic).phone}</span>
                      <span>Region: {(result.item as Clinic).region}</span>
                      {result.score && <span>Relevance: {(result.score * 100).toFixed(1)}%</span>}
                    </div>
                  </div>
                ) : (
                  <div className="faq-result">
                    <h4>{(result.item as FaqEntry).question}</h4>
                    <p className="faq-answer">{(result.item as FaqEntry).answer}</p>
                    <div className="faq-details">
                      <span>Topic: {(result.item as FaqEntry).topic}</span>
                      <span>Language: {(result.item as FaqEntry).lang === 'km' ? 'Khmer' : 'English'}</span>
                      {(result.item as FaqEntry).tags && (
                        <span>Tags: {(result.item as FaqEntry).tags}</span>
                      )}
                      {result.score && <span>Relevance: {(result.score * 100).toFixed(1)}%</span>}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

export default SearchPanel
