import React from 'react';

const EXAM_TYPES = [
  'Formative Assessment (T1)', 'Formative Assessment (T2)', 'Formative Assessment (T3)',
  'Formative Assessment (T4)', 'Formative Assessment (T5)', 'Summative Assessment'
];

export default function ExamConfig({ examType, setExamType, numExams, setNumExams, questionStructure, setQuestionStructure }) {
  const addQuestion = () => {
    const n = questionStructure.length + 1;
    setQuestionStructure([...questionStructure, { questionId: `Q${n}`, marks: 10, text: '' }]);
  };

  const removeQuestion = (index) => {
    if (questionStructure.length <= 1) return;
    const updated = questionStructure.filter((_, i) => i !== index).map((q, i) => ({ ...q, questionId: `Q${i + 1}` }));
    setQuestionStructure(updated);
  };

  const updateQuestion = (index, field, value) => {
    const up = [...questionStructure];
    up[index] = { ...up[index], [field]: value };
    if (field === 'questionId') up[index].questionId = value;
    setQuestionStructure(up);
  };

  return (
    <div className="form-section">
      <h2>2. Examination Configuration</h2>
      <p style={{ color: '#b0b0b0', marginBottom: 20 }}>
        Set exam type, number of exams, and question paper structure with marks per question.
      </p>

      <div className="form-group">
        <label>Type of Exam</label>
        <select value={examType} onChange={e => setExamType(e.target.value)} style={{ padding: 12, background: '#252525', color: '#e0e0e0', border: '2px solid rgba(255,255,255,0.1)', borderRadius: 8 }}>
          {EXAM_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
        </select>
      </div>
      <div className="form-group">
        <label>Number of exams conducted</label>
        <input type="number" min={1} max={20} value={numExams} onChange={e => setNumExams(Number(e.target.value) || 1)} style={{ padding: 12, background: '#252525', color: '#e0e0e0', border: '2px solid rgba(255,255,255,0.1)', borderRadius: 8 }} />
      </div>

      <h3 style={{ color: '#e0e0e0', marginBottom: 12 }}>Question Paper Structure</h3>
      <table className="matrix-table" style={{ marginBottom: 16 }}>
        <thead>
          <tr>
            <th>Question</th>
            <th>Marks</th>
            <th>Question text (optional)</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {questionStructure.map((q, i) => (
            <tr key={q.questionId}>
              <td><input type="text" value={q.questionId} onChange={e => updateQuestion(i, 'questionId', e.target.value)} style={{ width: 60, padding: 8, background: '#252525', color: '#e0e0e0', border: '1px solid #444' }} /></td>
              <td><input type="number" min={1} value={q.marks} onChange={e => updateQuestion(i, 'marks', Number(e.target.value) || 0)} style={{ width: 70, padding: 8, background: '#252525', color: '#e0e0e0', border: '1px solid #444' }} /></td>
              <td><input type="text" value={q.text || ''} onChange={e => updateQuestion(i, 'text', e.target.value)} placeholder="e.g., Explain stack operations" style={{ width: '100%', minWidth: 200, padding: 8, background: '#252525', color: '#e0e0e0', border: '1px solid #444' }} /></td>
              <td>{questionStructure.length > 1 && <button type="button" className="btn btn-danger" onClick={() => removeQuestion(i)}>Remove</button>}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <button className="btn btn-add" onClick={addQuestion}>+ Add Question</button>
    </div>
  );
}
