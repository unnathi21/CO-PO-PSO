import React, { useState, useEffect } from 'react';
import './index.css';
import COGeneration from './components/COGeneration.jsx';
import ExamConfig from './components/ExamConfig.jsx';
import QuestionMapping from './components/QuestionMapping.jsx';
import StudentMarks from './components/StudentMarks.jsx';
import AttainmentReports from './components/AttainmentReports.jsx';

const TABS = ['CO Generation', 'Exam Config', 'Q–CO Mapping', 'Student Marks', 'Attainment & Reports'];

/** Parse fetch response as JSON; if server returns HTML (e.g. 404/502), throw a clear error. */
async function parseJsonResponse(response) {
  const text = await response.text();
  const contentType = response.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    if (response.ok) throw new Error('Server returned invalid response (not JSON).');
    throw new Error('Backend may be unavailable or returned an error. Make sure the server is running (e.g. node server/index.js on port 5001 or 5010).');
  }
  try {
    return text ? JSON.parse(text) : {};
  } catch {
    throw new Error('Backend may be unavailable or returned an error. Make sure the server is running.');
  }
}

function App() {
  const [activeTab, setActiveTab] = useState(0);
  const [courseName, setCourseName] = useState('');
  const [courseCode, setCourseCode] = useState('');
  const [syllabusData, setSyllabusData] = useState(null);
  const [syllabusFile, setSyllabusFile] = useState(null);
  const [uploadingSyllabus, setUploadingSyllabus] = useState(false);
  const [courseOutcomes, setCourseOutcomes] = useState([{ id: 'CO1', description: '', btLevel: 'Apply', kLevel: '3', mappedPOs: [], mappedPSOs: [] }]);
  const [examType, setExamType] = useState('Formative Assessment (T1)');
  const [numExams, setNumExams] = useState(1);
  const [questionStructure, setQuestionStructure] = useState([{ questionId: 'Q1', marks: 10, text: '' }]);
  const [questionCoMapping, setQuestionCoMapping] = useState([]);
  const [studentMarks, setStudentMarks] = useState([]);
  const [coAttainment, setCoAttainment] = useState(null);
  const [poAttainment, setPoAttainment] = useState(null);
  const [psoAttainment, setPsoAttainment] = useState(null);
  const [poData, setPOData] = useState(null);
  const [matrixResult, setMatrixResult] = useState(null);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [loading, setLoading] = useState(false);
  const [generatingCOs, setGeneratingCOs] = useState(false);
  const [mappingLoading, setMappingLoading] = useState(false);
  const [calculating, setCalculating] = useState(false);

  const API_URL = import.meta.env.VITE_API_URL || '';

  useEffect(() => {
    fetch(`${API_URL}/api/po-data`)
      .then(async res => {
        const data = await parseJsonResponse(res);
        if (!res.ok) throw new Error(data.error || 'Failed to load PO data');
        return data;
      })
      .then(data => setPOData(data))
      .catch(err => {
        console.error('Error fetching PO data:', err);
        setError(err.message || 'Failed to load Program Outcomes data');
      });
  }, []);

  const clearMessages = () => {
    setError(null);
    setSuccess(null);
  };

  const handleSyllabusUpload = async (event) => {
    const file = event.target.files[0];
    if (!file) return;
    const allowedTypes = ['application/pdf', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'application/msword', 'text/plain'];
    if (!allowedTypes.includes(file.type)) {
      setError('Invalid file type. Please upload PDF, DOCX, DOC, or TXT.');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setError('File size too large. Maximum 10MB.');
      return;
    }
    setUploadingSyllabus(true);
    setError(null);
    try {
      const formData = new FormData();
      formData.append('syllabus', file);
      const response = await fetch(`${API_URL}/api/upload-syllabus`, { method: 'POST', body: formData });
      const result = await parseJsonResponse(response);
      if (!response.ok) throw new Error(result.error || 'Failed to upload syllabus');
      setSyllabusFile(file);
      setSyllabusData(result.syllabusData);
      setSuccess('Syllabus uploaded successfully.');
    } catch (err) {
      setError(err.message || 'Failed to upload syllabus');
      setSyllabusFile(null);
      setSyllabusData(null);
    } finally {
      setUploadingSyllabus(false);
    }
  };

  const handleGenerateCOs = async () => {
    setGeneratingCOs(true);
    clearMessages();
    try {
      const response = await fetch(`${API_URL}/api/generate-cos`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ courseName, courseCode, syllabusData })
      });
      const result = await parseJsonResponse(response);
      if (!response.ok) throw new Error(result.error || 'Failed to generate COs');
      if (result.courseOutcomes?.length) {
        setCourseOutcomes(result.courseOutcomes);
        setSuccess(`Generated ${result.courseOutcomes.length} Course Outcomes.`);
      }
    } catch (err) {
      setError(err.message || 'Failed to generate COs');
    } finally {
      setGeneratingCOs(false);
    }
  };

  const handleAutoMapQuestions = async () => {
    setMappingLoading(true);
    clearMessages();
    try {
      const response = await fetch(`${API_URL}/api/map-questions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          questions: questionStructure.map(q => ({ id: q.questionId, text: q.text, marks: q.marks })),
          courseOutcomes: courseOutcomes.map(co => ({ id: co.id, description: co.description }))
        })
      });
      const result = await parseJsonResponse(response);
      if (!response.ok) throw new Error(result.error || 'Failed to map questions');
      if (result.mappings?.length) {
        setQuestionCoMapping(result.mappings);
        setSuccess('Question–CO mapping updated.');
      }
    } catch (err) {
      setError(err.message || 'Failed to map questions');
    } finally {
      setMappingLoading(false);
    }
  };

  const handleCalculateAttainment = async () => {
    setCalculating(true);
    clearMessages();
    try {
      const coPoPsoMatrix = {};
      courseOutcomes.forEach(co => {
        coPoPsoMatrix[co.id] = {};
        (co.mappedPOs || []).forEach(po => { coPoPsoMatrix[co.id][po] = 2; });
        (co.mappedPSOs || []).forEach(pso => { coPoPsoMatrix[co.id][pso] = 2; });
      });
      const fullMapping = questionStructure.map(q => {
        const m = questionCoMapping.find(mp => mp.questionId === q.questionId);
        return m ? { questionId: q.questionId, coId: m.coId } : { questionId: q.questionId, coId: courseOutcomes[0]?.id || 'CO1' };
      });
      const payload = {
        studentMarks: studentMarks.map(s => ({ studentId: s.studentId, marks: s.marks })),
        questionStructure: questionStructure.map(q => ({ questionId: q.questionId, marks: q.marks })),
        questionCoMapping: fullMapping,
        coPoPsoMatrix
      };
      const response = await fetch(`${API_URL}/api/calculate-attainment`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const result = await parseJsonResponse(response);
      if (!response.ok) throw new Error(result.error || 'Failed to calculate attainment');
      setCoAttainment(result.coAttainment || null);
      setPoAttainment(result.poAttainment || null);
      setPsoAttainment(result.psoAttainment || null);
      setSuccess('Attainment calculated.');
    } catch (err) {
      setError(err.message || 'Failed to calculate attainment');
    } finally {
      setCalculating(false);
    }
  };

  const handleGenerateMatrix = async () => {
    setLoading(true);
    clearMessages();
    try {
      const response = await fetch(`${API_URL}/api/generate-matrix`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          courseName,
          courseCode,
          courseOutcomes: courseOutcomes.map(co => ({ id: co.id, description: co.description, kLevel: co.kLevel || '3' })),
          syllabusData
        })
      });
      const result = await parseJsonResponse(response);
      if (!response.ok) throw new Error(result.error || 'Failed to generate matrix');
      setMatrixResult(result);
      setSuccess('CO-PO Matrix generated. You can download DOCX from this section.');
    } catch (err) {
      setError(err.message || 'Failed to generate matrix');
      setMatrixResult(null);
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadDOCX = async () => {
    if (!matrixResult) {
      setError('Generate the CO-PO Matrix first.');
      return;
    }
    setLoading(true);
    clearMessages();
    try {
      const response = await fetch(`${API_URL}/api/download-docx`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          matrixResult,
          courseName,
          courseCode,
          courseOutcomes: courseOutcomes.map(co => ({ id: co.id, description: co.description, kLevel: co.kLevel || '3' }))
        })
      });
      if (!response.ok) {
        const errData = await parseJsonResponse(response).catch(() => ({}));
        throw new Error(errData.error || 'Download failed');
      }
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${courseCode || 'course'}_CO_PO_PSO_Matrix.docx`;
      a.click();
      window.URL.revokeObjectURL(url);
      setSuccess('Document downloaded.');
    } catch (err) {
      setError(err.message || 'Download failed');
    } finally {
      setLoading(false);
    }
  };

  const getCellClass = (v) => (v == null ? 'blank' : `level-${v}`);
  const getCellDisplay = (v) => (v == null ? '-' : v);

  return (
    <div className="container">
      <div className="header">
        <h1>CO-PO Attainment System</h1>
        <p>Course Outcome Generation, Exam Config, Question Mapping, Marks, Attainment &amp; Reports</p>
      </div>

      <nav style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 24, borderBottom: '2px solid rgba(102,126,234,0.3)', paddingBottom: 16 }}>
        {TABS.map((label, i) => (
          <button
            key={label}
            type="button"
            className={activeTab === i ? 'btn btn-primary' : 'btn btn-secondary'}
            onClick={() => setActiveTab(i)}
            style={{ fontSize: '0.95em' }}
          >
            {i + 1}. {label}
          </button>
        ))}
      </nav>

      {error && <div className="error"><strong>Error:</strong> {error}</div>}
      {success && <div className="success"><strong>Success:</strong> {success}</div>}

      {activeTab === 0 && (
        <>
          <COGeneration
            courseName={courseName}
            courseCode={courseCode}
            setCourseName={setCourseName}
            setCourseCode={setCourseCode}
            syllabusData={syllabusData}
            syllabusFile={syllabusFile}
            onSyllabusUpload={handleSyllabusUpload}
            onRemoveSyllabus={() => { setSyllabusFile(null); setSyllabusData(null); setSuccess('Syllabus removed'); }}
            uploadingSyllabus={uploadingSyllabus}
            courseOutcomes={courseOutcomes}
            setCourseOutcomes={setCourseOutcomes}
            onGenerateCOs={handleGenerateCOs}
            generatingCOs={generatingCOs}
            error={error}
            success={success}
            poData={poData}
          />
          <div className="form-section" style={{ marginTop: 32 }}>
            <h3 style={{ color: '#e0e0e0', marginBottom: 12 }}>Optional: CO-PO-PSO Matrix (for DOCX report)</h3>
            <p style={{ color: '#b0b0b0', marginBottom: 16 }}>Generate the mapping matrix and download as DOCX.</p>
            <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
              <button className="btn btn-primary" onClick={handleGenerateMatrix} disabled={loading || courseOutcomes.some(co => !co.description?.trim())}>
                {loading ? 'Generating...' : 'Generate CO-PO Matrix'}
              </button>
              {matrixResult && (
                <button className="btn btn-secondary" onClick={handleDownloadDOCX} disabled={loading}>
                  Download DOCX
                </button>
              )}
            </div>
            {matrixResult && (
              <div style={{ overflowX: 'auto', marginTop: 20 }}>
                <table className="matrix-table">
                  <thead>
                    <tr>
                      <th>CO / PO-PSO</th>
                      {(matrixResult.poNumbers || []).sort((a,b) => parseInt(a.replace('PO','')) - parseInt(b.replace('PO',''))).map(po => <th key={po}>{po}</th>)}
                      {(matrixResult.psoNumbers || []).sort((a,b) => parseInt(a.replace('PSO','')) - parseInt(b.replace('PSO',''))).map(pso => <th key={pso}>{pso}</th>)}
                    </tr>
                  </thead>
                  <tbody>
                    {Object.entries(matrixResult.matrix || {}).map(([coId, row]) => (
                      <tr key={coId}>
                        <td style={{ fontWeight: 'bold', color: '#667eea' }}>{coId}</td>
                        {(matrixResult.poNumbers || []).sort((a,b) => parseInt(a.replace('PO','')) - parseInt(b.replace('PO',''))).map(po => (
                          <td key={po}><span className={`matrix-cell ${getCellClass(row[po])}`}>{getCellDisplay(row[po])}</span></td>
                        ))}
                        {(matrixResult.psoNumbers || []).sort((a,b) => parseInt(a.replace('PSO','')) - parseInt(b.replace('PSO',''))).map(pso => (
                          <td key={pso}><span className={`matrix-cell ${getCellClass(row[pso])}`}>{getCellDisplay(row[pso])}</span></td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      )}

      {activeTab === 1 && (
        <ExamConfig
          examType={examType}
          setExamType={setExamType}
          numExams={numExams}
          setNumExams={setNumExams}
          questionStructure={questionStructure}
          setQuestionStructure={setQuestionStructure}
        />
      )}

      {activeTab === 2 && (
        <QuestionMapping
          questionStructure={questionStructure}
          courseOutcomes={courseOutcomes}
          questionCoMapping={questionCoMapping}
          setQuestionCoMapping={setQuestionCoMapping}
          onAutoMap={handleAutoMapQuestions}
          mappingLoading={mappingLoading}
          error={error}
          success={success}
        />
      )}

      {activeTab === 3 && (
        <StudentMarks
          questionStructure={questionStructure}
          studentMarks={studentMarks}
          setStudentMarks={setStudentMarks}
          error={error}
          success={success}
        />
      )}

      {activeTab === 4 && (
        <AttainmentReports
          coAttainment={coAttainment}
          poAttainment={poAttainment}
          psoAttainment={psoAttainment}
          courseName={courseName}
          courseCode={courseCode}
          onCalculateAttainment={handleCalculateAttainment}
          calculating={calculating}
          studentMarks={studentMarks}
          questionStructure={questionStructure}
          questionCoMapping={questionCoMapping}
        />
      )}

      {loading && <div className="loading">Processing...</div>}
    </div>
  );
}

export default App;
