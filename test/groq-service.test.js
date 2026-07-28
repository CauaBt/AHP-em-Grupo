const test = require('node:test');
const assert = require('node:assert/strict');
const { askGroq } = require('../server/services/groq-service');

const originalFetch = global.fetch;
const originalEnv = process.env.GROQ_API_KEY;

test.afterEach(() => {
  global.fetch = originalFetch;
  if (originalEnv === undefined) {
    delete process.env.GROQ_API_KEY;
  } else {
    process.env.GROQ_API_KEY = originalEnv;
  }
});

test('askGroq deve falhar quando GROQ_API_KEY não está configurada', async () => {
  delete process.env.GROQ_API_KEY;
  delete process.env.OPENAI_API_KEY;
  await assert.rejects(() => askGroq({ message: 'Olá', history: [], calculatorReport: '', systemPrompt: 'Teste', mode: 'chat' }), {
    message: 'GROQ_API_KEY não configurada.'
  });
});

test('askGroq aceita OPENAI_API_KEY como fallback local', async () => {
  delete process.env.GROQ_API_KEY;
  process.env.OPENAI_API_KEY = 'fallback-key';
  global.fetch = async (url, options) => {
    assert.equal(url, 'https://api.groq.com/openai/v1/chat/completions');
    assert.equal(options.headers.Authorization, 'Bearer fallback-key');
    return { ok: true, json: async () => ({ choices: [{ message: { content: 'Resposta via fallback' } }] }) };
  };

  const response = await askGroq({
    message: 'Teste fallback',
    history: [],
    calculatorReport: '',
    systemPrompt: 'Teste',
    mode: 'chat'
  });

  assert.equal(response, 'Resposta via fallback');
});

test('askGroq deve retornar conteúdo de data.choices[0].message.content', async () => {
  process.env.GROQ_API_KEY = 'fake-key';
  global.fetch = async (url, options) => {
    assert.equal(url, 'https://api.groq.com/openai/v1/chat/completions');
    assert.equal(options.method, 'POST');
    assert.equal(options.headers['Content-Type'], 'application/json');
    assert.equal(options.headers.Authorization, 'Bearer fake-key');

    return {
      ok: true,
      json: async () => ({
        choices: [{ message: { content: 'Resposta mockada da Groq.' } }]
      })
    };
  };

  const response = await askGroq({
    message: 'Explique AHP em Grupo',
    history: [],
    calculatorReport: '',
    systemPrompt: 'Você é especialista em AHP em Grupo.',
    mode: 'chat'
  });

  assert.equal(response, 'Resposta mockada da Groq.');
});

test('askGroq deve tratar erro HTTP da Groq de forma amigável', async () => {
  process.env.GROQ_API_KEY = 'fake-key';
  global.fetch = async () => {
    return {
      ok: false,
      json: async () => ({ error: { message: 'Chave inválida.' } })
    };
  };

  await assert.rejects(() => askGroq({
    message: 'Teste de erro',
    history: [],
    calculatorReport: '',
    systemPrompt: 'Teste',
    mode: 'chat'
  }), {
    message: 'Chave inválida.'
  });
});
