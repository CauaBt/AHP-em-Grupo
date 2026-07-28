const express = require('express');
const path = require('path');
const net = require('net');
const compression = require('compression');
const cors = require('cors');
const helmet = require('helmet');
const { log } = require('./utils/logger');
const chatRouter = require('./routes/chat');

const app = express();
const PREFERRED_PORT = Number(process.env.PORT) || 3006;
const MAX_PORT_TRIES = 10;
const APP_VERSION = '1.0.0';
const startTime = Date.now();

app.disable('x-powered-by');
app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      scriptSrc: ["'self'", 'https://cdn.jsdelivr.net'],
      scriptSrcElem: ["'self'", 'https://cdn.jsdelivr.net'],
      connectSrc: ["'self'", 'https://cdn.jsdelivr.net'],
      imgSrc: ["'self'", 'data:'],
      styleSrc: ["'self'", "'unsafe-inline'", 'https://fonts.googleapis.com'],
      fontSrc: ["'self'", 'https://fonts.gstatic.com'],
      objectSrc: ["'none'"],
      baseUri: ["'self'"],
      frameAncestors: ["'none'"]
    }
  }
}));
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

app.get('/api/health', (_req, res) => {
  const aiConfigured = Boolean(
    (process.env.OPENAI_API_KEY && process.env.OPENAI_API_KEY.trim()) ||
    (process.env.GROQ_API_KEY && process.env.GROQ_API_KEY.trim())
  );
  const provider = process.env.OPENAI_API_KEY || process.env.GROQ_API_KEY ? (process.env.OPENAI_API_KEY ? 'openai' : 'groq') : 'none';
  const status = aiConfigured ? 'ok' : 'warning';

  log(`Health check concluído. Status: ${status}; AI provider: ${provider}=${aiConfigured}`);
  res.json({
    status,
    ai: provider,
    configured: aiConfigured,
    timestamp: new Date().toISOString()
  });
});

app.use('/api/chat', chatRouter);

app.get('*', (_req, res) => {
  res.sendFile(path.join(__dirname, '..', 'public', 'index.html'));
});

function isPortAvailable(port) {
  return new Promise((resolve) => {
    const server = net.createServer();
    server.once('error', () => resolve(false));
    server.once('listening', () => {
      server.close(() => resolve(true));
    });
    server.listen(port, '127.0.0.1');
  });
}

async function startServer(port, attempt = 1) {
  const available = await isPortAvailable(port);
  if (!available) {
    if (attempt < MAX_PORT_TRIES) {
      const nextPort = port + 1;
      log(`Porta ${port} já em uso. Tentando na porta ${nextPort}...`);
      return startServer(nextPort, attempt + 1);
    }
    log(`Porta ${port} já em uso e não foi possível encontrar uma porta livre.`);
    process.exit(1);
  }

  app.listen(port, () => {
    log(`Servidor iniciado na porta ${port}`);
    log(`Versão da aplicação: ${APP_VERSION}`);
  }).on('error', (err) => {
    if (err.code === 'EADDRINUSE' && attempt < MAX_PORT_TRIES) {
      const nextPort = port + 1;
      log(`Porta ${port} já em uso. Tentando na porta ${nextPort}...`);
      return startServer(nextPort, attempt + 1);
    }
    if (err.code === 'EADDRINUSE') {
      log(`Porta ${port} já em uso e não foi possível encontrar uma porta livre.`);
      process.exit(1);
    }
    throw err;
  });
}

startServer(PREFERRED_PORT).catch((err) => {
  log(`Falha ao iniciar o servidor: ${err.message}`);
  process.exit(1);
});
