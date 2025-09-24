import { useState } from 'react'
import { VersionEntry } from '@health-storage/core'
import './VersionPanel.css'

interface VersionPanelProps {
  versions: VersionEntry[]
  onRollback: (key: string) => void
}

function VersionPanel({ versions, onRollback }: VersionPanelProps) {
  const [rollbackKey, setRollbackKey] = useState('')

  const handleRollback = () => {
    if (rollbackKey) {
      onRollback(rollbackKey)
      setRollbackKey('')
    }
  }

  const formatDate = (timestamp: number) => {
    return new Date(timestamp * 1000).toLocaleString('en-US')
  }

  return (
    <div className="version-panel">
      <h2>Version Management</h2>

      <div className="versions-list">
        <h3>Current Version Information</h3>
        {versions.length === 0 ? (
          <p className="no-versions">No version information available</p>
        ) : (
          <div className="versions-table">
            <div className="table-header">
              <div>Resource Path</div>
              <div>Version</div>
              <div>Checksum</div>
              <div>Update Time</div>
              <div>Actions</div>
            </div>
            {versions.map((version, index) => (
              <div key={index} className="table-row">
                <div className="resource-key">{version.key}</div>
                <div className="version">{version.version}</div>
                <div className="checksum">
                  {version.checksum.substring(0, 8)}...
                </div>
                <div className="updated-at">
                  {formatDate(version.updated_at)}
                </div>
                <div className="actions">
                  <button
                    className="rollback-btn"
                    onClick={() => setRollbackKey(version.key)}
                  >
                    Rollback
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {rollbackKey && (
        <div className="rollback-confirmation">
          <p>Confirm rollback to version: <strong>{rollbackKey}</strong></p>
          <div className="confirmation-buttons">
            <button
              className="confirm-rollback"
              onClick={handleRollback}
            >
              Confirm Rollback
            </button>
            <button
              className="cancel-rollback"
              onClick={() => setRollbackKey('')}
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  )
}

export default VersionPanel
