// Adaptado para usar a API da OpenAI (Chat Completions)
const fs = require('fs');
const path = require('path');

function loadEnvFile() {
  const envPath = path.join(__dirname, '..', '..', '.env');
  if (!fs.existsSync(envPath)) return {};

  const content = fs.readFileSync(envPath, 'utf8');
  const values = {};
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const separatorIndex = trimmed.indexOf('=');
    if (separatorIndex === -1) continue;
    const key = trimmed.slice(0, separatorIndex).trim();
    const value = trimmed.slice(separatorIndex + 1).trim();
    values[key] = value;
  }
  return values;
}

const envFileValues = loadEnvFile();
const OPENAI_API_KEY = process.env.OPENAI_API_KEY || envFileValues.OPENAI_API_KEY || '';
const OPENAI_MODEL = process.env.OPENAI_MODEL || envFileValues.OPENAI_MODEL || 'gpt-5.4-mini';

function sanitizeText(value) {
  if (typeof value !== 'string') return '';
  return value.replace(/\s+/g, ' ').trim().slice(0, 4000);
}

function buildMessages(systemPrompt, message, history = [], calculatorReport = '', mode = 'chat', presentationQuestion = '') {
  const messages = [];

  if (systemPrompt) {
    messages.push({ role: 'system', content: sanitizeText(systemPrompt) });
  }

  const recentHistory = Array.isArray(history) ? history.slice(-8) : [];
  recentHistory.forEach(item => {
    const role = item.role === 'user' ? 'user' : 'assistant';
    const content = sanitizeText(item.content || item.text || '');
    if (content) messages.push({ role, content });
  });

  let userContent = sanitizeText(message);
  if (calculatorReport) {
    userContent += `\n\nRelatório da calculadora:\n${sanitizeText(calculatorReport)}`;
  }

  if (mode === 'presentation' && presentationQuestion) {
    userContent = `Pergunta de avaliação: ${sanitizeText(presentationQuestion)}\nResposta do estudante: ${userContent}`;
  }

  messages.push({ role: 'user', content: userContent });

  return messages;
}

async function generateResponse({ message, history, calculatorReport, systemPrompt, mode = 'chat', presentationQuestion = '' }) {
  if (!OPENAI_API_KEY) {
    throw new Error('OPENAI_API_KEY não configurada.');
  }

  const messages = buildMessages(systemPrompt, message, history, calculatorReport, mode, presentationQuestion);

  const payload = {
    model: OPENAI_MODEL,
    messages,
    temperature: 0.3,
    max_tokens: 1500
  };

  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${OPENAI_API_KEY}`
    },
    body: JSON.stringify(payload)
  });

  if (!response.ok) {
    const errorBody = await response.json().catch(() => ({}));
    const message = errorBody.error?.message || 'Falha ao comunicar com a OpenAI.';
    const normalized = message.toLowerCase();
    if (normalized.includes('quota') || normalized.includes('billing') || normalized.includes('rate limit')) {
      throw new Error('A OpenAI recusou a solicitação por falta de quota ou crédito. Verifique a conta e o limite do plano.');
    }
    throw new Error(message);
  }

  const data = await response.json();
  const text = data.choices?.[0]?.message?.content;
  if (!text || !text.trim()) {
    throw new Error('Resposta vazia recebida da OpenAI.');
  }

  return text;
}

module.exports = {
  generateResponse,
  buildMessages,
  sanitizeText
};
