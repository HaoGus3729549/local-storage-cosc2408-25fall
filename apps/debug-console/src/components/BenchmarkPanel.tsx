import { useState } from 'react'
import { StorageRepository } from '@health-storage/core'
import './BenchmarkPanel.css'

interface BenchmarkPanelProps {
  repository: StorageRepository | null
}

interface BenchmarkResult {
  operation: string
  p50: number
  p95: number
  count: number
}

function BenchmarkPanel({ repository }: BenchmarkPanelProps) {
  const [isRunning, setIsRunning] = useState(false)
  const [results, setResults] = useState<BenchmarkResult[]>([])
  const [iterations, setIterations] = useState(10)
  const [error, setError] = useState<string | null>(null)

  const testQueries = [
    { type: 'clinic', query: 'hospital', region: 'phnom_penh' },
    { type: 'clinic', query: 'emergency', region: undefined },
    { type: 'clinic', query: 'clinic', region: 'siem_reap' },
    { type: 'faq', query: 'fever', lang: 'en' as const },
    { type: 'faq', query: 'headache', lang: 'en' as const },
    { type: 'faq', query: 'medicine', lang: 'km' as const },
    { type: 'faq', query: 'doctor', lang: 'en' as const },
    { type: 'synonym', query: 'fever', lang: 'en' as const },
    { type: 'synonym', query: 'headache', lang: 'km' as const },
    { type: 'geospatial', bounds: [11.5, 104.9, 11.6, 105.0] }
  ]

  const runBenchmark = async () => {
    if (!repository) return

    setIsRunning(true)
    setError(null)
    setResults([])

    try {
      const benchmarkResults: BenchmarkResult[] = []

      for (let i = 0; i < iterations; i++) {
        for (const testQuery of testQueries) {
          const startTime = performance.now()

          try {
            if (testQuery.type === 'clinic') {
              await repository.searchClinics(testQuery.query!, testQuery.region || '')
            } else if (testQuery.type === 'faq') {
              await repository.searchFaq(testQuery.query!, testQuery.lang!)
            } else if (testQuery.type === 'synonym') {
              await repository.expandTerms(testQuery.query!, testQuery.lang!)
            } else if (testQuery.type === 'geospatial') {
              await repository.getClinicsInBounds(testQuery.bounds as [number, number, number, number])
            }
          } catch (err) {
            // Ignore individual query errors and continue with other tests
          }

          const endTime = performance.now()
          const latency = endTime - startTime

          // Find or create result entry
          const existingResult = benchmarkResults.find(r => r.operation === `${testQuery.type}:${testQuery.query}`)
          if (existingResult) {
            existingResult.count++
            // Simple P50/P95 calculation (more accurate algorithm should be used in practice)
            const latencies = [...existingResult.p50.toString().split(',').map(Number), latency].sort((a, b) => a - b)
            existingResult.p50 = latencies[Math.floor(latencies.length * 0.5)]
            existingResult.p95 = latencies[Math.floor(latencies.length * 0.95)]
          } else {
            benchmarkResults.push({
              operation: `${testQuery.type}:${testQuery.query}`,
              p50: latency,
              p95: latency,
              count: 1
            })
          }
        }
      }

      setResults(benchmarkResults)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Benchmark test failed')
    } finally {
      setIsRunning(false)
    }
  }

  const exportResults = () => {
    const dataStr = JSON.stringify(results, null, 2)
    const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr)

    const exportFileDefaultName = `benchmark_results_${new Date().toISOString().slice(0, 19).replace(/:/g, '-')}.json`

    const linkElement = document.createElement('a')
    linkElement.setAttribute('href', dataUri)
    linkElement.setAttribute('download', exportFileDefaultName)
    linkElement.click()
  }

  const formatOperation = (operation: string) => {
    const [type, query] = operation.split(':')
    const typeLabels: Record<string, string> = {
      clinic: 'Clinic Search',
      faq: 'FAQ Search',
      synonym: 'Synonym Expansion',
      geospatial: 'Geospatial Query'
    }
    return `${typeLabels[type] || type}: ${query}`
  }

  return (
    <div className="benchmark-panel">
      <h2>Performance Benchmark Test</h2>

      <div className="benchmark-controls">
        <div className="control-group">
          <label>Test Iterations:</label>
          <input
            type="number"
            value={iterations}
            onChange={(e) => setIterations(parseInt(e.target.value) || 10)}
            min="1"
            max="100"
            disabled={isRunning}
          />
        </div>

        <button
          onClick={runBenchmark}
          disabled={isRunning || !repository}
          className="benchmark-btn"
        >
          {isRunning ? 'Running...' : 'Run Benchmark Test'}
        </button>
      </div>

      <div className="test-info">
        <h3>Test Items</h3>
        <ul>
          <li>Clinic Search: hospital, emergency, clinic</li>
          <li>FAQ Search: fever, headache, medicine, doctor</li>
          <li>Synonym Expansion: fever, headache</li>
          <li>Geospatial Query: Phnom Penh area bounding box</li>
        </ul>
      </div>

      {error && (
        <div className="error-message">
          <p>Error: {error}</p>
        </div>
      )}

      {results.length > 0 && (
        <div className="benchmark-results">
          <div className="results-header">
            <h3>Test Results</h3>
            <button onClick={exportResults} className="export-btn">
              Export JSON
            </button>
          </div>

          <div className="results-table">
            <div className="table-header">
              <div>Operation Type</div>
              <div>P50 Latency</div>
              <div>P95 Latency</div>
              <div>Execution Count</div>
            </div>
            {results.map((result, index) => (
              <div key={index} className="table-row">
                <div className="operation">
                  {formatOperation(result.operation)}
                </div>
                <div className="p50">
                  {result.p50.toFixed(2)}ms
                </div>
                <div className="p95">
                  {result.p95.toFixed(2)}ms
                </div>
                <div className="count">
                  {result.count}
                </div>
              </div>
            ))}
          </div>

          <div className="results-summary">
            <h4>Performance Summary</h4>
            <div className="summary-stats">
              <div className="stat">
                <span className="stat-label">Average P50:</span>
                <span className="stat-value">
                  {(results.reduce((sum, r) => sum + r.p50, 0) / results.length).toFixed(2)}ms
                </span>
              </div>
              <div className="stat">
                <span className="stat-label">Average P95:</span>
                <span className="stat-value">
                  {(results.reduce((sum, r) => sum + r.p95, 0) / results.length).toFixed(2)}ms
                </span>
              </div>
              <div className="stat">
                <span className="stat-label">Fastest Operation:</span>
                <span className="stat-value">
                  {formatOperation(results.reduce((min, r) => r.p50 < min.p50 ? r : min, results[0]).operation)}
                </span>
              </div>
              <div className="stat">
                <span className="stat-label">Slowest Operation:</span>
                <span className="stat-value">
                  {formatOperation(results.reduce((max, r) => r.p95 > max.p95 ? r : max, results[0]).operation)}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default BenchmarkPanel
