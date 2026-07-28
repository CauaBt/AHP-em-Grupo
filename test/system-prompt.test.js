const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

test('o frontend não deve depender de um prompt de sistema embutido', () => {
  const filePath = path.join(__dirname, '..', 'public', 'chat.js');
  const source = fs.readFileSync(filePath, 'utf8');

  assert.doesNotMatch(source, /window\.AHPSystemPrompt/, 'O frontend não deve depender de window.AHPSystemPrompt.');
  assert.doesNotMatch(source, /SYSTEM_PROMPT\s*=\s*window/, 'O prompt do sistema não deve ser definido no frontend.');
});

test('o backend deve manter um único prompt de sistema em servidor', () => {
  const promptFile = path.join(__dirname, '..', 'server', 'prompts', 'system-prompt.js');
  assert.ok(fs.existsSync(promptFile), 'O backend deve possuir um prompt de sistema dedicado.');

  const promptSource = fs.readFileSync(promptFile, 'utf8');
  assert.match(promptSource, /module\.exports/, 'O prompt do backend deve ser exportado para o servidor.');
});
