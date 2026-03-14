import React, { useState } from 'react';

const BLOOM_OPTIONS = ['Remember', 'Understand', 'Apply', 'Analyze', 'Evaluate', 'Create'];

export default function COGeneration({
  courseName,
  courseCode,
  setCourseName,
  setCourseCode,
  syllabusData,
  syllabusFile,
  onSyllabusUpload,
  onRemoveSyllabus,
  uploadingSyllabus,
  courseOutcomes,
  setCourseOutcomes,
  onGenerateCOs,
  generatingCOs,
  error,
  success,
  poData
}) {
  const addCO = () => {
    const next = `CO${courseOutcomes.length + 1}`;
    setCourseOutcomes([...courseOutcomes, { id: next, description: '', btLevel: 'Apply', kLevel: '3', mappedPOs: [], mappedPSOs: [] }]);
  };

  const removeCO = (index) => {
    if (courseOutcomes.length <= 1) return;
    const updated = courseOutcomes.filter((_, i) => i !== index).map((co, i) => ({ ...co, id: `CO${i + 1}` }));
    setCourseOutcomes(updated);
  };

  const updateCO = (index, field, value) => {
    const up = [...courseOutcomes];
    up[index] = { ...up[index], [field]: value };
    if (field === 'mappedPOs' || field === 'mappedPSOs') up[index][field] = Array.isArray(value) ? value : [];
    setCourseOutcomes(up);
  };

  const togglePO = (coIndex, poId) => {
    const co = courseOutcomes[coIndex];
    const arr = co.mappedPOs || [];
    const next = arr.includes(poId) ? arr.filter(x => x !== poId) : [...arr, poId];
    updateCO(coIndex, 'mappedPOs', next);
  };

  const togglePSO = (coIndex, psoId) => {
    const co = courseOutcomes[coIndex];
    const arr = co.mappedPSOs || [];
    const next = arr.includes(psoId) ? arr.filter(x => x !== psoId) : [...arr, psoId];
    updateCO(coIndex, 'mappedPSOs', next);
  };

  const poNumbers = poData?.poNumbers || [];
  const psoNumbers = poData?.psoNumbers || [];

  return (
    <div className="form-section">
      <h2>1. Course Outcome Generation</h2>
      <p style={{ color: '#b0b0b0', marginBottom: 20 }}>
        Upload syllabus and provide POs/PSOs. The system will generate 4–6 Course Outcomes aligned with Bloom's Taxonomy and map them to POs/PSOs.
      </p>

      {error && <div className="error"><strong>Error:</strong> {error}</div>}
      {success && <div className="success"><strong>Success:</strong> {success}</div>}

      <div className="form-group">
        <label>Course Name *</label>
        <input type="text" value={courseName} onChange={e => setCourseName(e.target.value)} placeholder="e.g., Data Structures" />
      </div>
      <div className="form-group">
        <label>Course Code *</label>
        <input type="text" value={courseCode} onChange={e => setCourseCode(e.target.value)} placeholder="e.g., CS301" />
      </div>
      <div className="form-group">
        <label>Course Syllabus (PDF, DOCX, TXT)</label>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <input
            type="file"
            accept=".pdf,.doc,.docx,.txt"
            onChange={onSyllabusUpload}
            disabled={uploadingSyllabus}
            style={{ flex: 1, minWidth: 200, padding: 10, background: '#252525', color: '#e0e0e0', border: '2px solid rgba(255,255,255,0.1)', borderRadius: 8 }}
          />
          {syllabusFile && (
            <>
              <span style={{ color: '#6bff8f' }}>✓ {syllabusFile.name}</span>
              <button type="button" className="btn btn-danger" onClick={onRemoveSyllabus}>Remove</button>
            </>
          )}
        </div>
        {uploadingSyllabus && <p style={{ color: '#667eea', marginTop: 8 }}>Uploading...</p>}
      </div>

      <div style={{ marginTop: 24, marginBottom: 24 }}>
        <button className="btn btn-primary" onClick={onGenerateCOs} disabled={generatingCOs || !courseName.trim() || !courseCode.trim()}>
          {generatingCOs ? 'Generating COs...' : 'Generate 4–6 Course Outcomes'}
        </button>
      </div>

      <h3 style={{ color: '#e0e0e0', marginBottom: 12 }}>Course Outcomes (editable)</h3>
      {courseOutcomes.map((co, index) => (
        <div key={co.id} className="co-item" style={{ marginBottom: 20 }}>
          <div className="co-item-header">
            <input type="text" value={co.id} readOnly style={{ width: 60, background: '#1a1a1a', color: '#667eea', fontWeight: 700 }} />
            <select
              value={co.btLevel}
              onChange={e => { const v = e.target.value; updateCO(index, 'btLevel', v); updateCO(index, 'kLevel', String(BLOOM_OPTIONS.indexOf(v) + 1)); }}
            >
              {BLOOM_OPTIONS.map(bl => <option key={bl} value={bl}>{bl}</option>)}
            </select>
            {courseOutcomes.length > 1 && <button className="btn btn-danger" onClick={() => removeCO(index)}>Remove</button>}
          </div>
          <textarea
            value={co.description}
            onChange={e => updateCO(index, 'description', e.target.value)}
            placeholder={`Description for ${co.id}`}
            rows={3}
            style={{ width: '100%', padding: 12, background: '#1f1f1f', color: '#e0e0e0', border: '2px solid rgba(255,255,255,0.1)', borderRadius: 8, marginBottom: 12 }}
          />
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 8 }}>
            <span style={{ color: '#888' }}>Map to POs:</span>
            {poNumbers.map(po => (
              <label key={po} style={{ display: 'flex', alignItems: 'center', gap: 4, cursor: 'pointer' }}>
                <input type="checkbox" checked={(co.mappedPOs || []).includes(po)} onChange={() => togglePO(index, po)} />
                {po}
              </label>
            ))}
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
            <span style={{ color: '#888' }}>Map to PSOs:</span>
            {psoNumbers.map(pso => (
              <label key={pso} style={{ display: 'flex', alignItems: 'center', gap: 4, cursor: 'pointer' }}>
                <input type="checkbox" checked={(co.mappedPSOs || []).includes(pso)} onChange={() => togglePSO(index, pso)} />
                {pso}
              </label>
            ))}
          </div>
        </div>
      ))}
      <button className="btn btn-add" onClick={addCO}>+ Add CO</button>
    </div>
  );
}
