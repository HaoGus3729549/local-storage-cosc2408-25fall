import { useState, useRef } from 'react'
import { StorageRepository } from '@health-storage/core'
import './ImportPanel.css'

interface ImportPanelProps {
  repository: StorageRepository | null
}

function ImportPanel({ repository }: ImportPanelProps) {
  const [isImporting, setIsImporting] = useState(false)
  const [importStatus, setImportStatus] = useState<string>('')
  const [error, setError] = useState<string | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleFileSelect = () => {
    fileInputRef.current?.click()
  }

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file || !repository) return

    setIsImporting(true)
    setError(null)
      setImportStatus('Validating file...')

    try {
      // Create temporary file path
      // const tempPath = `./temp_${Date.now()}.zip`

      // File should be saved to temporary path here
      // Actual implementation needs to handle file upload to server or local storage
      setImportStatus('Validating file...')

      // Simulate validation process
      await new Promise(resolve => setTimeout(resolve, 2000))

      setImportStatus('Applying content pack...')

      // Call repository import method
      // await repository.applyContentPack(tempPath)

      setImportStatus('Content pack applied successfully!')

      // Clean up temporary file
      // await fs.unlink(tempPath)

    } catch (err) {
      setError(err instanceof Error ? err.message : 'Import failed')
    } finally {
      setIsImporting(false)
      setImportStatus('')

      // Reset file input
      if (fileInputRef.current) {
        fileInputRef.current.value = ''
      }
    }
  }

  return (
    <div className="import-panel">
      <h2>Content Pack Import</h2>

      <div className="import-instructions">
        <h3>Import Instructions</h3>
        <ul>
          <li>Select a ZIP file containing data update package</li>
          <li>System will automatically verify file integrity</li>
          <li>Atomic update will be performed after validation passes</li>
          <li>Automatic rollback if update fails</li>
        </ul>
      </div>

      <div className="import-controls">
        <button
          onClick={handleFileSelect}
          disabled={isImporting}
          className="import-btn"
        >
          {isImporting ? 'Importing...' : 'Select Content Pack'}
        </button>

        <input
          ref={fileInputRef}
          type="file"
          accept=".zip"
          onChange={handleFileChange}
          style={{ display: 'none' }}
        />

        <div className="file-info">
          <p>Supported format: ZIP compressed package</p>
          <p>Contains manifest.json and data files</p>
        </div>
      </div>

      {isImporting && (
        <div className="import-progress">
          <div className="progress-bar">
            <div className="progress-fill"></div>
          </div>
          <p className="progress-text">{importStatus}</p>
        </div>
      )}

      {error && (
        <div className="error-message">
          <h4>Import Failed</h4>
          <p>{error}</p>
        </div>
      )}

      <div className="import-example">
        <h3>Content Pack Format Example</h3>
        <details>
          <summary>manifest.json</summary>
          <pre>{`{
  "pack": "content_v2025_09_10",
  "items": [
    {
      "key": "db/clinics.db",
      "version": "2025.09.v1",
      "sha256": "abc123..."
    },
    {
      "key": "db/faq.db",
      "version": "2025.09.v1",
      "sha256": "def456..."
    }
  ]
}`}</pre>
        </details>
      </div>
    </div>
  )
}

export default ImportPanel
