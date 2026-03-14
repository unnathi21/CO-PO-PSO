import React from 'react';

const BLOOM_LEVELS = ['Remember', 'Understand', 'Apply', 'Analyze', 'Evaluate', 'Create'];

export default function QuestionMapping({ questionStructure, courseOutcomes, questionCoMapping, setQuestionCoMapping, onAutoMap, mappingLoading, error, success }) {
  const setMapping = (questionId, field, value) => {
    setQuestionCoMapping(prev => {
      const next = [...(prev || [])];
      let row = next.find(m => m.questionId === questionId);
      if (!row) {
        row = { questionId, coId: courseOutcomes[0]?.id || 'CO1', btLevel: 'Understand' };
        next.push(row);
      }
      const idx = next.findIndex(m => m.questionId === questionId);
      next[idx] = { ...next[idx], [field]: value };
      return next;
    });
  };

  const getMapping = (questionId) => {
    return questionCoMapping?.find(m => m.questionId === questionId) || { coId: courseOutcomes[0]?.id || 'CO1', btLevel: 'Understand' };
  };

  if (!questionStructure?.length) {
    return (
      <div className="form-section">
        <h2>3. Question–CO Mapping</h2>
        <p style={{ color: '#888' }}>Configure questions in the Exam Config tab first.</p>
      </div>
    );
  }

  return (
    <div className="form-section">
      <h2>3. Question–CO Mapping</h2>
      <p style={{ color: '#b0b0b0', marginBottom: 20 }}>
        Map each question to a Course Outcome and Bloom's Taxonomy level. Use Auto-map to analyze question text and suggest mappings.
      </p>
      {error && <div className="error"><strong>Error:</strong> {error}</div>}
      {success && <div className="success"><strong>Success:</strong> {success}</div>}
      <div style={{ marginBottom: 16 }}>
        <button className="btn btn-primary" onClick={onAutoMap} disabled={mappingLoading || !courseOutcomes?.length}>
          {mappingLoading ? 'Analyzing...' : 'Auto-map questions to COs'}
        </button>
      </div>
      <table className="matrix-table">
        <thead>
          <tr>
            <th>Question</th>
            <th>Question text</th>
            <th>CO</th>
            <th>Bloom's level</th>
          </tr>
        </thead>
        <tbody>
          {questionStructure.map(q => {
            const m = getMapping(q.questionId);
            return (
              <tr key={q.questionId}>
                <td><strong>{q.questionId}</strong></td>
                <td style={{ maxWidth: 300 }}>{q.text || '-'}</td>
                <td>
                  <select value={m.coId} onChange={e => setMapping(q.questionId, 'coId', e.target.value)} style={{ padding: 8, background: '#252525', color: '#e0e0e0', border: '1px solid #444', borderRadius: 6 }}>
                    {(courseOutcomes || []).map(co => <option key={co.id} value={co.id}>{co.id}</option>)}
                  </select>
                </td>
                <td>
                  <select value={m.btLevel} onChange={e => setMapping(q.questionId, 'btLevel', e.target.value)} style={{ padding: 8, background: '#252525', color: '#e0e0e0', border: '1px solid #444', borderRadius: 6 }}>
                    {BLOOM_LEVELS.map(bl => <option key={bl} value={bl}>{bl}</option>)}
                  </select>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
