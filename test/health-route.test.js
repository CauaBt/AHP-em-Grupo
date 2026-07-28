const test = require('node:test');
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const path = require('node:path');

function waitForServer(port, timeoutMs = 10000) {
  const startedAt = Date.now();
  return new Promise((resolve, reject) => {
    const attempt = () => {
      fetch(`http://127.0.0.1:${port}/api/health`)
        .then(() => resolve())
        .catch(() => {
          if (Date.now() - startedAt > timeoutMs) {
            reject(new Error(`Servidor não respondeu em ${port}`));
            return;
          }
          setTimeout(attempt, 200);
        });
    };
    attempt();
  });
}

test('o endpoint /api/health não precisa chamar o Groq', async () => {
  const projectRoot = path.join(__dirname, '..');
  const child = spawn(process.execPath, ['server/server.js'], {
    cwd: projectRoot,
    env: { ...process.env, PORT: '3101', GROQ_API_KEY: '' },
    stdio: ['ignore', 'pipe', 'pipe']
  });

  let output = '';
  child.stdout.on('data', (chunk) => {
    output += chunk.toString();
  });
  child.stderr.on('data', (chunk) => {
    output += chunk.toString();
  });

  try {
    await waitForServer(3101);
    const response = await fetch('http://127.0.0.1:3101/api/health');
    const body = await response.json();

    assert.equal(response.status, 200);
    assert.equal(body.status, 'warning');
    assert.equal(body.ai, 'none');
    assert.equal(body.configured, false);
  } finally {
    child.kill('SIGTERM');
    await new Promise(resolve => setTimeout(resolve, 500));
  }
});
