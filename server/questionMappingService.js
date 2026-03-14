/**
 * Map question statements to Course Outcomes and Bloom's Taxonomy level.
 */
import { Mistral } from '@mistralai/mistralai';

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

/**
 * Analyze questions and map each to CO and Bloom's level
 * @param {{ questions: Array<{ id: string, text: string, marks?: number }>, courseOutcomes: Array<{ id: string, description: string }> }} input
 */
export async function mapQuestionsToCO(input) {
  const { questions, courseOutcomes } = input;
  if (!questions?.length || !courseOutcomes?.length) {
    return { mappings: questions.map(q => ({ questionId: q.id, coId: 'CO1', btLevel: 'Understand' })) };
  }

  const coList = courseOutcomes.map(co => `${co.id}: ${co.description}`).join('\n');
  const qList = questions.map(q => `${q.id}: ${q.text || ''}`).join('\n');

  const client = getMistralClient();
  const prompt = `You are an expert in outcome-based assessment.

Given the following Course Outcomes and exam questions, map each question to the MOST appropriate CO and Bloom's Taxonomy level.

COURSE OUTCOMES:
${coList}

QUESTIONS:
${qList}

Bloom's levels: Remember, Understand, Apply, Analyze, Evaluate, Create.

OUTPUT FORMAT (strict JSON only):
{
  "mappings": [
    { "questionId": "Q1", "coId": "CO1", "btLevel": "Understand" },
    { "questionId": "Q2", "coId": "CO2", "btLevel": "Apply" }
  ]
}

Return ONLY the JSON object. One mapping per question in the same order as questions.`;

  if (client) {
    try {
      const chatResponse = await client.chat.complete({
        model: 'mistral-small-latest',
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.2,
        maxTokens: 1500
      });
      const raw = chatResponse?.choices?.[0]?.message?.content?.trim() || '';
      const jsonMatch = raw.match(/\{[\s\S]*\}/);
      const parsed = JSON.parse(jsonMatch ? jsonMatch[0] : '{}');
      const mappings = Array.isArray(parsed.mappings) ? parsed.mappings : [];
      return {
        mappings: questions.map((q, i) => {
          const m = mappings[i] || mappings.find(m => m.questionId === q.id);
          return {
            questionId: q.id,
            coId: m?.coId || courseOutcomes[0]?.id || 'CO1',
            btLevel: BLOOM_LEVELS.includes(m?.btLevel) ? m.btLevel : 'Understand'
          };
        })
      };
    } catch (err) {
      console.error('Question mapping LLM error:', err);
    }
  }

  // Fallback: distribute questions to COs round-robin
  const mappings = questions.map((q, i) => ({
    questionId: q.id,
    coId: courseOutcomes[i % courseOutcomes.length].id,
    btLevel: 'Apply'
  }));
  return { mappings };
}
