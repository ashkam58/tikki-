import React, { useState } from 'react'

const COLS = [
  { key:'location', label:'Location' },
  { key:'observation', label:'Observation' },
  { key:'action', label:'Suggested Action' },
  { key:'informTo', label:'Inform To' },
  { key:'picture', label:'Picture URL' },
  { key:'caption', label:'Picture Caption' },
]

export default function BulkUpdater({ rows, onApply }){
  const [col, setCol] = useState('location')
  const [mode, setMode] = useState('update')
  const [blob, setBlob] = useState('')

  const apply = () => {
    const rawLines = blob.split('\n')
    if(rawLines.length === 0 || rawLines.every(line => !line.trim())){
      window.alert('Please provide at least one value before applying the bulk update.')
      return
    }
    const values = rawLines.map(line => line.trim())
    onApply({ mode, column: col, values })
  }

  return (
    <div className="card">
      <h2>Bulk Upload</h2>
      <div className="bulk-format-guide">
        <p><strong>Bulk update multiple rows at once:</strong></p>
        <ol>
          <li>Select the column you want to update</li>
          <li>Choose update mode (update existing or create new rows)</li>
          <li>Enter one value per line in the text area</li>
          <li>Click Apply to update the rows</li>
        </ol>
      </div>
      <div className="form-grid">
        <label>
          Select Column to Fill
          <select value={col} onChange={e=>setCol(e.target.value)}>
            {COLS.map(c => <option key={c.key} value={c.key}>{c.label}</option>)}
          </select>
        </label>
        <label>
          Upload Mode
          <select value={mode} onChange={e=>setMode(e.target.value)}>
            <option value="update">Update Existing Rows</option>
            <option value="create">Create New Rows</option>
          </select>
        </label>
        <label className="full-width">
          Column Data (One Value Per Line)
          <textarea 
            rows="6" 
            value={blob} 
            onChange={e=>setBlob(e.target.value)}
            placeholder="Enter values here, one per line..."
            style={{fontFamily: 'monospace'}}
          />
        </label>
      </div>
      <div className="entry-actions">
        <button onClick={apply} className="primary">Apply to Rows</button>
        <button onClick={()=>setBlob('')} className="secondary">Clear</button>
      </div>
    </div>
  )
}
