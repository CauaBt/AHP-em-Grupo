const GEMINI_API_KEY = process.env.GEMINI_API_KEY || '';
const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-2.0-flash';

function sanitizeText(value) {
  if (typeof value !== 'string') return '';
  return value.replace(/\s+/g, ' ').trim().slice(0, 4000);
}

function buildPrompt(systemPrompt, message, history = [], calculatorReport = '', mode = 'chat', presentationQuestion = '') {
  const recentHistory = Array.isArray(history) ? history.slice(-8) : [];
  const historyText = recentHistory.map(item => `${item.role === 'user' ? 'Usuário' : 'Assistente'}: ${sanitizeText(item.content || item.text || '')}`).join('\n');
  const reportText = calculatorReport ? `\n\nRelatório da calculadora:\n${sanitizeText(calculatorReport)}` : '';
  const modeInstruction = mode === 'presentation' && presentationQuestion
    ? `\n\nModo de avaliação de banca acadêmica:\nVocê está auxiliando um estudante em treinamento de apresentação sobre AHP em Grupo.\nPergunta do professor: ${sanitizeText(presentationQuestion)}\nResposta do estudante: ${sanitizeText(message)}\nAvalie com rigor acadêmico, diga se a resposta é correta, incompleta ou fraca, explique o conceito adequado e ofereça uma próxima pergunta desafiadora.`
    : '';

  return [
    systemPrompt,
    '',
    historyText ? `Histórico recente:\n${historyText}` : '',
    `Pergunta do usuário:\n${sanitizeText(message)}`,
    reportText,
    modeInstruction
  ].filter(Boolean).join('\n\n');
}

async function generateResponse({ message, history, calculatorReport, systemPrompt, mode = 'chat', presentationQuestion = '' }) {
  if (!GEMINI_API_KEY) {
    throw new Error('GEMINI_API_KEY não configurada.');
  }

  const prompt = buildPrompt(systemPrompt, message, history, calculatorReport, mode, presentationQuestion);
  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${GEMINI_API_KEY}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.3,
        maxOutputTokens: 2048,
        responseMimeType: 'text/plain'
      }
    })
  });

  if (!response.ok) {
    const errorBody = await response.json().catch(() => ({}));
    throw new Error(errorBody.error?.message || 'Falha ao comunicar com o Gemini.');
  }

  const data = await response.json();
  const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
  if (!text || !text.trim()) {
    throw new Error('Resposta vazia recebida do Gemini.');
  }

  return text;
}

module.exports = {
  generateResponse,
  buildPrompt,
  sanitizeText
};
