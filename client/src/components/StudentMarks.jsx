import React, { useMemo } from 'react';

export default function StudentMarks({ questionStructure, studentMarks, setStudentMarks, error, success }) {
  const columns = useMemo(() => questionStructure?.map(q => q.questionId) || [], [questionStructure]);

  const addStudent = () => {
    const n = studentMarks.length + 1;
    const marks = {};
    columns.forEach(qId => { marks[qId] = 0; });
    setStudentMarks([...studentMarks, { studentId: `S${n}`, marks }]);
  };

  const removeStudent = (index) => {
    setStudentMarks(studentMarks.filter((_, i) => i !== index));
  };

  const updateMark = (studentIndex, questionId, value) => {
    const up = [...studentMarks];
    if (!up[studentIndex].marks) up[studentIndex].marks = {};
    up[studentIndex].marks[questionId] = value === '' ? 0 : Number(value);
    setStudentMarks(up);
  };

  const updateStudentId = (index, value) => {
    const up = [...studentMarks];
    up[index] = { ...up[index], studentId: value };
    setStudentMarks(up);
  };

  const handlePaste = (e) => {
    const text = e.clipboardData?.getData('text') || '';
    const lines = text.split(/\r?\n/).filter(l => l.trim());
    if (lines.length < 2) return;
    const header = lines[0].split(/\t/).map(h => h.trim());
    const qIds = header.slice(1);
    const rows = lines.slice(1).map(line => {
      const cells = line.split(/\t/);
      const studentId = cells[0]?.trim() || `S${studentMarks.length + 1}`;
      const marks = {};
      qIds.forEach((qId, i) => { marks[qId] = Number(cells[i + 1]) || 0; });
      return { studentId, marks };
    });
    setStudentMarks(prev => [...prev, ...rows]);
    e.preventDefault();
  };

  if (!columns.length) {
    return (
      <div className="form-section">
        <h2>4. Student Marks Input</h2>
        <p style={{ color: '#888' }}>Configure questions in Exam Config first.</p>
      </div>
    );
  }

  return (
    <div className="form-section">
      <h2>4. Student Marks Input</h2>
      <p style={{ color: '#b0b0b0', marginBottom: 20 }}>
        Enter or paste student-wise marks for each question (e.g. from Excel: Student ID in first column, then Q1, Q2, ...).
      </p>
      {error && <div className="error"><strong>Error:</strong> {error}</div>}
      {success && <div className="success"><strong>Success:</strong> {success}</div>}
      <div style={{ marginBottom: 12 }}>
        <button className="btn btn-add" onClick={addStudent}>+ Add student row</button>
        <span style={{ marginLeft: 12, color: '#888' }}>Or paste from Excel (Student ID	Q1	Q2	...)</span>
      </div>
      <div onPaste={handlePaste} style={{ overflowX: 'auto' }}>
        <table className="matrix-table">
          <thead>
            <tr>
              <th>Student</th>
              {columns.map(qId => <th key={qId}>{qId}</th>)}
              <th></th>
            </tr>
          </thead>
          <tbody>
            {studentMarks.map((row, i) => (
              <tr key={i}>
                <td>
                  <input type="text" value={row.studentId || ''} onChange={e => updateStudentId(i, e.target.value)} placeholder="ID" style={{ width: 80, padding: 8, background: '#252525', color: '#e0e0e0', border: '1px solid #444' }} />
                </td>
                {columns.map(qId => (
                  <td key={qId}>
                    <input type="number" min={0} value={row.marks?.[qId] ?? ''} onChange={e => updateMark(i, qId, e.target.value)} style={{ width: 60, padding: 6, background: '#252525', color: '#e0e0e0', border: '1px solid #444' }} />
                  </td>
                ))}
                <td><button type="button" className="btn btn-danger" onClick={() => removeStudent(i)}>Remove</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
