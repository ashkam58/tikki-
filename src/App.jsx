import React, { useMemo, useState } from 'react'
import Form from './components/Form.jsx'
import RowsTable from './components/RowsTable.jsx'
import BulkUpdater from './components/BulkUpdater.jsx'
import { generatePdf } from './lib/pdf.js'
import { generateDocx } from './lib/docx.js'

const THEMES = {
  default: 'Default (Blue)',
  modern: 'Modern (Teal)',
  minimal: 'Minimal (Clean)',
  compact: 'Compact (Dense)',
  corporate: 'Corporate (Navy/Grey)',
  slate: 'Slate (Charcoal)',
  green: 'Corporate Green',
  mono: 'Monochrome',
}

export default function App(){
  const [report, setReport] = useState({
    inspectedArea: '',
    visitedWith: '',
    date: '',
    shift: '',
    rows: []
  })
  const [theme, setTheme] = useState('default')
  const [editingRowId, setEditingRowId] = useState(null)
  const [pageSettings, setPageSettings] = useState({
    rowsPerPage: 4,
    imageHeight: 220
  })

  const addRow = (row) => {
    setReport(r => ({...r, rows: [...r.rows, { id: crypto.randomUUID(), ...row }]}))
  }
  const clearRows = () => setReport(r => ({...r, rows: []}))
  const updateRow = (id, patch) => {
    setReport(r => ({...r, rows: r.rows.map(row => row.id === id ? {...row, ...patch} : row)}))
  }
  const removeRow = (id) => {
    setReport(r => ({...r, rows: r.rows.filter(row => row.id !== id)}))
  }

  const editingRow = useMemo(() => {
    if(!editingRowId) return null
    return report.rows.find(row => row.id === editingRowId) ?? null
  }, [editingRowId, report.rows])

  const handleSubmitRow = (row) => {
    if(editingRow){
      updateRow(editingRow.id, row)
      setEditingRowId(null)
      return
    }
    addRow(row)
  }

  const handleRemoveRow = (id) => {
    removeRow(id)
    if(editingRowId === id){
      setEditingRowId(null)
    }
  }

  const readFileAsDataUrl = (file) => new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = () => reject(reader.error ?? new Error('Unable to read file'))
    reader.readAsDataURL(file)
  })

  const handleReplacePicture = async (rowId, file) => {
    if(!file){
      updateRow(rowId, { picture: null, caption: '' })
      return
    }
    try{
      const imageData = await readFileAsDataUrl(file)
      const existing = report.rows.find(r => r.id === rowId)
      const nextCaption = window.prompt('Enter a caption for this image (optional):', existing?.caption ?? '')
      updateRow(rowId, {
        picture: imageData,
        caption: typeof nextCaption === 'string' ? nextCaption.trim() : (existing?.caption ?? '')
      })
    }catch(error){
      console.error(error)
      window.alert('Something went wrong while loading the image. Please try again.')
    }
  }

  const handleRemovePicture = (rowId) => {
    updateRow(rowId, { picture: null, caption: '' })
  }

  const handleBulkApply = ({ mode, column, values }) => {
    if(!Array.isArray(values) || values.length === 0){
      return
    }
    if(mode === 'update'){
      setReport(r => ({
        ...r,
        rows: r.rows.map((row, idx) => {
          const nextValue = values[idx] ?? values[values.length - 1] ?? ''
          if(column === 'picture'){
            return { ...row, picture: nextValue || null }
          }
          if(column === 'caption'){
            return { ...row, caption: nextValue }
          }
          return { ...row, [column]: nextValue }
        })
      }))
      return
    }

    const newRows = values
      .map((value, idx) => {
        const trimmed = value.trim()
        if(!trimmed) return null
        const blankRow = {
          id: crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${idx}-${Math.random()}`,
          location: '',
          observation: '',
          action: '',
          informTo: '',
          picture: null,
          caption: ''
        }
        if(column === 'picture'){
          return { ...blankRow, picture: trimmed }
        }
        if(column === 'caption'){
          return { ...blankRow, caption: trimmed }
        }
        return { ...blankRow, [column]: trimmed }
      })
      .filter(Boolean)

    if(newRows.length){
      setReport(r => ({ ...r, rows: [...r.rows, ...newRows] }))
    }
  }

  const handlePdf = async () => {
    const blob = await generatePdf(report, { theme, pageSettings })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `inspection-report-${Date.now()}.pdf`
    a.click()
    URL.revokeObjectURL(url)
  }

  const handleDocx = async () => {
    const blob = await generateDocx(report, { theme, pageSettings })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `inspection-report-${Date.now()}.docx`
    a.click()
    URL.revokeObjectURL(url)
  }

  const generateDummyData = () => {
    const dummyReport = {
      inspectedArea: 'Construction Site - Building A',
      visitedWith: 'John Smith, Safety Inspector',
      date: '2025-10-07',
      shift: 'Morning Shift (8:00 AM - 4:00 PM)'
    }
    
    const dummyRows = [
      {
        id: crypto.randomUUID(),
        location: 'Main Entrance Scaffolding',
        observation: 'Loose handrail connections observed on the third level scaffolding platform. Workers are at risk of fall hazards.',
        action: 'Tighten all handrail connections immediately. Inspect entire scaffolding structure for similar issues. Restrict access until repairs are completed.',
        informTo: 'Site Supervisor, Safety Team',
        picture: null,
        caption: ''
      },
      {
        id: crypto.randomUUID(),
        location: 'Electrical Panel Room',
        observation: 'Electrical panel door left open with exposed wiring. Missing warning signs and barriers around high voltage equipment.',
        action: 'Close and lock electrical panel immediately. Install proper warning signage and safety barriers. Schedule electrical safety training for all personnel.',
        informTo: 'Electrical Contractor, Site Manager',
        picture: null,
        caption: ''
      },
      {
        id: crypto.randomUUID(),
        location: 'Material Storage Area',
        observation: 'Heavy materials stacked beyond safe height limits. No securing straps or barriers to prevent material collapse.',
        action: 'Reduce stack height to comply with safety standards. Install securing straps and safety barriers. Implement proper material handling procedures.',
        informTo: 'Warehouse Supervisor, Safety Officer',
        picture: null,
        caption: ''
      },
      {
        id: crypto.randomUUID(),
        location: 'Worker Break Area',
        observation: 'First aid kit is missing essential supplies. Emergency contact information is outdated and not clearly visible.',
        action: 'Restock first aid kit with all required medical supplies. Update and post current emergency contact information prominently.',
        informTo: 'HR Department, Site Safety Coordinator',
        picture: null,
        caption: ''
      }
    ]

    setReport({ ...dummyReport, rows: dummyRows })
  }

  return (
    <div>
      <div className="app-header">
        <h1>Inspection Report Builder</h1>
        <p>Create professional inspection reports with ease</p>
      </div>

      <div className="app-layout">
        <div className="form-panel">
          <Form
            value={report}
            onChange={setReport}
            onSubmitRow={handleSubmitRow}
            onClearRows={() => {
              clearRows()
              setEditingRowId(null)
            }}
            editingRow={editingRow}
            onCancelEdit={() => setEditingRowId(null)}
          />
          <BulkUpdater rows={report.rows} onApply={(updates) => {
            handleBulkApply(updates)
          }} />
        </div>

        <div className="preview-panel">
          <div className="preview-toolbar">
            <div className="theme-picker">
              <span>Theme:</span>
              <select value={theme} onChange={e=>setTheme(e.target.value)}>
                {Object.keys(THEMES).map(k => <option key={k} value={k}>{THEMES[k]}</option>)}
              </select>
            </div>
            <div className="layout-picker">
              <span>Rows / page:</span>
              <select
                value={pageSettings.rowsPerPage}
                onChange={e => setPageSettings(prev => ({
                  ...prev,
                  rowsPerPage: Number(e.target.value)
                }))}
              >
                {[3,4,5,6,7,8].map(val => (
                  <option key={val} value={val}>{val}</option>
                ))}
              </select>
            </div>
            <div className="layout-picker">
              <span>Image size:</span>
              <select
                value={pageSettings.imageHeight}
                onChange={e => setPageSettings(prev => ({
                  ...prev,
                  imageHeight: Number(e.target.value)
                }))}
              >
                <option value={220}>Extra Large</option>
                <option value={180}>Large</option>
                <option value={150}>Medium</option>
                <option value={120}>Compact</option>
              </select>
            </div>
            <button onClick={generateDummyData} className="ghost">Add Sample Data</button>
            <button onClick={handlePdf} className="primary">Download PDF</button>
            <button onClick={handleDocx} className="secondary">Download DOCX</button>
          </div>
          <RowsTable
            rows={report.rows}
            onEdit={(id) => setEditingRowId(id)}
            onRemove={handleRemoveRow}
            onReplacePicture={handleReplacePicture}
            onRemovePicture={handleRemovePicture}
            theme={theme}
            report={report}
            pageSettings={pageSettings}
          />
        </div>
      </div>

      <div className="app-footer">
        <p>Professional Inspection Reports - Built with Care</p>
      </div>
    </div>
  )
}
