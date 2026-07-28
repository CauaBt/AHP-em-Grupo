/**
 * chat.js
 * Gerencia a lógica do chatbot: Modo Offline (busca por relevância),
 * Integração com Gemini API, Modo Quiz, Treinamento de Apresentação e Gerador de Casos.
 */
(function() {
    // O frontend apenas encaminha mensagens ao backend; o servidor mantém o contexto da IA.

    // Estado do Chat
    const state = {
        mode: 'learn', // 'learn', 'quiz', 'presentation'
        isGenerating: false,
        activeRequestToken: 0,
        quiz: {
            active: false,
            currentQuestionIdx: 0,
            score: 0,
            questions: []
        },
        presentation: {
            active: false,
            currentQuestionIdx: 0,
            questions: []
        },
        history: [], // Histórico de mensagens formatado para a UI e persistência
        requestController: null
    };

    /**
     * Inicializa a conversa com a mensagem de boas-vindas padrão.
     */
    function getWelcomeMessage() {
        return "Olá! Sou um assistente especializado em AHP em Grupo.\n\nPosso explicar conceitos, resolver dúvidas, mostrar exemplos, ajudar em exercícios, explicar cálculos, comparar métodos multicritério e auxiliar nos estudos sobre tomada de decisão.\n\nComo posso ajudar você hoje?";
    }

    // --- MODO QUIZ ---

    function startQuiz() {
        state.mode = 'quiz';
        state.quiz.active = true;
        state.quiz.score = 0;
        state.quiz.currentQuestionIdx = 0;
        
        // Embaralha e seleciona 10 perguntas da base de conhecimento
        state.quiz.questions = [...AHPKnowledgeBase.quizQuestions]
            .sort(() => Math.random() - 0.5)
            .slice(0, 10);

        const welcomeText = `### MODO QUIZ INICIADO! 📝\n\nEu vou fazer **10 perguntas** sobre AHP e AHP em Grupo para testar seus conhecimentos. Ao final, darei a sua nota.\n\nVamos começar! Aqui está a primeira pergunta:\n\n---`;
        return welcomeText + "\n\n" + renderCurrentQuizQuestion();
    }

    function renderCurrentQuizQuestion() {
        const q = state.quiz.questions[state.quiz.currentQuestionIdx];
        let text = `**Pergunta ${state.quiz.currentQuestionIdx + 1} de 10:**\n### ${q.question}\n\n`;
        q.options.forEach((opt, idx) => {
            const letters = ['A', 'B', 'C', 'D'];
            text += `* **${letters[idx]})** ${opt}\n`;
        });
        return text;
    }

    function handleQuizAnswer(answerText) {
        if (!state.quiz.active) return '';

        const q = state.quiz.questions[state.quiz.currentQuestionIdx];
        const letters = ['A', 'B', 'C', 'D'];
        
        // Identificar qual opção o usuário escolheu (por letra ou por texto contido)
        let chosenIdx = -1;
        const normalizedAnswer = answerText.trim().toUpperCase();
        
        // Verifica se respondeu apenas a letra (A, B, C, D)
        if (normalizedAnswer.length === 1 && ['A', 'B', 'C', 'D'].includes(normalizedAnswer)) {
            chosenIdx = letters.indexOf(normalizedAnswer);
        } else {
            // Busca match textual
            chosenIdx = q.options.findIndex(opt => 
                answerText.toLowerCase().includes(opt.toLowerCase()) || 
                opt.toLowerCase().includes(answerText.toLowerCase())
            );
        }

        if (chosenIdx === -1) {
            return `Desculpe, não entendi sua resposta. Por favor, responda com a letra da opção (ex: **A**, **B**, **C** ou **D**) ou clique em uma das sugestões abaixo.\n\n` + renderCurrentQuizQuestion();
        }

        const isCorrect = chosenIdx === q.correctOptionIndex;
        let feedback = '';

        if (isCorrect) {
            state.quiz.score++;
            feedback = `### ✅ CORRETO!\n\nVocê respondeu: **${letters[chosenIdx]}) ${q.options[chosenIdx]}**\n\n`;
        } else {
            feedback = `### ❌ INCORRETO.\n\nVocê respondeu: **${letters[chosenIdx]}) ${q.options[chosenIdx]}**\n\n`;
            feedback += `A resposta correta é: **${letters[q.correctOptionIndex]}) ${q.options[q.correctOptionIndex]}**\n\n`;
        }

        feedback += `* **Explicação:** ${q.explanation}\n\n---\n`;

        // Avança pergunta
        state.quiz.currentQuestionIdx++;

        if (state.quiz.currentQuestionIdx < 10) {
            feedback += renderCurrentQuizQuestion();
        } else {
            // Fim do quiz
            state.quiz.active = false;
            state.mode = 'learn';
            feedback += `### 🎓 FIM DO QUIZ!\n\nVocê acertou **${state.quiz.score} de 10 perguntas** (${state.quiz.score * 10}% de acerto).\n\n`;
            if (state.quiz.score === 10) {
                feedback += `Espetacular! Você é um mestre em AHP em Grupo! 🌟`;
            } else if (state.quiz.score >= 7) {
                feedback += `Ótimo resultado! Você tem uma base muito sólida. 👍`;
            } else if (state.quiz.score >= 5) {
                feedback += `Bom esforço! Mas vale a pena dar mais uma lida nos tópicos teóricos para fixar os conceitos.`;
            } else {
                feedback += `Estude um pouco mais os nossos tópicos e FAQ, e tente novamente! O aprendizado é um processo contínuo. 📖`;
            }
        }

        return feedback;
    }

    function getQuizOptions() {
        if (!state.quiz.active) return [];
        return ['A', 'B', 'C', 'D'];
    }

    // --- MODO TREINAR APRESENTAÇÃO ---

    function startPresentationTraining() {
        state.mode = 'presentation';
        state.presentation.active = true;
        state.presentation.currentQuestionIdx = 0;
        
        // Seleciona e embaralha as perguntas da banca
        state.presentation.questions = [...AHPKnowledgeBase.presentationQuestions]
            .sort(() => Math.random() - 0.5);

        const welcomeText = `### MODO TREINAMENTO DE BANCA INICIADO! 🎓\n\nAssumirei o papel de **Professor Avaliador da sua banca acadêmica**. Vou lhe fazer perguntas difíceis para testar sua maturidade científica sobre o **AHP em Grupo**.\n\nResponda detalhadamente e eu avaliarei seus argumentos.\n\nPrimeira pergunta:\n\n---`;
        return welcomeText + "\n\n" + renderCurrentPresentationQuestion();
    }

    function renderCurrentPresentationQuestion() {
        return `**Professor:** "${state.presentation.questions[state.presentation.currentQuestionIdx]}"`;
    }

    async function handlePresentationAnswer(answerText, useGemini = false) {
        if (!state.presentation.active) return '';

        let feedback = '';

        if (useGemini) {
            try {
                const currentQuestion = state.presentation.questions[state.presentation.currentQuestionIdx];
                const response = await fetch('/api/chat', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        message: answerText,
                        history: state.history,
                        calculatorReport: '',
                        mode: 'presentation',
                        presentationQuestion: currentQuestion
                    })
                });
                const data = await response.json();
                if (!response.ok || !data.success) {
                    throw new Error(data.error || 'Falha ao conversar com o backend.');
                }
                feedback = data.response;
                
                state.presentation.currentQuestionIdx++;
                
                if (state.presentation.currentQuestionIdx >= state.presentation.questions.length) {
                    state.presentation.active = false;
                    state.mode = 'learn';
                    feedback += `\n\n---\n**Banca:** "Damos por encerrada a rodada de arguições. Parabéns por concluir o seu treinamento de apresentação!"`;
                }
                
                return feedback;
            } catch (err) {
                console.warn("Falha no backend durante apresentação, usando feedback offline.", err);
            }
        }

        // --- AVALIAÇÃO OFFLINE (Baseada em palavras-chave importantes) ---
        const currentQuestion = state.presentation.questions[state.presentation.currentQuestionIdx];
        const normAnswer = answerText.toLowerCase();
        let score = 0;
        let tips = '';

        // Avaliação genérica com base na pergunta atual
        if (state.presentation.currentQuestionIdx === 0) { // Dependência de critérios
            if (normAnswer.includes("anp") || normAnswer.includes("rede")) {
                score = 2;
                tips = "Excelente menção ao ANP (Analytic Network Process) como método para modelar dependências.";
            } else if (normAnswer.includes("independe") || normAnswer.includes("correl")) {
                score = 1;
                tips = "Você mencionou a hipótese de independência. Lembre-se de pontuar que a correlação gera dupla contagem de peso.";
            } else {
                tips = "Faltou citar o ANP (Analytic Network Process) ou a redundância e dupla contagem de pesos na presença de critérios correlacionados.";
            }
        } else if (state.presentation.currentQuestionIdx === 1) { // AIJ x AIP
            if (normAnswer.includes("matriz") || normAnswer.includes("julgamento") || normAnswer.includes("consens") || normAnswer.includes("homogen")) {
                score = 2;
                tips = "Boa resposta. O AIJ unifica os julgamentos (matrizes) antes das prioridades, assumindo que o comitê opera sob valores comuns.";
            } else {
                tips = "Dica: Destaque que o AIJ trata o comitê como uma única entidade virtual que negocia julgamentos compartilhados.";
            }
        } else if (state.presentation.currentQuestionIdx === 2) { // CR inconsistente
            if (normAnswer.includes("revisar") || normAnswer.includes("debater") || normAnswer.includes("refazer") || normAnswer.includes("escala")) {
                score = 2;
                tips = "Correto. O CR > 0.10 exige revisão de julgamentos. O facilitador deve focar nos critérios mais inconsistentes para novo debate.";
            } else {
                tips = "Dica: Explique que o CR alto não pode ser aceito simplesmente. O facilitador deve reavaliar os pontos de maior contradição na escala de Saaty.";
            }
        } else { // Geral
            if (normAnswer.length > 50) {
                score = 1;
                tips = "Sua resposta foi detalhada, o que demonstra domínio de vocabulário.";
            } else {
                tips = "Dica de banca: Seja mais prolixo e conceitual. Em defesas acadêmicas, respostas curtas demonstram insegurança.";
            }
        }

        feedback = `### 🎓 AVALIAÇÃO DA BANCA (OFFLINE):\n\n`;
        if (score === 2) {
            feedback += `**Professor:** "Resposta muito consistente! ${tips}"\n\n`;
        } else if (score === 1) {
            feedback += `**Professor:** "Resposta aceitável, mas incompleta. ${tips}"\n\n`;
        } else {
            feedback += `**Professor:** "Resposta fraca. ${tips}"\n\n`;
        }

        // Próxima pergunta
        state.presentation.currentQuestionIdx++;

        if (state.presentation.currentQuestionIdx < 3) { // Limita a 3 perguntas no modo offline
            feedback += `---\n` + renderCurrentPresentationQuestion();
        } else {
            state.presentation.active = false;
            state.mode = 'learn';
            feedback += `---\n**Professor:** "Damos por encerrada a arguição. Seu treinamento está concluído. Estude as dicas para a sua banca real!"`;
        }

        return feedback;
    }

    // --- GERADOR DE EXEMPLOS ---

    function cancelActiveGeneration() {
        state.isGenerating = false;
        state.activeRequestToken += 1;
        if (state.requestController) {
            state.requestController.abort();
            state.requestController = null;
        }
    }

    function generateExampleCase(template = null) {
        const templates = AHPKnowledgeBase.caseTemplates;
        const selectedTemplate = template || templates[Math.floor(Math.random() * templates.length)];
        
        let text = `### 🌟 CASO DE EXEMPLO CARREGADO!\n\n`;
        text += `**Título:** ${selectedTemplate.title}\n`;
        text += `**Cenário:** ${selectedTemplate.scenario}\n\n`;
        text += `**Critérios de Avaliação:**\n`;
        selectedTemplate.criteria.forEach((c, i) => text += `${i+1}. ${c}\n`);
        text += `\n**Alternativas Disponíveis:**\n`;
        selectedTemplate.alternatives.forEach((a, i) => text += `${i+1}. ${a}\n`);
        text += `\n**Decidores Participantes:**\n`;
        selectedTemplate.participants.forEach(p => text += `* **${p.name}** (Peso relativo: ${p.weight})\n`);
        
        text += `\n*A estrutura deste caso foi carregada automaticamente na **Calculadora AHP** à direita. Abra a aba 'Julgamentos' para começar a inserir as comparações e calcular os resultados!*`;
        
        const judgments = AHPKnowledgeBase.buildExampleJudgments(
            selectedTemplate.participants,
            selectedTemplate.criteria,
            selectedTemplate.alternatives
        );

        return {
            text: text,
            setup: {
                criteria: [...selectedTemplate.criteria],
                alternatives: [...selectedTemplate.alternatives],
                participants: JSON.parse(JSON.stringify(selectedTemplate.participants)),
                aggregationMethod: 'AIJ'
            },
            judgments
        };
    }

    // Exportar módulo de chat
    window.AHPChat = {
        state,
        getWelcomeMessage,
        cancelActiveGeneration,
        startQuiz,
        handleQuizAnswer,
        getQuizOptions,
        startPresentationTraining,
        handlePresentationAnswer,
        generateExampleCase
    };
})();
