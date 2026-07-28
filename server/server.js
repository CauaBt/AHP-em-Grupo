const express = require('express');
const path = require('path');
const compression = require('compression');
const cors = require('cors');
const helmet = require('helmet');
const { log } = require('./utils/logger');
const chatRouter = require('./routes/chat');

const app = express();
const PORT = process.env.PORT || 3000;
const APP_VERSION = '1.0.0';
const startTime = Date.now();

app.disable('x-powered-by');
app.use(helmet());
app.use(compression());
app.use(cors({
  origin: (origin, callback) => {
    if (!origin || /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) {
      callback(null, true);
      return;
    }
    callback(new Error('Origem não permitida pelo CORS.'));
  },
  methods: ['GET', 'POST'],
  allowedHeaders: ['Content-Type']
}));
app.use(express.json({ limit: '2mb' }));
app.use(express.static(path.join(__dirname, '..', 'public')));

app.get('/api/health', async (_req, res) => {
  try {
    const { generateResponse } = require('./services/gemini-service');
    const startedAt = Date.now();
    await generateResponse({ message: 'Responda com uma frase curta confirmando que está ativo.', history: [], calculatorReport: '', systemPrompt: 'Você é um assistente educativo.' });
    const responseTimeMs = Date.now() - startedAt;
    log(`Health check concluído em ${responseTimeMs}ms`);
    res.json({ status: 'ok', gemini: 'connected', version: APP_VERSION, uptime: Math.floor((Date.now() - startTime) / 1000), timestamp: new Date().toISOString() });
  } catch (err) {
    log('Health check falhou', { error: err.message });
    res.json({ status: 'warning', gemini: 'unavailable', version: APP_VERSION, uptime: Math.floor((Date.now() - startTime) / 1000), timestamp: new Date().toISOString() });
  }
});

app.use('/api/chat', chatRouter);

app.get('*', (_req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'index.html'));
});

app.listen(PORT, () => {
  log(`Servidor iniciado na porta ${PORT}`);
  log(`Versão da aplicação: ${APP_VERSION}`);
}).on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    log(`Porta ${PORT} já em uso. Encerrando para reinicialização.`);
    process.exit(1);
  }
  throw err;
});
