const express = require('express');
const rateLimit = require('express-rate-limit');
const { generateResponse } = require('../services/ai-service');
const systemPrompt = require('../prompts/system-prompt');

const router = express.Router();

const chatLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false
});

function validateBody(req, res, next) {
  const { message, history, calculatorReport, report, mode, presentationQuestion } = req.body || {};
  if (typeof message !== 'string' || !message.trim()) {
    return res.status(400).json({ success: false, error: 'Mensagem inválida.' });
  }
  if (history !== undefined && !Array.isArray(history)) {
    return res.status(400).json({ success: false, error: 'Histórico inválido.' });
  }
  if (calculatorReport !== undefined && typeof calculatorReport !== 'string') {
    return res.status(400).json({ success: false, error: 'Relatório inválido.' });
  }
  if (report !== undefined && typeof report !== 'string') {
    return res.status(400).json({ success: false, error: 'Relatório inválido.' });
  }
  if (mode !== undefined && typeof mode !== 'string') {
    return res.status(400).json({ success: false, error: 'Modo inválido.' });
  }
  if (presentationQuestion !== undefined && typeof presentationQuestion !== 'string') {
    return res.status(400).json({ success: false, error: 'Pergunta de apresentação inválida.' });
  }
  next();
}

router.post('/', chatLimiter, validateBody, async (req, res) => {
  try {
    const { message, history = [], calculatorReport = '', report = '', mode = 'chat', presentationQuestion = '' } = req.body;
    const responseBody = await generateResponse({
      message,
      history,
      calculatorReport: calculatorReport || report,
      systemPrompt,
      mode,
      presentationQuestion
    });
    res.json({ success: true, response: responseBody });
  } catch (error) {
    console.error('Erro no endpoint /api/chat:', error.message);
    const safeMessage = /invalid api key|chave.*inválida|não configurada|timeout|tempo de requisição/i.test(error.message)
      ? error.message
      : 'Não foi possível processar a solicitação no momento.';
    res.status(500).json({ success: false, error: safeMessage });
  }
});

module.exports = router;
