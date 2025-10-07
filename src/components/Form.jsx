import React, { useEffect, useRef, useState } from 'react'

const EMPTY_ROW = {
  location: '',
  observation: '',
  action: '',
  informTo: '',
  picture: null,
  caption: ''
}

export default function Form({ value, onChange, onSubmitRow, onClearRows, editingRow, onCancelEdit }){
  const [row, setRow] = useState(EMPTY_ROW)
  const pictureInputRef = useRef(null)

  const set = (patch) => onChange({ ...value, ...patch })
  const isEditing = Boolean(editingRow)

  useEffect(() => {
    if(editingRow){
      setRow({
        location: editingRow.location ?? '',
        observation: editingRow.observation ?? '',
        action: editingRow.action ?? '',
        informTo: editingRow.informTo ?? '',
        picture: editingRow.picture ?? null,
        caption: editingRow.caption ?? ''
      })
      if(pictureInputRef.current){
        pictureInputRef.current.value = ''
      }
      return
    }
    setRow(EMPTY_ROW)
    if(pictureInputRef.current){
      pictureInputRef.current.value = ''
    }
  }, [editingRow])

  const handleSubmit = () => {
    const draft = {
      location: row.location.trim(),
      observation: row.observation.trim(),
      action: row.action.trim(),
      informTo: row.informTo.trim(),
      picture: row.picture,
      caption: row.caption.trim()
    }

    if(!draft.location || !draft.observation || !draft.action){
      window.alert('Location, Observation, and Suggested Action are required.')
      return
    }

    onSubmitRow(draft)
    setRow(EMPTY_ROW)
    if(pictureInputRef.current){
      pictureInputRef.current.value = ''
    }
  }

  const handlePic = (file) => {
    if(!file){
      setRow(r => ({ ...r, picture: null }))
      if(pictureInputRef.current){
        pictureInputRef.current.value = ''
      }
      return
    }
    const reader = new FileReader()
    reader.onload = () => setRow(r => ({...r, picture: reader.result}))
    reader.readAsDataURL(file)
  }

  return (
    <div className="card">
      <h2>Report Details</h2>
      <div className="form-grid">
        <label>
          Inspected Area
          <input type="text" value={value.inspectedArea} onChange={e=>set({inspectedArea:e.target.value})}/>
        </label>
        <label>
          Visited with
          <input type="text" value={value.visitedWith} onChange={e=>set({visitedWith:e.target.value})}/>
        </label>
        <label>
          Date
          <input type="date" value={value.date} onChange={e=>set({date:e.target.value})}/>
        </label>
        <label>
          Shift
          <input type="text" value={value.shift} onChange={e=>set({shift:e.target.value})}/>
        </label>
      </div>

      <h2 style={{marginTop: '1.5rem'}}>{isEditing ? 'Edit Observation' : 'Add Individual Observation'}</h2>
      <div className="form-grid">
        <label>
          Location
          <input type="text" value={row.location} onChange={e=>setRow(r=>({...r, location:e.target.value}))}/>
        </label>
        <label>
          Observation
          <textarea rows="3" value={row.observation} onChange={e=>setRow(r=>({...r, observation:e.target.value}))}/>
        </label>
        <label>
          Suggested Action
          <textarea rows="3" value={row.action} onChange={e=>setRow(r=>({...r, action:e.target.value}))}/>
        </label>
        <label>
          Inform To
          <input type="text" value={row.informTo} onChange={e=>setRow(r=>({...r, informTo:e.target.value}))}/>
        </label>
        <label>
          Picture
          <input ref={pictureInputRef} type="file" accept="image/*" onChange={e=>handlePic(e.target.files?.[0])}/>
        </label>
        <label>
          Picture Caption
          <input type="text" value={row.caption} onChange={e=>setRow(r=>({...r, caption:e.target.value}))}/>
        </label>
      </div>

      {row.picture && (
        <div style={{marginTop: '1rem', display: 'flex', alignItems: 'center', gap: '0.75rem'}}>
          <img src={row.picture} alt={row.caption || 'Selected'} style={{width: '96px', height: '80px', objectFit: 'cover', borderRadius: '0.5rem', border: '1px solid #d1d5db'}} />
          <button
            type="button"
            className="ghost"
            style={{fontSize: '0.875rem'}}
            onClick={() => {
              setRow(r => ({ ...r, picture: null }))
              if(pictureInputRef.current){
                pictureInputRef.current.value = ''
              }
            }}
          >
            Remove Picture
          </button>
        </div>
      )}

      <div className="entry-actions">
        <button type="button" onClick={handleSubmit} className="primary">
          {isEditing ? 'Update Row' : 'Add Row'}
        </button>
        {isEditing && (
          <button type="button" onClick={onCancelEdit} className="secondary">
            Cancel Edit
          </button>
        )}
        <button type="button" onClick={onClearRows} className="secondary">
          Clear All Rows
        </button>
      </div>
    </div>
  )
}
