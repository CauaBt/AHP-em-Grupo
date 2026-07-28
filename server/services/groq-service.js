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
const GROQ_MODEL = 'llama-3.3-70b-versatile';
const GROQ_ENDPOINT = 'https://api.groq.com/openai/v1/chat/completions';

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
    let role = 'assistant';
    if (item.role === 'user' || item.sender === 'user') {
      role = 'user';
    } else if (item.role === 'assistant' || item.sender === 'bot' || item.sender === 'assistant') {
      role = 'assistant';
    }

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

function extractResponseText(output) {
  if (!output) return '';
  if (typeof output === 'string') return output;

  if (Array.isArray(output)) {
    return output
      .map(item => {
        if (typeof item === 'string') return item;
        if (item?.text) return item.text;
        if (Array.isArray(item?.content)) {
          return item.content.map(part => part?.text || '').join('');
        }
        if (item?.content?.text) return item.content.text;
        return '';
      })
      .filter(Boolean)
      .join('\n');
  }

  if (typeof output === 'object' && typeof output.text === 'string') {
    return output.text;
  }

  return '';
}

async function askGroq({ message, history, calculatorReport, systemPrompt, mode = 'chat', presentationQuestion = '' }) {
  const groqApiKey = process.env.GROQ_API_KEY || process.env.OPENAI_API_KEY || envFileValues.GROQ_API_KEY || envFileValues.OPENAI_API_KEY || '';
  if (!groqApiKey) {
    throw new Error('GROQ_API_KEY não configurada.');
  }

  const messages = buildMessages(systemPrompt, message, history, calculatorReport, mode, presentationQuestion);

  const payload = {
    model: GROQ_MODEL,
    messages,
    temperature: 0.7,
    max_tokens: 2048
  };

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20000);

  try {
    const response = await fetch(GROQ_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${groqApiKey}`
      },
      body: JSON.stringify(payload),
      signal: controller.signal
    });

    if (!response.ok) {
      const errorBody = await response.json().catch(() => ({}));
      const message = errorBody.error?.message || errorBody.message || errorBody.detail || 'Falha ao comunicar com a Groq API.';
      throw new Error(message);
    }

    const data = await response.json();
    const text = data.choices?.[0]?.message?.content || extractResponseText(data.output);
    if (!text || !text.trim()) {
      throw new Error('Resposta vazia recebida da Groq API.');
    }

    return text.trim();
  } catch (error) {
    if (error.name === 'AbortError') {
      throw new Error('Tempo de requisição excedido ao se conectar com a Groq API.');
    }
    throw new Error(error.message || 'Erro ao processar a solicitação da Groq API.');
  } finally {
    clearTimeout(timeout);
  }
}

module.exports = {
  askGroq,
  generateResponse: askGroq,
  buildMessages,
  sanitizeText
};
