import { useState, useEffect } from 'react'
import { StorageRepository, VersionEntry } from '@health-storage/core'
import { NodeMockAdapter } from '@health-storage/adapter-node-mock'
import VersionPanel from '@components/VersionPanel'
import SearchPanel from '@components/SearchPanel'
import ImportPanel from '@components/ImportPanel'
import BenchmarkPanel from '@components/BenchmarkPanel'
import './App.css'

function App() {
  console.log('App component rendering...')
  const [repository, setRepository] = useState<StorageRepository | null>(null)
  const [versions, setVersions] = useState<VersionEntry[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    console.log('App useEffect triggered, calling initializeRepository')
    initializeRepository()
  }, [])

  const initializeRepository = async () => {
    console.log('initializeRepository called')
    try {
      setIsLoading(true)
      setError(null)
      console.log('Creating NodeMockAdapter...')

      const adapter = new NodeMockAdapter()
      console.log('NodeMockAdapter created, calling init...')

      await adapter.init({
        dbPath: './data/health_storage.db',
        debug: true
      })
      console.log('Adapter initialized successfully')

      setRepository(adapter)
      console.log('Repository set, getting versions...')

      const versionList = await adapter.listVersions()
      console.log('Versions retrieved:', versionList.length)
      setVersions(versionList)

    } catch (err) {
      console.error('Error in initializeRepository:', err)
      setError(err instanceof Error ? err.message : 'initialization failed')
    } finally {
      console.log('Setting isLoading to false')
      setIsLoading(false)
    }
  }

  const handleRollback = async (key: string) => {
    if (!repository) return

    try {
      await repository.rollback(key)
      const versionList = await repository.listVersions()
      setVersions(versionList)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'rollback failed')
    }
  }

  if (isLoading) {
    return (
      <div className="loading">
        <h2>Initializing...</h2>
        <p>Loading offline health storage system...</p>
      </div>
    )
  }

  if (error) {
    return (
      <div className="error">
        <h2>Initialization failed</h2>
        <p>{error}</p>
        <button onClick={initializeRepository}>Retry</button>
      </div>
    )
  }

  return (
    <div className="app">
      <header className="app-header">
        <h1>Offline Health Storage System - Debug Console</h1>
        <p>Cross-platform offline data storage and search demo</p>
      </header>

      <main className="app-main">
        <div className="panels-grid">
          {/* Version management panel */}
          <VersionPanel
            versions={versions}
            onRollback={handleRollback}
          />

          {/* Search panel */}
          <SearchPanel repository={repository} />

          {/* Import panel */}
          <ImportPanel repository={repository} />

          {/* Benchmark panel */}
          <BenchmarkPanel repository={repository} />
        </div>
      </main>

      <footer className="app-footer">
        <p>© 2025 Health Storage Team | Sprint 2 Demo</p>
      </footer>
    </div>
  )
}

export default App
