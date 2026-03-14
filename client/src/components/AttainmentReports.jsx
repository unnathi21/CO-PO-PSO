import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import * as XLSX from 'xlsx';
import { jsPDF } from 'jspdf';
import 'jspdf-autotable';

export default function AttainmentReports({
  coAttainment,
  poAttainment,
  psoAttainment,
  courseName,
  courseCode,
  onCalculateAttainment,
  calculating,
  studentMarks,
  questionStructure,
  questionCoMapping
}) {
  const canCalculate = studentMarks?.length > 0 && questionStructure?.length > 0;

  const coChartData = coAttainment ? Object.entries(coAttainment).map(([co, v]) => ({ name: co, attainment: v.percentage, level: v.level })) : [];
  const poChartData = poAttainment ? Object.entries(poAttainment).map(([po, v]) => ({ name: po, attainment: v })) : [];
  const psoChartData = psoAttainment ? Object.entries(psoAttainment).map(([pso, v]) => ({ name: pso, attainment: v })) : [];

  const exportExcel = () => {
    const wb = XLSX.utils.book_new();
    if (coAttainment && Object.keys(coAttainment).length > 0) {
      const coRows = [['CO', 'Attainment %', 'Level'], ...Object.entries(coAttainment).map(([co, v]) => [co, v.percentage, v.level])];
      const wsCO = XLSX.utils.aoa_to_sheet(coRows);
      XLSX.utils.book_append_sheet(wb, wsCO, 'CO Attainment');
    }
    if (poAttainment && Object.keys(poAttainment).length > 0) {
      const poRows = [['PO', 'Attainment %'], ...Object.entries(poAttainment).map(([k, v]) => [k, v])];
      const wsPO = XLSX.utils.aoa_to_sheet(poRows);
      XLSX.utils.book_append_sheet(wb, wsPO, 'PO Attainment');
    }
    if (psoAttainment && Object.keys(psoAttainment).length > 0) {
      const psoRows = [['PSO', 'Attainment %'], ...Object.entries(psoAttainment).map(([k, v]) => [k, v])];
      const wsPSO = XLSX.utils.aoa_to_sheet(psoRows);
      XLSX.utils.book_append_sheet(wb, wsPSO, 'PSO Attainment');
    }
    if (wb.SheetNames.length === 0) {
      XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([['No attainment data']]), 'Info');
    }
    XLSX.writeFile(wb, `${courseCode || 'course'}_attainment.xlsx`);
  };

  const exportPDF = () => {
    const doc = new jsPDF();
    doc.setFontSize(16);
    doc.text(`${courseName || 'Course'} (${courseCode || ''}) - Outcome Attainment Report`, 14, 20);
    doc.setFontSize(10);
    let y = 32;

    if (coAttainment && Object.keys(coAttainment).length > 0) {
      doc.text('CO Attainment', 14, y);
      y += 6;
      doc.autoTable({
        startY: y,
        head: [['CO', 'Attainment %', 'Level']],
        body: Object.entries(coAttainment).map(([co, v]) => [co, `${v.percentage}%`, `Level ${v.level}`]),
        theme: 'grid',
        headStyles: { fillColor: [102, 126, 234] }
      });
      y = doc.lastAutoTable.finalY + 12;
    }
    if (poAttainment && Object.keys(poAttainment).length > 0) {
      doc.text('PO Attainment', 14, y);
      y += 6;
      doc.autoTable({
        startY: y,
        head: [['PO', 'Attainment %']],
        body: Object.entries(poAttainment).map(([k, v]) => [k, `${v}%`]),
        theme: 'grid',
        headStyles: { fillColor: [102, 126, 234] }
      });
      y = doc.lastAutoTable.finalY + 12;
    }
    if (psoAttainment && Object.keys(psoAttainment).length > 0) {
      doc.text('PSO Attainment', 14, y);
      y += 6;
      doc.autoTable({
        startY: y,
        head: [['PSO', 'Attainment %']],
        body: Object.entries(psoAttainment).map(([k, v]) => [k, `${v}%`]),
        theme: 'grid',
        headStyles: { fillColor: [118, 75, 162] }
      });
    }
    doc.save(`${courseCode || 'course'}_attainment.pdf`);
  };

  return (
    <div className="form-section">
      <h2>5. CO Attainment & 6. PO/PSO Attainment & 7. Reports</h2>
      <p style={{ color: '#b0b0b0', marginBottom: 20 }}>
        Calculate attainment from student marks and question–CO mapping, then view charts and export PDF/Excel.
      </p>

      <div style={{ marginBottom: 24 }}>
        <button className="btn btn-primary" onClick={onCalculateAttainment} disabled={calculating || !canCalculate}>
          {calculating ? 'Calculating...' : 'Calculate CO & PO/PSO Attainment'}
        </button>
        {!canCalculate && studentMarks?.length === 0 && <span style={{ marginLeft: 12, color: '#888' }}>Add student marks first.</span>}
      </div>

      {coAttainment && Object.keys(coAttainment).length > 0 && (
        <>
          <h3 style={{ color: '#e0e0e0', marginBottom: 12 }}>CO Attainment</h3>
          <table className="matrix-table" style={{ marginBottom: 24 }}>
            <thead>
              <tr>
                <th>CO</th>
                <th>Attainment %</th>
                <th>Level</th>
              </tr>
            </thead>
            <tbody>
              {Object.entries(coAttainment).map(([co, v]) => (
                <tr key={co}>
                  <td><strong>{co}</strong></td>
                  <td>{v.percentage}%</td>
                  <td><span className={`matrix-cell level-${v.level}`}>{v.level}</span></td>
                </tr>
              ))}
            </tbody>
          </table>
        </>
      )}

      {(poAttainment && Object.keys(poAttainment).length > 0) || (psoAttainment && Object.keys(psoAttainment).length > 0) ? (
        <>
          <h3 style={{ color: '#e0e0e0', marginBottom: 12 }}>PO & PSO Attainment</h3>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24, marginBottom: 24 }}>
            {poAttainment && Object.keys(poAttainment).length > 0 && (
              <table className="matrix-table">
                <thead><tr><th>PO</th><th>Attainment %</th></tr></thead>
                <tbody>
                  {Object.entries(poAttainment).map(([po, v]) => <tr key={po}><td><strong>{po}</strong></td><td>{v}%</td></tr>)}
                </tbody>
              </table>
            )}
            {psoAttainment && Object.keys(psoAttainment).length > 0 && (
              <table className="matrix-table">
                <thead><tr><th>PSO</th><th>Attainment %</th></tr></thead>
                <tbody>
                  {Object.entries(psoAttainment).map(([pso, v]) => <tr key={pso}><td><strong>{pso}</strong></td><td>{v}%</td></tr>)}
                </tbody>
              </table>
            )}
          </div>
        </>
      ) : null}

      {(coChartData.length > 0 || poChartData.length > 0 || psoChartData.length > 0) && (
        <div style={{ marginBottom: 24, background: '#1f1f1f', padding: 20, borderRadius: 12 }}>
          <h3 style={{ color: '#e0e0e0', marginBottom: 16 }}>Visualization</h3>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 24 }}>
            {coChartData.length > 0 && (
              <div style={{ width: '100%', maxWidth: 400, height: 280 }}>
                <p style={{ color: '#b0b0b0', marginBottom: 8 }}>CO Attainment %</p>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={coChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#444" />
                    <XAxis dataKey="name" stroke="#b0b0b0" />
                    <YAxis stroke="#b0b0b0" domain={[0, 100]} />
                    <Tooltip contentStyle={{ background: '#252525', border: '1px solid #444' }} />
                    <Bar dataKey="attainment" fill="#667eea" name="Attainment %" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
            {poChartData.length > 0 && (
              <div style={{ width: '100%', maxWidth: 400, height: 280 }}>
                <p style={{ color: '#b0b0b0', marginBottom: 8 }}>PO Attainment %</p>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={poChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#444" />
                    <XAxis dataKey="name" stroke="#b0b0b0" />
                    <YAxis stroke="#b0b0b0" domain={[0, 100]} />
                    <Tooltip contentStyle={{ background: '#252525', border: '1px solid #444' }} />
                    <Bar dataKey="attainment" fill="#764ba2" name="Attainment %" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
            {psoChartData.length > 0 && (
              <div style={{ width: '100%', maxWidth: 400, height: 280 }}>
                <p style={{ color: '#b0b0b0', marginBottom: 8 }}>PSO Attainment %</p>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={psoChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#444" />
                    <XAxis dataKey="name" stroke="#b0b0b0" />
                    <YAxis stroke="#b0b0b0" domain={[0, 100]} />
                    <Tooltip contentStyle={{ background: '#252525', border: '1px solid #444' }} />
                    <Bar dataKey="attainment" fill="#20c997" name="Attainment %" />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>
      )}

      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
        <button className="btn btn-primary" onClick={exportPDF} disabled={!coAttainment || Object.keys(coAttainment).length === 0}>
          Export PDF
        </button>
        <button className="btn btn-secondary" onClick={exportExcel} disabled={!coAttainment || Object.keys(coAttainment).length === 0}>
          Export Excel
        </button>
      </div>
    </div>
  );
}
