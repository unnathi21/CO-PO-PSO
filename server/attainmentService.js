/**
 * CO, PO, and PSO attainment calculation from student marks and mappings.
 */

// Attainment level thresholds (percentage of max marks)
const DEFAULT_THRESHOLDS = {
  level3: 60,  // >= 60% -> Level 3 (High)
  level2: 40,  // >= 40% -> Level 2 (Medium), < 60%
  level1: 0    // < 40% -> Level 1 (Low)
};

/**
 * Compute CO attainment from student marks per question and question-CO mapping.
 * @param {Array<{ studentId: string, marks: Record<string, number> }>} studentMarks - e.g. [{ studentId: 'S1', marks: { Q1: 8, Q2: 7 } }]
 * @param {Array<{ questionId: string, marks: number }>} questionStructure - e.g. [{ questionId: 'Q1', marks: 10 }, { questionId: 'Q2', marks: 15 }]
 * @param {Array<{ questionId: string, coId: string }>} questionCoMapping - e.g. [{ questionId: 'Q1', coId: 'CO1' }, { questionId: 'Q2', coId: 'CO1' }]
 * @param {object} thresholds - { level3, level2, level1 } percentages
 * @returns { { coAttainment: Record<string, { percentage: number, level: number }>, byStudent: Record<string, Record<string, number>> } }
 */
export function calculateCOAttainment(studentMarks, questionStructure, questionCoMapping, thresholds = DEFAULT_THRESHOLDS) {
  const th = { ...DEFAULT_THRESHOLDS, ...thresholds };
  const maxMarksByQuestion = {};
  questionStructure.forEach(q => { maxMarksByQuestion[q.questionId] = Number(q.marks) || 0; });

  const coToQuestions = {};
  questionCoMapping.forEach(m => {
    if (!coToQuestions[m.coId]) coToQuestions[m.coId] = [];
    coToQuestions[m.coId].push(m.questionId);
  });

  const coMaxMarks = {};
  Object.keys(coToQuestions).forEach(coId => {
    coMaxMarks[coId] = coToQuestions[coId].reduce((sum, qId) => sum + (maxMarksByQuestion[qId] || 0), 0);
  });

  const byStudent = {};
  const coScores = {}; // coId -> array of (obtained/max) per student

  Object.keys(coMaxMarks).forEach(coId => {
    coScores[coId] = { obtained: [], max: coMaxMarks[coId] };
  });

  studentMarks.forEach(student => {
    const sid = student.studentId || student.id || 'Unknown';
    byStudent[sid] = {};
    const marks = student.marks || student;

    Object.keys(coMaxMarks).forEach(coId => {
      const qIds = coToQuestions[coId] || [];
      let obtained = 0;
      let max = 0;
      qIds.forEach(qId => {
        const m = Number(marks[qId]) || 0;
        const mx = maxMarksByQuestion[qId] || 0;
        obtained += m;
        max += mx;
      });
      if (max > 0) {
        const pct = (obtained / max) * 100;
        byStudent[sid][coId] = Math.round(pct * 100) / 100;
        coScores[coId].obtained.push(obtained);
      }
    });
  });

  const coAttainment = {};
  Object.keys(coMaxMarks).forEach(coId => {
    const arr = coScores[coId].obtained;
    const maxPerStudent = coMaxMarks[coId];
    if (arr.length === 0 || maxPerStudent === 0) {
      coAttainment[coId] = { percentage: 0, level: 1 };
      return;
    }
    const totalObtained = arr.reduce((a, b) => a + b, 0);
    const totalMax = arr.length * maxPerStudent;
    const percentage = totalMax > 0 ? (totalObtained / totalMax) * 100 : 0;
    const pct = Math.round(percentage * 100) / 100;
    let level = 1;
    if (pct >= th.level3) level = 3;
    else if (pct >= th.level2) level = 2;
    coAttainment[coId] = { percentage: pct, level };
  });

  return { coAttainment, byStudent };
}

/**
 * Compute PO/PSO attainment from CO attainment and CO-PO-PSO matrix.
 * @param {Record<string, { percentage: number, level: number }>} coAttainment
 * @param {Record<string, Record<string, number>>} coPoPsoMatrix - matrix[coId][poOrPsoId] = 1, 2, or 3 (strength)
 * @returns { { poAttainment: Record<string, number>, psoAttainment: Record<string, number> } }
 */
export function calculatePOPSOAttainment(coAttainment, coPoPsoMatrix) {
  const poAttainment = {};
  const psoAttainment = {};

  if (!coPoPsoMatrix) {
    return { poAttainment, psoAttainment };
  }

  const allOutcomes = {};
  Object.keys(coPoPsoMatrix).forEach(coId => {
    Object.keys(coPoPsoMatrix[coId]).forEach(outcomeId => {
      allOutcomes[outcomeId] = true;
    });
  });

  Object.keys(allOutcomes).forEach(outcomeId => {
    const isPSO = outcomeId.startsWith('PSO');
    const target = isPSO ? psoAttainment : poAttainment;
    let weightedSum = 0;
    let weightSum = 0;
    Object.keys(coPoPsoMatrix).forEach(coId => {
      const strength = coPoPsoMatrix[coId][outcomeId];
      if (strength != null && strength > 0 && coAttainment[coId]) {
        const coPct = coAttainment[coId].percentage;
        weightedSum += coPct * strength;
        weightSum += strength;
      }
    });
    target[outcomeId] = weightSum > 0 ? Math.round((weightedSum / weightSum) * 100) / 100 : 0;
  });

  return { poAttainment, psoAttainment };
}

/**
 * Build CO-PO-PSO matrix from CO mapping (e.g. from generated COs: mappedPOs, mappedPSOs).
 * Each mapped PO/PSO gets strength 2 by default.
 * @param {Array<{ id: string, mappedPOs: string[], mappedPSOs: string[] }>} courseOutcomes
 * @returns {Record<string, Record<string, number>>}
 */
export function buildMatrixFromCOMapping(courseOutcomes) {
  const matrix = {};
  courseOutcomes.forEach(co => {
    matrix[co.id] = {};
    (co.mappedPOs || []).forEach(po => { matrix[co.id][po] = 2; });
    (co.mappedPSOs || []).forEach(pso => { matrix[co.id][pso] = 2; });
  });
  return matrix;
}
