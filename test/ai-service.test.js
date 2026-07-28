const test = require('node:test');
const assert = require('node:assert/strict');
const { generateResponse } = require('../server/services/ai-service');

const originalFetch = global.fetch;
const originalEnv = process.env.OPENAI_API_KEY;

test.afterEach(() => {
  global.fetch = originalFetch;
  if (originalEnv === undefined) {
    delete process.env.OPENAI_API_KEY;
  } else {
    process.env.OPENAI_API_KEY = originalEnv;
  }
});

test('generateResponse deve falhar quando nenhuma chave de IA está configurada', async () => {
  delete process.env.OPENAI_API_KEY;
  delete process.env.GROQ_API_KEY;
  await assert.rejects(() => generateResponse({ message: 'Olá', history: [], calculatorReport: '', systemPrompt: 'Teste', mode: 'chat' }), {
    message: 'Chave de API de IA não configurada. Use OPENAI_API_KEY ou GROQ_API_KEY.'
  });
});

test('generateResponse deve usar GROQ_API_KEY como fallback e retornar conteúdo', async () => {
  delete process.env.OPENAI_API_KEY;
  process.env.GROQ_API_KEY = 'fake-groq-key';
  global.fetch = async (url, options) => {
    assert.equal(url, 'https://api.groq.com/openai/v1/chat/completions');
    assert.equal(options.method, 'POST');
    assert.equal(options.headers['Content-Type'], 'application/json');
    assert.equal(options.headers.Authorization, 'Bearer fake-groq-key');

    return {
      ok: true,
      json: async () => ({ choices: [{ message: { content: 'Resposta mockada do Groq.' } }] })
    };
  };

  const response = await generateResponse({
    message: 'Teste fallback',
    history: [],
    calculatorReport: '',
    systemPrompt: 'Teste',
    mode: 'chat'
  });

  assert.equal(response, 'Resposta mockada do Groq.');
});

test('generateResponse deve usar OpenAI e retornar conteúdo', async () => {
  process.env.OPENAI_API_KEY = 'fake-key';
  global.fetch = async (url, options) => {
    assert.equal(url, 'https://api.openai.com/v1/chat/completions');
    assert.equal(options.method, 'POST');
    assert.equal(options.headers['Content-Type'], 'application/json');
    assert.equal(options.headers.Authorization, 'Bearer fake-key');

    return {
      ok: true,
      json: async () => ({ choices: [{ message: { content: 'Resposta mockada da OpenAI.' } }] })
    };
  };

  const response = await generateResponse({
    message: 'Explique AHP em Grupo',
    history: [],
    calculatorReport: '',
    systemPrompt: 'Você é especialista em AHP em Grupo.',
    mode: 'chat'
  });

  assert.equal(response, 'Resposta mockada da OpenAI.');
});
