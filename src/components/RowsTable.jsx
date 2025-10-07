import React, { useMemo, useRef } from 'react'

const truncate = (value, limit = 60) => {
  if(!value) return ''
  return value.length > limit ? `${value.slice(0, limit)}...` : value
}

const formatDisplayDate = (iso) => {
  if(!iso) return ''
  const [year, month, day] = iso.split('-')
  if(!year || !month || !day) return iso
  return `${parseInt(day, 10)}-${parseInt(month, 10)}-${year}`
}

export default function RowsTable({
  rows,
  onRemove,
  onEdit,
  onReplacePicture,
  onRemovePicture,
  theme = 'default',
  report,
  pageSettings
}){
  const fileInputs = useRef({})

  const header = useMemo(() => ({
    inspectedArea: report?.inspectedArea ?? '',
    visitedWith: report?.visitedWith ?? '',
    date: report?.date ?? '',
    shift: report?.shift ?? ''
  }), [report])

  const triggerFileDialog = (rowId) => {
    const input = fileInputs.current[rowId]
    if(input){
      input.click()
    }
  }

  const handleFileChange = (rowId, file) => {
    if(file && onReplacePicture){
      onReplacePicture(rowId, file)
    }
  }

  const rowsPerPage = Math.max(1, pageSettings?.rowsPerPage ?? rows.length)
  const imageHeight = pageSettings?.imageHeight ?? 180
  const pages = useMemo(() => {
    if(!rows.length) return [[]]
    const chunks = []
    for(let i = 0; i < rows.length; i += rowsPerPage){
      chunks.push(rows.slice(i, i + rowsPerPage))
    }
    return chunks
  }, [rows, rowsPerPage])

  return (
    <div className="report-wrapper" style={{ '--picture-height': `${imageHeight}px` }}>
      <div className="entry-summary card">
        <div className="entry-summary-header">
          <h2>Entry Summary</h2>
          <span className="entry-count">{rows.length}</span>
        </div>
        {rows.length ? (
          <ul>
            {rows.map((row, index) => (
              <li key={row.id}>
                <span>{index + 1}. {truncate(row.location)}</span>
                <span className="row-actions">
                  <button type="button" className="edit" onClick={() => onEdit?.(row.id)}>Edit</button>
                  <button type="button" className="remove" onClick={() => onRemove(row.id)}>Delete</button>
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="helper-text">No entries added yet. Use the form to create your first observation.</p>
        )}
      </div>

      <div className={`report theme-${theme ?? 'default'}`}>
        {pages.map((chunk, pageIndex) => (
          <div className="report-page" key={`page-${pageIndex}`}>
            <div className="page-title non-print">
              <h1>Daily Inspection Report</h1>
            </div>
            <div className="report-header">
              <div className="header-item">
                <span className="label">Area Inspected</span>
                <span className="value">{header.inspectedArea || '\u00A0'}</span>
              </div>
              <div className="header-item">
                <span className="label">Visited With</span>
                <span className="value">{header.visitedWith || '\u00A0'}</span>
              </div>
              <div className="header-item">
                <span className="label">Date</span>
                <span className="value">{formatDisplayDate(header.date) || '\u00A0'}</span>
              </div>
              <div className="header-item">
                <span className="label">Shift</span>
                <span className="value">{header.shift ? `Shift - ${header.shift}` : '\u00A0'}</span>
              </div>
            </div>

            <table className="report-table">
              <thead>
                <tr>
                  <th className="col-sno">S.NO</th>
                  <th className="col-picture">Picture</th>
                  <th className="col-location">Location</th>
                  <th className="col-observation">Observation</th>
                  <th className="col-suggested">Suggested Action</th>
                  <th className="col-inform">Inform To</th>
                </tr>
              </thead>
              <tbody>
                {chunk.length ? chunk.map((row, index) => {
                  const absoluteIndex = pageIndex * rowsPerPage + index
                  return (
                    <tr key={row.id}>
                      <td className="sno-cell" data-label="S.NO">
                        <span className="sno-index">{absoluteIndex + 1}.</span>
                        <div className="non-print">
                          <button type="button" className="edit" onClick={() => onEdit?.(row.id)}>Edit</button>
                          <button type="button" className="remove" onClick={() => onRemove(row.id)}>Delete</button>
                        </div>
                      </td>
                      <td className="picture-cell" data-label="Picture">
                        <div className="picture-wrapper">
                          {row.picture ? (
                            <img src={row.picture} alt={row.caption || `Row ${absoluteIndex + 1} picture`} />
                          ) : (
                            <span className="no-image">No image</span>
                          )}
                        </div>
                        <div className="picture-upload-container non-print">
                          <button type="button" className="picture-upload-btn" onClick={() => triggerFileDialog(row.id)}>
                            {row.picture ? 'Change Image' : 'Upload Image'}
                          </button>
                          {row.picture ? (
                            <button type="button" className="picture-upload-btn remove" onClick={() => onRemovePicture?.(row.id)}>
                              Remove Image
                            </button>
                          ) : null}
                        </div>
                        <input
                          type="file"
                          accept="image/*"
                          ref={el => {
                            if(el){
                              fileInputs.current[row.id] = el
                            }else{
                              delete fileInputs.current[row.id]
                            }
                          }}
                          style={{ display: 'none' }}
                          onChange={event => {
                            const file = event.target.files?.[0] ?? null
                            if(file){
                              handleFileChange(row.id, file)
                            }
                            event.target.value = ''
                          }}
                        />
                        {row.caption ? <div className="picture-caption">{row.caption}</div> : null}
                      </td>
                      <td className="location-cell text-cell" data-label="Location">{row.location}</td>
                      <td className="observation-cell text-cell" data-label="Observation">{row.observation}</td>
                      <td className="suggested-cell text-cell" data-label="Suggested Action">{row.action}</td>
                      <td className="inform-cell text-cell" data-label="Inform To">{row.informTo}</td>
                    </tr>
                  )
                }) : (
                  <tr>
                    <td colSpan={6}>
                      <p className="helper-text">Add rows using the form to see them here.</p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        ))}
      </div>
    </div>
  )
}
