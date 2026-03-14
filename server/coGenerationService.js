/**
 * Service to generate 4-6 Course Outcomes from syllabus, POs, and PSOs
 * using Bloom's Taxonomy and CO-PO-PSO mapping.
 */
import { Mistral } from '@mistralai/mistralai';
import { getPOData, getPSOData } from './poData.js';

let mistralClient = null;

function getMistralClient() {
  if (!mistralClient) {
    const apiKey = (process.env.MISTRALAI_API_KEY || process.env.MISTRAL_API_KEY || '').replace(/^["']|["']$/g, '').trim();
    if (!apiKey) return null;
    try {
      mistralClient = new Mistral({ apiKey });
    } catch (e) {
      return null;
    }
  }
  return mistralClient;
}

const BLOOM_LEVELS = ['Remember', 'Understand', 'Apply', 'Analyze', 'Evaluate', 'Create'];

function formatPOList(poData) {
  return Object.entries(poData).map(([id, o]) => `${id}: ${o.title}`).join('\n');
}

function formatPSOList(psoData) {
  return Object.entries(psoData).map(([id, o]) => `${id}: ${o.title}`).join('\n');
}

function formatSyllabus(syllabusData) {
  if (!syllabusData) return 'Not provided';
  if (syllabusData.units && syllabusData.units.length > 0) {
    return syllabusData.units.map(u => `Unit ${u.number}: ${u.title}\n${(u.content || '').substring(0, 300)}`).join('\n\n');
  }
  if (syllabusData.rawText) return syllabusData.rawText.substring(0, 3000);
  return 'Not provided';
}

/**
 * Generate 4-6 Course Outcomes with CO-PO-PSO mapping
 * @param {{ courseName?: string, courseCode?: string, syllabusData?: object, poList?: string[], psoList?: string[] }} inputs
 * @returns { Promise<{ courseOutcomes: Array<{ id: string, description: string, btLevel: string, kLevel: string, mappedPOs: string[], mappedPSOs: string[] }> }> }
 */
export async function generateCourseOutcomes(inputs) {
  const client = getMistralClient();
  const poData = getPOData();
  const psoData = getPSOData();
  const poList = formatPOList(poData);
  const psoList = formatPSOList(psoData);
  const syllabusText = formatSyllabus(inputs.syllabusData);
  const courseName = inputs.courseName || 'the course';
  const courseCode = inputs.courseCode || '';

  const prompt = `You are an expert in outcome-based education (OBE) and Bloom's Taxonomy.

TASK: Generate exactly 4 to 6 Course Outcomes (COs) for the following course.

COURSE: ${courseName} ${courseCode ? `(${courseCode})` : ''}

SYLLABUS (units/topics):
${syllabusText}

PROGRAM OUTCOMES (POs):
${poList}

PROGRAM SPECIFIC OUTCOMES (PSOs):
${psoList}

REQUIREMENTS:
1. Generate 4 to 6 COs only. Number them CO1, CO2, CO3, etc.
2. Each CO must align with Bloom's Taxonomy. Use one of: Remember, Understand, Apply, Analyze, Evaluate, Create.
3. Align each CO with syllabus topics/units.
4. Map each CO to 1-3 relevant POs and 0-2 relevant PSOs (only if clearly aligned).
5. Use action verbs appropriate to the Bloom level (e.g., Apply: "Apply", "Implement"; Analyze: "Analyze", "Compare").

OUTPUT FORMAT (strict JSON only, no markdown):
{
  "courseOutcomes": [
    {
      "id": "CO1",
      "description": "Full CO statement starting with action verb",
      "btLevel": "Apply",
      "kLevel": "3",
      "mappedPOs": ["PO1", "PO2"],
      "mappedPSOs": ["PSO1"]
    }
  ]
}

Return ONLY the JSON object, no other text.`;

  if (client) {
    try {
      const chatResponse = await client.chat.complete({
        model: 'mistral-small-latest',
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.4,
        maxTokens: 2000
      });
      const raw = chatResponse?.choices?.[0]?.message?.content?.trim() || '';
      const jsonMatch = raw.match(/\{[\s\S]*\}/);
      const jsonStr = jsonMatch ? jsonMatch[0] : raw;
      const parsed = JSON.parse(jsonStr);
      const outcomes = Array.isArray(parsed.courseOutcomes) ? parsed.courseOutcomes : [];
      return {
        courseOutcomes: outcomes.map((co, i) => ({
          id: co.id || `CO${i + 1}`,
          description: co.description || '',
          btLevel: BLOOM_LEVELS.includes(co.btLevel) ? co.btLevel : 'Apply',
          kLevel: String(co.kLevel || '3'),
          mappedPOs: Array.isArray(co.mappedPOs) ? co.mappedPOs : [],
          mappedPSOs: Array.isArray(co.mappedPSOs) ? co.mappedPSOs : []
        }))
      };
    } catch (err) {
      console.error('CO generation LLM error:', err);
    }
  }

  // Fallback: simple rule-based COs from syllabus units
  const units = inputs.syllabusData?.units || [];
  const count = Math.min(6, Math.max(4, units.length || 4));
  const fallback = [];
  for (let i = 0; i < count; i++) {
    const u = units[i];
    const title = u?.title || `Topic ${i + 1}`;
    fallback.push({
      id: `CO${i + 1}`,
      description: `Apply knowledge of ${title} to solve problems.`,
      btLevel: 'Apply',
      kLevel: '3',
      mappedPOs: ['PO1', 'PO2'].filter((_, j) => j <= i % 2),
      mappedPSOs: i === 0 ? ['PSO1'] : []
    });
  }
  return { courseOutcomes: fallback };
}
