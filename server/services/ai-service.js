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
const OPENAI_ENDPOINT = 'https://api.openai.com/v1/chat/completions';
const GROQ_ENDPOINT = 'https://api.groq.com/openai/v1/chat/completions';

function getApiKey() {
  return (
    process.env.OPENAI_API_KEY ||
    envFileValues.OPENAI_API_KEY ||
    process.env.GROQ_API_KEY ||
    envFileValues.GROQ_API_KEY ||
    ''
  );
}

function getProvider() {
  if (process.env.OPENAI_API_KEY || envFileValues.OPENAI_API_KEY) {
    return 'openai';
  }
  if (process.env.GROQ_API_KEY || envFileValues.GROQ_API_KEY) {
    return 'groq';
  }
  return null;
}

function getModel(provider) {
  if (provider === 'openai') {
    return process.env.OPENAI_MODEL || envFileValues.OPENAI_MODEL || 'gpt-4o-mini';
  }
  return process.env.GROQ_MODEL || envFileValues.GROQ_MODEL || 'llama-3.3-70b-versatile';
}

function getEndpoint(provider) {
  return provider === 'openai' ? OPENAI_ENDPOINT : GROQ_ENDPOINT;
}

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

async function askOpenAI({ message, history, calculatorReport, systemPrompt, mode = 'chat', presentationQuestion = '' }) {
  const apiKey = getApiKey();
  const provider = getProvider();
  if (!apiKey || !provider) {
    throw new Error('Chave de API de IA não configurada. Use OPENAI_API_KEY ou GROQ_API_KEY.');
  }

  const messages = buildMessages(systemPrompt, message, history, calculatorReport, mode, presentationQuestion);
  const payload = {
    model: getModel(provider),
    messages,
    temperature: 0.3,
    max_tokens: 1400
  };

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20000);

  try {
    const response = await fetch(getEndpoint(provider), {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify(payload),
      signal: controller.signal
    });

    if (!response.ok) {
      const errorBody = await response.json().catch(() => ({}));
      const message = errorBody.error?.message || errorBody.message || errorBody.detail || 'Falha ao comunicar com a OpenAI.';
      throw new Error(message);
    }

    const data = await response.json();
    const text = data.choices?.[0]?.message?.content;
    if (!text || !text.trim()) {
      throw new Error('Resposta vazia recebida da OpenAI.');
    }

    return text.trim();
  } catch (error) {
    if (error.name === 'AbortError') {
      throw new Error('Tempo de requisição excedido ao se conectar com a OpenAI.');
    }
    throw new Error(error.message || 'Erro ao processar a solicitação da OpenAI.');
  } finally {
    clearTimeout(timeout);
  }
}

async function generateResponse(params) {
  return askOpenAI(params);
}

module.exports = {
  generateResponse,
  buildMessages,
  sanitizeText
};
