const express = require('express');
const rateLimit = require('express-rate-limit');
const { generateResponse } = require('../services/gemini-service');
const systemPrompt = require('../prompts/system-prompt');

const router = express.Router();

const chatLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 30,
  standardHeaders: true,
  legacyHeaders: false
});

function validateBody(req, res, next) {
  const { message, history, calculatorReport, mode, presentationQuestion } = req.body || {};
  if (typeof message !== 'string' || !message.trim()) {
    return res.status(400).json({ success: false, error: 'Mensagem inválida.' });
  }
  if (history !== undefined && !Array.isArray(history)) {
    return res.status(400).json({ success: false, error: 'Histórico inválido.' });
  }
  if (calculatorReport !== undefined && typeof calculatorReport !== 'string') {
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
    const { message, history = [], calculatorReport = '', mode = 'chat', presentationQuestion = '' } = req.body;
    const response = await generateResponse({ message, history, calculatorReport, systemPrompt, mode, presentationQuestion });
    res.json({ success: true, response });
  } catch (error) {
    console.error('Erro no endpoint /api/chat:', error.message);
    res.status(500).json({ success: false, error: 'Não foi possível processar a solicitação no momento.' });
  }
});

module.exports = router;
