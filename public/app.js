/**
 * app.js
 * Orquestrador principal da aplicação. Controla eventos, renderização de UI,
 * fluxo do chat (IAs, Quiz, Apresentação), calculadora AHP e gráficos (Chart.js).
 */
(function() {
    
    // Instâncias Globais de Gráficos (Chart.js) para permitir destruição pré-renderização
    let prioritiesChartInstance = null;
    let criteriaChartInstance = null;

    // Estado da Calculadora AHP
    let calcSetup = {
        criteria: [],
        alternatives: [],
        participants: [],
        aggregationMethod: 'AIJ'
    };
    let calcJudgments = {}; // { participantName: { criteria: [[]], alternatives: { critName: [[]] } } }
    let calculationResults = null;

    // Inicialização da Aplicação
    window.addEventListener('DOMContentLoaded', () => {
        // Inicializar ícones do Lucide
        AHPUtils.updateIcons();

        // Carregar configurações e dados do LocalStorage
        loadSettingsFromStorage();
        loadHistoryFromStorage();
        loadCalculatorStateFromStorage();

        // Registrar Event Listeners
        registerUIEventListeners();
        registerCalculatorEventListeners();
        registerChatEventListeners();

        // Inicializar elementos da Sidebar
        renderQuickTopics();
        renderExampleCases();
        registerKnowledgeSearch();
        
        // Exibir mensagem de boas-vindas inicial no chat se o histórico estiver vazio
        if (AHPChat.state.history.length === 0) {
            appendMessage('bot', AHPChat.getWelcomeMessage(), true);
        } else {
            renderChatHistory();
        }

        // Atualizar badges da UI
        updateAIServiceStatus();
    });

    // --- CARREGAMENTO DE PERSISTÊNCIA ---

    function loadSettingsFromStorage() {
        const geminiActive = AHPStorage.getIAActive();
        const geminiConfigPanel = document.getElementById('gemini-config-panel');
        
        document.getElementById('gemini-toggle').checked = geminiActive;
        geminiConfigPanel.classList.toggle('hidden', !geminiActive);
        updateAIServiceStatus();
    }

    function loadHistoryFromStorage() {
        AHPChat.state.history = AHPStorage.getChatHistory();
        renderChatHistoryList();
    }

    function loadCalculatorStateFromStorage() {
        const saved = AHPStorage.getCalculatorState();
        if (saved) {
            calcSetup = saved.setup || calcSetup;
            calcJudgments = saved.judgments || calcJudgments;
            calculationResults = saved.results || null;
            
            // Sincronizar UI do setup
            renderCriteriaTags();
            renderAlternativesTags();
            renderParticipantsList();
            
            // Selecionar rádio do método
            const radio = document.querySelector(`input[name="aggregation-method"][value="${calcSetup.aggregationMethod}"]`);
            if (radio) radio.checked = true;

            // Se existiam resultados, renderiza
            if (calculationResults) {
                renderResultsTab();
            }
        }
    }

    function saveCalculatorStateToStorage() {
        AHPStorage.saveCalculatorState({
            setup: calcSetup,
            judgments: calcJudgments,
            results: calculationResults
        });
    }

    // --- EVENT LISTENERS DA INTERFACE GERAL (UX) ---

    function registerUIEventListeners() {
        // Toggle da Calculadora
        const calcPanel = document.getElementById('calculator-panel');
        const btnToggleCalc = document.getElementById('btn-toggle-calculator');
        const btnCloseCalc = document.getElementById('btn-close-calculator');

        const toggleCalc = () => {
            calcPanel.classList.toggle('collapsed');
            AHPUtils.updateIcons();
        };

        btnToggleCalc.addEventListener('click', toggleCalc);
        btnCloseCalc.addEventListener('click', () => calcPanel.classList.add('collapsed'));

        // Toggle do Menu Mobile (Sidebar escura)
        const sidebar = document.getElementById('sidebar');
        const btnMenuMobile = document.getElementById('mobile-menu-toggle');
        const btnCloseSidebarMobile = document.getElementById('mobile-sidebar-close');

        btnMenuMobile.addEventListener('click', () => sidebar.classList.remove('collapsed'));
        btnCloseSidebarMobile.addEventListener('click', () => sidebar.classList.add('collapsed'));

        // Toggle do Gemini AI Config Panel
        const geminiToggle = document.getElementById('gemini-toggle');
        const geminiConfigPanel = document.getElementById('gemini-config-panel');

        geminiToggle.addEventListener('change', (e) => {
            const active = e.target.checked;
            AHPStorage.saveIAActive(active);
            geminiConfigPanel.classList.toggle('hidden', !active);
            updateAIServiceStatus();
            AHPUtils.showToast(`Modo IA ${active ? 'ativado' : 'desativado'}.`, 'info');
        });

        const saveKeyButton = document.getElementById('btn-save-gemini-key');
        if (saveKeyButton) {
            saveKeyButton.addEventListener('click', () => {
                AHPUtils.showToast('A chave agora fica apenas no servidor. Nenhuma chave é necessária no navegador.', 'info');
            });
        }

        const testGeminiButton = document.getElementById('btn-test-gemini');
        if (testGeminiButton) {
            testGeminiButton.addEventListener('click', async () => {
                await updateAIServiceStatus();
                const statusEl = document.getElementById('gemini-connection-status');
                if (statusEl && statusEl.textContent.includes('pronta')) {
                    AHPUtils.showToast('Backend do Gemini está online.', 'success');
                } else {
                    AHPUtils.showToast('Não foi possível validar o backend no momento.', 'error');
                }
            });
        }

        // Limpar histórico de conversas
        document.getElementById('clear-chat-history').addEventListener('click', () => {
            AHPUtils.showConfirmDialog(
                'Limpar Histórico',
                'Tem certeza de que deseja apagar todas as conversas do histórico? Esta ação é irreversível.',
                () => {
                    AHPChat.state.history = [];
                    AHPStorage.saveChatHistory([]);
                    document.getElementById('chat-messages-container').innerHTML = '';
                    appendMessage('bot', AHPChat.getWelcomeMessage(), true);
                    renderChatHistoryList();
                    AHPUtils.showToast('Histórico de conversas limpo.', 'success');
                }
            );
        });

        // Mudança de modos da plataforma nas guias da sidebar
        const navLinks = document.querySelectorAll('.nav-link');
        navLinks.forEach(link => {
            link.addEventListener('click', (e) => {
                const target = e.currentTarget;
                navLinks.forEach(l => l.classList.remove('active'));
                target.classList.add('active');

                const mode = target.getAttribute('data-mode');
                switchPlatformMode(mode);
                
                // Em dispositivos móveis, fecha o menu automaticamente após selecionar
                if (window.innerWidth <= 768) {
                    sidebar.classList.add('collapsed');
                }
            });
        });

        // Abas da Calculadora
        const tabButtons = document.querySelectorAll('.tab-btn');
        tabButtons.forEach(btn => {
            btn.addEventListener('click', (e) => {
                const targetTab = e.target.getAttribute('data-tab');
                switchCalculatorTab(targetTab);
            });
        });

        // Nova conversa / cancelamento
        document.getElementById('btn-new-conversation').addEventListener('click', () => {
            AHPChat.state.history = [];
            AHPStorage.saveChatHistory([]);
            document.getElementById('chat-messages-container').innerHTML = '';
            appendMessage('bot', AHPChat.getWelcomeMessage(), true);
            renderChatHistoryList();
            AHPUtils.showToast('Nova conversa iniciada.', 'info');
        });

        document.getElementById('btn-cancel-response').addEventListener('click', () => {
            AHPChat.cancelActiveGeneration();
            hideTypingIndicator();
            AHPUtils.showToast('Resposta cancelada.', 'info');
        });

        // Gerador de Exemplos
        document.getElementById('btn-generate-example').addEventListener('click', () => {
            AHPUtils.showConfirmDialog(
                'Gerar Caso Exemplo',
                'Isso substituirá o projeto e as matrizes ativas na calculadora. Deseja prosseguir?',
                () => {
                    const result = AHPChat.generateExampleCase();
                    
                    // Atualiza a calculadora
                    loadCaseIntoCalculator(result.setup);
                    
                    // Injeta a mensagem no chat
                    appendMessage('bot', result.text);
                    
                    // Abre a calculadora automaticamente se estiver fechada
                    calcPanel.classList.remove('collapsed');
                    switchCalculatorTab('calc-judgments');
                    
                    AHPUtils.showToast('Caso carregado na calculadora!', 'success');
                }
            );
        });
    }

    function switchPlatformMode(mode) {
        AHPChat.state.mode = mode;
        const titleEl = document.getElementById('chat-mode-title');
        const container = document.getElementById('chat-messages-container');
        
        // Limpar mensagens atuais e sugestões
        container.innerHTML = '';
        
        if (mode === 'learn') {
            titleEl.textContent = 'Aprender & Chat';
            appendMessage('bot', AHPChat.getWelcomeMessage(), true);
            renderSuggestions(['O que é AHP?', 'Qual a diferença de AIJ e AIP?', 'Como funciona a consistência (CR)?']);
        } else if (mode === 'quiz') {
            titleEl.textContent = 'Quiz Interativo';
            const quizStartText = AHPChat.startQuiz();
            appendMessage('bot', quizStartText);
            renderQuizSuggestions();
        } else if (mode === 'flashcards') {
            titleEl.textContent = 'Flashcards de Estudo';
            renderFlashcardWelcome();
        } else if (mode === 'presentation') {
            titleEl.textContent = 'Treinar Apresentação';
            const presStartText = AHPChat.startPresentationTraining();
            appendMessage('bot', presStartText);
            renderSuggestions(['Estou pronto', 'Não sei responder', 'Pode repetir?']);
        }
    }

    function switchCalculatorTab(tabId) {
        const tabButtons = document.querySelectorAll('.tab-btn');
        const tabContents = document.querySelectorAll('.tab-content');

        tabButtons.forEach(b => {
            if (b.getAttribute('data-tab') === tabId) {
                b.classList.add('active');
            } else {
                b.classList.remove('active');
            }
        });

        tabContents.forEach(c => {
            if (c.id === tabId) {
                c.classList.remove('hidden');
            } else {
                c.classList.add('hidden');
            }
        });

        // Gatilho de renderização de matrizes se abrir a aba de julgamentos
        if (tabId === 'calc-judgments') {
            initializeAndRenderJudgmentsTab();
        }
    }

    async function updateAIServiceStatus() {
        const badge = document.getElementById('ai-status-badge');
        const statusEl = document.getElementById('gemini-connection-status');
        const isToggleActive = document.getElementById('gemini-toggle').checked;

        if (!isToggleActive) {
            badge.className = 'badge badge-offline';
            badge.textContent = 'Offline';
            if (statusEl) {
                statusEl.textContent = 'A IA está desativada.';
                statusEl.className = 'connection-status';
            }
            return;
        }

        badge.className = 'badge badge-online';
        badge.textContent = 'Online';
        if (statusEl) {
            statusEl.textContent = 'Verificando backend...';
            statusEl.className = 'connection-status testing';
        }

        try {
            const response = await fetch('/api/health');
            const data = await response.json();
            if (data.status === 'ok' && data.gemini === 'connected') {
                if (statusEl) {
                    statusEl.textContent = 'IA online e pronta.';
                    statusEl.className = 'connection-status connected';
                }
            } else {
                if (statusEl) {
                    statusEl.textContent = 'IA indisponível no momento.';
                    statusEl.className = 'connection-status error';
                }
            }
        } catch (error) {
            if (statusEl) {
                statusEl.textContent = 'Backend indisponível.';
                statusEl.className = 'connection-status error';
            }
        }
    }

    // --- RENDERIZADORES DE TÓPICOS SIDEBAR ---

    function renderQuickTopics() {
        const list = document.getElementById('quick-topics-list');
        list.innerHTML = '';
        
        AHPKnowledgeBase.topics.forEach(topic => {
            const btn = document.createElement('button');
            btn.className = 'quick-topic-btn';
            btn.textContent = topic.title;
            btn.addEventListener('click', () => {
                if (AHPChat.state.mode !== 'learn') {
                    switchPlatformMode('learn');
                }
                appendMessage('user', `Me explique sobre ${topic.title}`);
                processBotResponse(`Explique sobre ${topic.id}`);
            });
            list.appendChild(btn);
        });
    }

    function renderExampleCases() {
        const list = document.getElementById('example-cases-list');
        list.innerHTML = '';

        AHPKnowledgeBase.caseTemplates.forEach((template, idx) => {
            const btn = document.createElement('button');
            btn.className = 'quick-topic-btn';
            btn.textContent = template.title;
            btn.addEventListener('click', () => {
                const result = AHPChat.generateExampleCase(template);
                loadCaseIntoCalculator(result.setup);
                if (result.judgments) {
                    calcJudgments = result.judgments;
                    saveCalculatorStateToStorage();
                }
                appendMessage('bot', result.text);
                document.getElementById('calculator-panel').classList.remove('collapsed');
                switchCalculatorTab('calc-judgments');
                AHPUtils.showToast(`Exemplo carregado: ${template.title}`, 'success');
            });
            list.appendChild(btn);
        });
    }

    function registerKnowledgeSearch() {
        const input = document.getElementById('knowledge-search-input');
        const results = document.getElementById('knowledge-search-results');

        input.addEventListener('input', () => {
            const query = input.value.trim().toLowerCase();
            if (!query) {
                results.innerHTML = '<span class="config-hint">Busque por AHP, AIJ, CR, flashcards ou perguntas frequentes.</span>';
                return;
            }

            const matches = [];
            AHPKnowledgeBase.topics.forEach(topic => {
                const haystack = `${topic.title} ${topic.shortDesc} ${topic.content} ${topic.relatedQuestions.join(' ')}`.toLowerCase();
                if (haystack.includes(query)) {
                    matches.push({ type: 'topic', title: topic.title, text: topic.shortDesc });
                }
            });

            AHPKnowledgeBase.flashcards.forEach(card => {
                const haystack = `${card.front} ${card.back}`.toLowerCase();
                if (haystack.includes(query)) {
                    matches.push({ type: 'flashcard', title: card.front, text: card.back });
                }
            });

            AHPKnowledgeBase.quizQuestions.forEach(question => {
                const haystack = `${question.question} ${question.explanation}`.toLowerCase();
                if (haystack.includes(query)) {
                    matches.push({ type: 'faq', title: question.question, text: question.explanation });
                }
            });

            if (matches.length === 0) {
                results.innerHTML = '<span class="config-hint">Nenhum resultado encontrado para esta busca.</span>';
                return;
            }

            results.innerHTML = '';
            matches.slice(0, 6).forEach(item => {
                const row = document.createElement('button');
                row.className = 'search-result-item';
                row.innerHTML = `<strong>${item.title}</strong><span>${item.text}</span>`;
                row.addEventListener('click', () => {
                    if (AHPChat.state.mode !== 'learn') {
                        switchPlatformMode('learn');
                    }
                    appendMessage('user', `Me explique sobre ${item.title}`);
                    processBotResponse(`Explique sobre ${item.title}`);
                });
                results.appendChild(row);
            });
        });
    }

    // --- EVENT LISTENERS E LÓGICA DA CALCULADORA AHP ---

    function registerCalculatorEventListeners() {
        // Aba 1: Adicionar Critério
        const critInput = document.getElementById('criteria-input');
        const btnAddCrit = document.getElementById('btn-add-criterion');
        
        const addCrit = () => {
            const val = critInput.value.trim();
            if (val && !calcSetup.criteria.includes(val)) {
                calcSetup.criteria.push(val);
                critInput.value = '';
                renderCriteriaTags();
                saveCalculatorStateToStorage();
                AHPUtils.showToast(`Critério "${val}" adicionado.`, 'success');
            }
        };
        btnAddCrit.addEventListener('click', addCrit);
        critInput.addEventListener('keypress', (e) => { if (e.key === 'Enter') addCrit(); });

        // Aba 1: Adicionar Alternativa
        const altInput = document.getElementById('alternatives-input');
        const btnAddAlt = document.getElementById('btn-add-alternative');
        
        const addAlt = () => {
            const val = altInput.value.trim();
            if (val && !calcSetup.alternatives.includes(val)) {
                calcSetup.alternatives.push(val);
                altInput.value = '';
                renderAlternativesTags();
                saveCalculatorStateToStorage();
                AHPUtils.showToast(`Alternativa "${val}" adicionada.`, 'success');
            }
        };
        btnAddAlt.addEventListener('click', addAlt);
        altInput.addEventListener('keypress', (e) => { if (e.key === 'Enter') addAlt(); });

        // Aba 1: Adicionar Participante
        const partNameInput = document.getElementById('participant-name-input');
        const partWeightInput = document.getElementById('participant-weight-input');
        const btnAddPart = document.getElementById('btn-add-participant');

        const addPart = () => {
            const name = partNameInput.value.trim();
            const weight = parseFloat(partWeightInput.value);
            
            if (!name) {
                AHPUtils.showToast('Insira o nome do participante.', 'warning');
                return;
            }
            if (isNaN(weight) || weight <= 0) {
                AHPUtils.showToast('Insira um peso válido maior que zero.', 'warning');
                return;
            }
            if (calcSetup.participants.some(p => p.name === name)) {
                AHPUtils.showToast('Este nome de participante já existe.', 'warning');
                return;
            }

            calcSetup.participants.push({ name, weight });
            partNameInput.value = '';
            partWeightInput.value = '1';
            renderParticipantsList();
            saveCalculatorStateToStorage();
            AHPUtils.showToast(`Participante "${name}" adicionado.`, 'success');
        };
        btnAddPart.addEventListener('click', addPart);
        partNameInput.addEventListener('keypress', (e) => { if (e.key === 'Enter') addPart(); });

        // Igualar pesos
        document.getElementById('btn-equalize-weights').addEventListener('click', () => {
            if (calcSetup.participants.length === 0) return;
            calcSetup.participants.forEach(p => p.weight = 1.0);
            renderParticipantsList();
            saveCalculatorStateToStorage();
            AHPUtils.showToast('Pesos igualados a 1.0.', 'success');
        });

        // Método de Agregação
        document.querySelectorAll('input[name="aggregation-method"]').forEach(radio => {
            radio.addEventListener('change', (e) => {
                calcSetup.aggregationMethod = e.target.value;
                saveCalculatorStateToStorage();
            });
        });

        // Botão Prosseguir da Aba 1 -> Aba 2
        document.getElementById('btn-setup-to-judgments').addEventListener('click', () => {
            // Validações obrigatórias antes de avançar
            if (calcSetup.criteria.length < 2) {
                AHPUtils.showToast('Adicione pelo menos 2 critérios.', 'warning');
                return;
            }
            if (calcSetup.alternatives.length < 2) {
                AHPUtils.showToast('Adicione pelo menos 2 alternativas.', 'warning');
                return;
            }
            if (calcSetup.participants.length < 1) {
                AHPUtils.showToast('Adicione pelo menos 1 participante.', 'warning');
                return;
            }

            switchCalculatorTab('calc-judgments');
        });

        // Botão Voltar da Aba 2 -> Aba 1
        document.getElementById('btn-judgments-back-setup').addEventListener('click', () => {
            switchCalculatorTab('calc-setup');
        });

        // Seletores de Matriz na Aba 2
        document.getElementById('judge-select').addEventListener('change', renderActiveJudgmentMatrix);
        document.getElementById('matrix-context-select').addEventListener('change', renderActiveJudgmentMatrix);

        // Preenchimento rápido consistente
        document.getElementById('btn-fill-consistent').addEventListener('click', () => {
            fillActiveMatrixWithConsistentValues();
        });

        // Rodar Cálculo AHP
        document.getElementById('btn-run-calculation').addEventListener('click', runFullAHPCalculation);

        // Ações de Exportação / Importação da Aba de Resultados
        document.getElementById('btn-export-chat').addEventListener('click', sendResultsToChat);
        document.getElementById('btn-export-markdown').addEventListener('click', downloadMarkdownReport);
        document.getElementById('btn-export-json').addEventListener('click', exportProjectJSON);
        
        // Importar Projeto
        const fileInput = document.getElementById('import-json-file');
        fileInput.addEventListener('change', importProjectJSON);
    }

    // --- CARREGADORES E RENDERIZADORES DE TAGS DE CONFIGURAÇÃO (ABA 1) ---

    function renderCriteriaTags() {
        const container = document.getElementById('criteria-tags');
        container.innerHTML = '';
        calcSetup.criteria.forEach((crit, idx) => {
            const tag = document.createElement('span');
            tag.className = 'tag';
            tag.innerHTML = `
                <span>${crit}</span>
                <button type="button" class="tag-remove" data-idx="${idx}"><i data-lucide="x"></i></button>
            `;
            tag.querySelector('.tag-remove').addEventListener('click', (e) => {
                const i = parseInt(e.currentTarget.getAttribute('data-idx'));
                calcSetup.criteria.splice(i, 1);
                renderCriteriaTags();
                saveCalculatorStateToStorage();
            });
            container.appendChild(tag);
        });
        AHPUtils.updateIcons();
    }

    function renderAlternativesTags() {
        const container = document.getElementById('alternatives-tags');
        container.innerHTML = '';
        calcSetup.alternatives.forEach((alt, idx) => {
            const tag = document.createElement('span');
            tag.className = 'tag';
            tag.innerHTML = `
                <span>${alt}</span>
                <button type="button" class="tag-remove" data-idx="${idx}"><i data-lucide="x"></i></button>
            `;
            tag.querySelector('.tag-remove').addEventListener('click', (e) => {
                const i = parseInt(e.currentTarget.getAttribute('data-idx'));
                calcSetup.alternatives.splice(i, 1);
                renderAlternativesTags();
                saveCalculatorStateToStorage();
            });
            container.appendChild(tag);
        });
        AHPUtils.updateIcons();
    }

    function renderParticipantsList() {
        const container = document.getElementById('participants-list-container');
        container.innerHTML = '';
        calcSetup.participants.forEach((part, idx) => {
            const row = document.createElement('div');
            row.className = 'participant-row';
            row.innerHTML = `
                <div class="participant-info">
                    <span class="participant-name">${part.name}</span>
                    <span class="participant-weight">Peso: ${part.weight}</span>
                </div>
                <div class="participant-actions-cell">
                    <button type="button" class="icon-btn duplicate-part-btn" data-idx="${idx}" title="Duplicar"><i data-lucide="copy"></i></button>
                    <button type="button" class="icon-btn remove-part-btn" data-idx="${idx}" title="Remover"><i data-lucide="trash-2"></i></button>
                </div>
            `;
            // Duplicar decidor
            row.querySelector('.duplicate-part-btn').addEventListener('click', (e) => {
                const i = parseInt(e.currentTarget.getAttribute('data-idx'));
                const original = calcSetup.participants[i];
                const newName = original.name + ' (Cópia)';
                if (!calcSetup.participants.some(p => p.name === newName)) {
                    calcSetup.participants.push({ name: newName, weight: original.weight });
                    
                    // Clona os julgamentos se existirem
                    if (calcJudgments[original.name]) {
                        calcJudgments[newName] = JSON.parse(JSON.stringify(calcJudgments[original.name]));
                    }
                    
                    renderParticipantsList();
                    saveCalculatorStateToStorage();
                    AHPUtils.showToast(`Participante "${newName}" duplicado.`, 'success');
                } else {
                    AHPUtils.showToast('Já existe uma cópia deste participante.', 'warning');
                }
            });
            // Remover decidor
            row.querySelector('.remove-part-btn').addEventListener('click', (e) => {
                const i = parseInt(e.currentTarget.getAttribute('data-idx'));
                const name = calcSetup.participants[i].name;
                
                AHPUtils.showConfirmDialog(
                    'Remover Participante',
                    `Deseja realmente remover o participante ${name}? Suas matrizes de julgamento serão apagadas.`,
                    () => {
                        calcSetup.participants.splice(i, 1);
                        delete calcJudgments[name];
                        renderParticipantsList();
                        saveCalculatorStateToStorage();
                        AHPUtils.showToast(`Participante "${name}" removido.`, 'success');
                    }
                );
            });
            container.appendChild(row);
        });
        AHPUtils.updateIcons();
    }

    // --- CARREGAMENTO E GESTÃO DAS MATRIZES DE JULGAMENTO (ABA 2) ---

    function initializeAndRenderJudgmentsTab() {
        const judgeSelect = document.getElementById('judge-select');
        const matrixSelect = document.getElementById('matrix-context-select');
        
        // Popular o select de participantes
        const prevSelectedJudge = judgeSelect.value;
        judgeSelect.innerHTML = '';
        calcSetup.participants.forEach(p => {
            const opt = document.createElement('option');
            opt.value = p.name;
            opt.textContent = p.name;
            judgeSelect.appendChild(opt);
        });
        if (calcSetup.participants.some(p => p.name === prevSelectedJudge)) {
            judgeSelect.value = prevSelectedJudge;
        }

        // Popular o select de contextos (critérios gerais e alternativas sob cada critério)
        const prevSelectedContext = matrixSelect.value;
        matrixSelect.innerHTML = '<option value="criteria">Critérios (Geral)</option>';
        calcSetup.criteria.forEach(crit => {
            const opt = document.createElement('option');
            opt.value = `alt_${crit}`;
            opt.textContent = `Alternativas sob o critério: ${crit}`;
            matrixSelect.appendChild(opt);
        });
        if (matrixSelect.querySelector(`option[value="${prevSelectedContext}"]`)) {
            matrixSelect.value = prevSelectedContext;
        }

        // Inicializar a estrutura de matrizes de julgamento de cada participante no objeto se não existir
        calcSetup.participants.forEach(p => {
            if (!calcJudgments[p.name]) {
                calcJudgments[p.name] = {
                    criteria: createIdentityMatrix(calcSetup.criteria.length),
                    alternatives: {}
                };
            }
            calcSetup.criteria.forEach(crit => {
                if (!calcJudgments[p.name].alternatives[crit]) {
                    calcJudgments[p.name].alternatives[crit] = createIdentityMatrix(calcSetup.alternatives.length);
                }
            });
        });

        // Renderizar a matriz ativa
        renderActiveJudgmentMatrix();
    }

    function createIdentityMatrix(size) {
        const matrix = [];
        for (let i = 0; i < size; i++) {
            const row = [];
            for (let j = 0; j < size; j++) {
                row.push(1.0);
            }
            matrix.push(row);
        }
        return matrix;
    }

    function getActiveMatrixInfo() {
        const judgeName = document.getElementById('judge-select').value;
        const context = document.getElementById('matrix-context-select').value;

        if (!judgeName || !context) return null;

        let matrix = null;
        let labels = [];
        let critName = null;

        if (context === 'criteria') {
            matrix = calcJudgments[judgeName].criteria;
            labels = calcSetup.criteria;
        } else if (context.startsWith('alt_')) {
            critName = context.replace('alt_', '');
            matrix = calcJudgments[judgeName].alternatives[critName];
            labels = calcSetup.alternatives;
        }

        return { judgeName, context, matrix, labels, critName };
    }

    function renderActiveJudgmentMatrix() {
        const info = getActiveMatrixInfo();
        if (!info) return;

        const { matrix, labels, judgeName } = info;
        const n = labels.length;
        const table = document.getElementById('comparison-matrix-table');
        
        // Título da Matriz
        const matrixTitle = document.getElementById('matrix-title');
        matrixTitle.textContent = info.context === 'criteria' 
            ? `Comparações de Critérios por: ${judgeName}`
            : `Alternativas sob o critério "${info.critName}" por: ${judgeName}`;

        table.innerHTML = '';

        // Criar Cabeçalho
        const thead = document.createElement('thead');
        const headerRow = document.createElement('tr');
        headerRow.appendChild(document.createElement('th')); // Célula vazia superior esquerda
        labels.forEach(lbl => {
            const th = document.createElement('th');
            th.textContent = lbl;
            headerRow.appendChild(th);
        });
        thead.appendChild(headerRow);
        table.appendChild(thead);

        // Criar Linhas do Corpo
        const tbody = document.createElement('tbody');
        
        // Escala clássica de Saaty para o dropdown
        const saatyValues = [
            { val: 1.0, text: '1 - Igual importância' },
            { val: 2.0, text: '2 - Intermediário' },
            { val: 3.0, text: '3 - Moderadamente sup.' },
            { val: 4.0, text: '4 - Intermediário' },
            { val: 5.0, text: '5 - Fortemente sup.' },
            { val: 6.0, text: '6 - Intermediário' },
            { val: 7.0, text: '7 - Muito fortemente sup.' },
            { val: 8.0, text: '8 - Intermediário' },
            { val: 9.0, text: '9 - Extremamente sup.' },
            { val: 0.5, text: '1/2 - Intermediário' },
            { val: 0.3333, text: '1/3 - Moderadamente inf.' },
            { val: 0.25, text: '1/4 - Intermediário' },
            { val: 0.2, text: '1/5 - Fortemente inf.' },
            { val: 0.1666, text: '1/6 - Intermediário' },
            { val: 0.1428, text: '1/7 - Muito fortemente inf.' },
            { val: 0.125, text: '1/8 - Intermediário' },
            { val: 0.1111, text: '1/9 - Extremamente inf.' }
        ];

        for (let i = 0; i < n; i++) {
            const tr = document.createElement('tr');
            
            // Primeira coluna (Nome do item)
            const th = document.createElement('th');
            th.textContent = labels[i];
            tr.appendChild(th);

            for (let j = 0; j < n; j++) {
                const td = document.createElement('td');
                
                if (i === j) {
                    // Diagonal Principal: Sempre 1.0
                    td.className = 'matrix-cell-diagonal';
                    td.textContent = '1';
                } else if (i < j) {
                    // Triângulo Superior: Seleção editável (Dropdown)
                    const select = document.createElement('select');
                    select.className = 'matrix-select';
                    select.setAttribute('data-row', i);
                    select.setAttribute('data-col', j);

                    saatyValues.forEach(optVal => {
                        const opt = document.createElement('option');
                        opt.value = optVal.val;
                        opt.textContent = optVal.text.split(' - ')[0]; // Mostra apenas o número
                        opt.title = optVal.text;
                        // Selecionar valor aproximado
                        if (Math.abs(matrix[i][j] - optVal.val) < 0.01) {
                            opt.selected = true;
                        }
                        select.appendChild(opt);
                    });

                    // Evento de alteração no dropdown
                    select.addEventListener('change', (e) => {
                        const val = parseFloat(e.target.value);
                        const row = parseInt(e.target.getAttribute('data-row'));
                        const col = parseInt(e.target.getAttribute('data-col'));

                        // Atualiza célula e sua recíproca
                        matrix[row][col] = val;
                        matrix[col][row] = 1 / val;

                        saveCalculatorStateToStorage();
                        renderActiveJudgmentMatrix();
                    });

                    td.appendChild(select);
                } else {
                    // Triângulo Inferior: Recíproca Automática (Não editável na tabela)
                    td.className = 'reciprocal-cell';
                    td.textContent = AHPUtils.formatFraction(matrix[i][j]);
                }
                
                tr.appendChild(td);
            }
            tbody.appendChild(tr);
        }
        table.appendChild(tbody);

        // Exibir análise de consistência em tempo real para a matriz ativa
        updateMatrixConsistencyFeedback(matrix);
    }

    function updateMatrixConsistencyFeedback(matrix) {
        const feedbackDiv = document.getElementById('matrix-consistency-feedback');
        const calc = AHPCalculator.calculateSingleMatrix(matrix);

        if (!calc.isValid) {
            feedbackDiv.className = 'matrix-feedback matrix-feedback-warning';
            feedbackDiv.innerHTML = `<i data-lucide="alert-triangle"></i><span>Erro: ${calc.error}</span>`;
        } else {
            const cr = calc.cr;
            const isConsistent = cr < 0.10;
            
            if (isConsistent) {
                feedbackDiv.className = 'matrix-feedback matrix-feedback-success';
                feedbackDiv.innerHTML = `<i data-lucide="check-circle"></i><span>Matriz consistente (CR: ${cr.toFixed(4)})</span>`;
            } else {
                feedbackDiv.className = 'matrix-feedback matrix-feedback-warning';
                feedbackDiv.innerHTML = `<i data-lucide="alert-triangle"></i><span>Inconsistente (CR: ${cr.toFixed(4)}). Recomendável revisar.</span>`;
            }
        }
        AHPUtils.updateIcons();
    }

    function fillActiveMatrixWithConsistentValues() {
        const info = getActiveMatrixInfo();
        if (!info) return;

        const { matrix, labels } = info;
        const n = labels.length;

        // Preenche com lógica consistente artificial (ex: A>B>C)
        // Atribui prioridades arbitrárias decrescentes
        // e calcula os valores par a par exatos para gerar CR=0
        const fakePriorities = [];
        for (let i = 0; i < n; i++) {
            // Cria um gradiente de prioridades simples
            fakePriorities.push(n - i);
        }

        // Preenche a matriz
        for (let i = 0; i < n; i++) {
            for (let j = 0; j < n; j++) {
                if (i === j) {
                    matrix[i][j] = 1.0;
                } else {
                    const ratio = fakePriorities[i] / fakePriorities[j];
                    
                    // Mapeia para os valores discretos mais próximos da escala de Saaty
                    let saatyVal = 1;
                    if (ratio >= 1) {
                        saatyVal = Math.min(9, Math.round(ratio));
                    } else {
                        saatyVal = 1 / Math.min(9, Math.round(1 / ratio));
                    }
                    
                    matrix[i][j] = saatyVal;
                    matrix[j][i] = 1 / saatyVal;
                }
            }
        }

        saveCalculatorStateToStorage();
        renderActiveJudgmentMatrix();
        AHPUtils.showToast('Matriz preenchida consistentemente!', 'info');
    }

    // --- EXECUÇÃO DO CÁLCULO GERAL DO AHP EM GRUPO ---

    function runFullAHPCalculation() {
        // Exibe loading rápido no botão
        const btnRun = document.getElementById('btn-run-calculation');
        const originalText = btnRun.innerHTML;
        btnRun.disabled = true;
        btnRun.innerHTML = `<i class="spinner"></i> <span>Processando...</span>`;

        // Executar com pequeno delay para feedback visual
        setTimeout(() => {
            const res = AHPCalculator.calculateGroupAHP(calcSetup, calcJudgments);
            
            btnRun.disabled = false;
            btnRun.innerHTML = originalText;
            AHPUtils.updateIcons();

            if (!res.isValid) {
                AHPUtils.showToast(res.error || 'Erro inesperado no cálculo.', 'error');
                return;
            }

            calculationResults = res;
            saveCalculatorStateToStorage();
            
            AHPUtils.showToast('Cálculo do AHP em Grupo concluído com sucesso!', 'success');
            
            // Avançar para a aba 3
            switchCalculatorTab('calc-results');
            renderResultsTab();
        }, 500);
    }

    // --- RENDERIZADORES DE RESULTADOS (ABA 3) ---

    function renderResultsTab() {
        if (!calculationResults) {
            document.getElementById('no-results-state').classList.remove('hidden');
            document.getElementById('results-layout').classList.add('hidden');
            return;
        }

        document.getElementById('no-results-state').classList.add('hidden');
        document.getElementById('results-layout').classList.remove('hidden');

        // 1. Renderizar lista do Ranking
        renderRankingList();

        // 2. Renderizar Gráficos no Chart.js
        renderCharts();

        // 3. Renderizar Tabela Global de Prioridades
        renderGlobalPrioritiesTable();

        // 4. Renderizar Consistência
        renderConsistencyReport();

        // 5. Renderizar Diagrama da Hierarquia
        renderHierarchyTree();
    }

    function renderRankingList() {
        const container = document.getElementById('ranking-list-container');
        container.innerHTML = '';

        calculationResults.ranking.forEach((item, idx) => {
            const div = document.createElement('div');
            div.className = 'ranking-item';
            div.innerHTML = `
                <div class="ranking-position">${idx + 1}</div>
                <div class="ranking-name">${item.name}</div>
                <div class="ranking-value">${(item.priority * 100).toFixed(2)}%</div>
            `;
            container.appendChild(div);
        });
    }

    function renderCharts() {
        // Destruir gráficos anteriores se existirem
        if (prioritiesChartInstance) prioritiesChartInstance.destroy();
        if (criteriaChartInstance) criteriaChartInstance.destroy();

        // Estilos e cores para as barras
        const ctxPriorities = document.getElementById('priorities-chart').getContext('2d');
        const ctxCriteria = document.getElementById('criteria-chart').getContext('2d');

        // Dados Gráfico 1: Prioridades Globais das Alternativas
        const altLabels = calculationResults.ranking.map(item => item.name);
        const altData = calculationResults.ranking.map(item => item.priority * 100);

        prioritiesChartInstance = new Chart(ctxPriorities, {
            type: 'bar',
            data: {
                labels: altLabels,
                datasets: [{
                    label: 'Prioridade Global (%)',
                    data: altData,
                    backgroundColor: 'rgba(139, 92, 246, 0.4)',
                    borderColor: '#8b5cf6',
                    borderWidth: 2,
                    borderRadius: 6,
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false }
                },
                scales: {
                    y: {
                        beginAtZero: true,
                        ticks: { color: '#9ca3af' },
                        grid: { color: 'rgba(255,255,255,0.05)' }
                    },
                    x: {
                        ticks: { color: '#9ca3af' },
                        grid: { display: false }
                    }
                }
            }
        });

        // Dados Gráfico 2: Pesos dos Critérios
        const critLabels = calculationResults.criteria;
        const critData = calculationResults.criteriaPriorities.map(w => w * 100);

        criteriaChartInstance = new Chart(ctxCriteria, {
            type: 'doughnut',
            data: {
                labels: critLabels,
                datasets: [{
                    data: critData,
                    backgroundColor: [
                        'rgba(139, 92, 246, 0.5)', // Roxo
                        'rgba(59, 130, 246, 0.5)',  // Azul
                        'rgba(16, 185, 129, 0.5)',  // Verde
                        'rgba(249, 115, 22, 0.5)',  // Laranja
                        'rgba(239, 68, 68, 0.5)'    // Vermelho
                    ],
                    borderColor: [
                        '#8b5cf6', '#3b82f6', '#10b981', '#f97316', '#ef4444'
                    ],
                    borderWidth: 1
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'bottom',
                        labels: { color: '#9ca3af', font: { family: 'Outfit' } }
                    }
                }
            }
        });
    }

    function renderGlobalPrioritiesTable() {
        const table = document.getElementById('global-priorities-table');
        table.innerHTML = '';

        // Cabeçalhos: Alternativa | Critério 1 | Critério 2 | ... | Prioridade Global
        const thead = document.createElement('thead');
        const trHead = document.createElement('tr');
        
        const thAlt = document.createElement('th');
        thAlt.textContent = 'Alternativa';
        trHead.appendChild(thAlt);

        calculationResults.criteria.forEach(crit => {
            const th = document.createElement('th');
            th.textContent = crit;
            trHead.appendChild(th);
        });

        const thGlob = document.createElement('th');
        thGlob.textContent = 'Global';
        trHead.appendChild(thGlob);
        thead.appendChild(trHead);
        table.appendChild(thead);

        // Corpo
        const tbody = document.createElement('tbody');
        calculationResults.alternatives.forEach((alt, aIdx) => {
            const tr = document.createElement('tr');
            
            const tdName = document.createElement('td');
            tdName.innerHTML = `<strong>${alt}</strong>`;
            tr.appendChild(tdName);

            calculationResults.criteria.forEach(crit => {
                const td = document.createElement('td');
                td.textContent = calculationResults.alternativesPriorities[crit][aIdx].toFixed(4);
                tr.appendChild(td);
            });

            const tdGlobal = document.createElement('td');
            tdGlobal.innerHTML = `<strong>${calculationResults.globalPriorities[aIdx].toFixed(4)}</strong>`;
            tr.appendChild(tdGlobal);
            
            tbody.appendChild(tr);
        });
        table.appendChild(tbody);
    }

    function renderConsistencyReport() {
        const statusBox = document.getElementById('results-consistency-box');
        const detailsDiv = document.getElementById('results-consistency-details');
        
        const mainCR = calculationResults.consistencyReport.criteriaCR;
        const isMainCrConsistent = mainCR < 0.10;

        if (isMainCrConsistent) {
            statusBox.className = 'consistency-status-box consistent';
            statusBox.innerHTML = `<strong>Consistência de Grupo Adequada!</strong><br>A Razão de Consistência global dos critérios é **${mainCR.toFixed(4)}**, abaixo do limite de 10% estabelecido por Saaty.`;
        } else {
            statusBox.className = 'consistency-status-box inconsistent';
            statusBox.innerHTML = `<strong>Alta Inconsistência de Grupo!</strong><br>O CR dos critérios é **${mainCR.toFixed(4)}** (superior a 10%). Recomenda-se debater e revisar as avaliações no painel de Julgamentos.`;
        }

        detailsDiv.innerHTML = '';
        calculationResults.consistencyReport.details.forEach(detail => {
            const row = document.createElement('div');
            row.className = 'consistency-detail-row';
            
            const icon = detail.cr < 0.10 ? '✅' : '⚠️';
            row.innerHTML = `
                <span>${icon} ${detail.participant} - ${detail.context}</span>
                <span>CR: ${detail.cr.toFixed(4)}</span>
            `;
            detailsDiv.appendChild(row);
        });
    }

    function renderHierarchyTree() {
        const container = document.getElementById('hierarchy-tree-container');
        container.innerHTML = '';

        // Nó do Objetivo (Goal Node)
        const goalNode = document.createElement('div');
        goalNode.className = 'tree-node goal-node';
        goalNode.textContent = 'Objetivo Geral';
        container.appendChild(goalNode);

        // Nível de Critérios
        const criteriaContainer = document.createElement('div');
        criteriaContainer.className = 'tree-children';

        calculationResults.criteria.forEach((crit, idx) => {
            const weight = calculationResults.criteriaPriorities[idx];
            const node = document.createElement('div');
            node.className = 'tree-node';
            node.innerHTML = `<strong>${crit}</strong><br>(${(weight*100).toFixed(1)}%)`;
            criteriaContainer.appendChild(node);
        });
        container.appendChild(criteriaContainer);

        // Nível de Alternativas (Resumo compacto do Ranking)
        const altContainer = document.createElement('div');
        altContainer.className = 'tree-children';
        
        calculationResults.ranking.slice(0, 3).forEach(rank => {
            const node = document.createElement('div');
            node.className = 'tree-node';
            node.style.background = 'rgba(16, 185, 129, 0.1)';
            node.style.borderColor = 'rgba(16, 185, 129, 0.3)';
            node.innerHTML = `<strong>${rank.name}</strong><br>Rank #${calculationResults.ranking.indexOf(rank)+1}`;
            altContainer.appendChild(node);
        });
        
        if (calculationResults.ranking.length > 3) {
            const moreNode = document.createElement('div');
            moreNode.className = 'tree-node';
            moreNode.textContent = `+ ${calculationResults.ranking.length - 3} alternativas`;
            moreNode.style.background = 'transparent';
            altContainer.appendChild(moreNode);
        }

        container.appendChild(altContainer);
    }

    // --- CARREGADOR DE EXEMPLOS E IMPORT/EXPORT ---

    function loadCaseIntoCalculator(setup) {
        calcSetup = {
            criteria: [...setup.criteria],
            alternatives: [...setup.alternatives],
            participants: JSON.parse(JSON.stringify(setup.participants)),
            aggregationMethod: setup.aggregationMethod || 'AIJ'
        };

        // Resetar julgamentos
        calcJudgments = {};
        calculationResults = null;

        // Limpar aba de resultados na UI
        document.getElementById('no-results-state').classList.remove('hidden');
        document.getElementById('results-layout').classList.add('hidden');

        // Atualizar aba 1
        renderCriteriaTags();
        renderAlternativesTags();
        renderParticipantsList();
        
        const radio = document.querySelector(`input[name="aggregation-method"][value="${calcSetup.aggregationMethod}"]`);
        if (radio) radio.checked = true;

        saveCalculatorStateToStorage();
    }

    function sendResultsToChat() {
        if (!calculationResults) return;

        const report = AHPCalculator.generateMarkdownReport(calculationResults);
        
        appendMessage('user', 'Calculei os dados na calculadora AHP. Pode gerar a explicação deste relatório?');
        
        showTypingIndicator();
        setTimeout(async () => {
            try {
                let explanation = '';
                const prompt = `
Aqui está o relatório do cálculo AHP em Grupo:
${report}

Por favor, explique estes resultados de forma didática e acadêmica para o usuário, destacando:
1. a alternativa vencedora,
2. o critério mais relevante do grupo,
3. o status de consistência matemática (CR),
4. o que significa o resultado na prática para a decisão,
5. e, quando houver, mencione referências acadêmicas relevantes ao tema.
`;
                const isToggleActive = document.getElementById('gemini-toggle').checked;

                if (isToggleActive) {
                    const response = await fetch('/api/chat', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ message: 'Explique este resultado de forma clara e didática.', history: AHPChat.state.history, calculatorReport: prompt, mode: 'chat' })
                    });
                    const data = await response.json();
                    if (!response.ok || !data.success) {
                        throw new Error(data.error || 'Falha ao gerar a explicação via backend.');
                    }
                    explanation = data.response;
                } else {
                    const winner = calculationResults.ranking[0];
                    const mostImpCritIdx = calculationResults.criteriaPriorities.indexOf(Math.max(...calculationResults.criteriaPriorities));
                    const mostImpCrit = calculationResults.criteria[mostImpCritIdx];
                    const isConsistent = calculationResults.consistencyReport.criteriaCR < 0.10;
                    const citations = (window.AHPReferences?.getRelevantCitations)
                        ? window.AHPReferences.getRelevantCitations(prompt)
                        : [];

                    explanation = `### 📊 Análise do Relatório AHP em Grupo\n\n`;
                    explanation += `A alternativa **${winner.name}** obteve o primeiro lugar com uma prioridade de **${(winner.priority * 100).toFixed(2)}%**.\n\n`;
                    explanation += `O critério mais importante definido pelo grupo foi **${mostImpCrit}** (${(calculationResults.criteriaPriorities[mostImpCritIdx] * 100).toFixed(2)}% de peso).\n\n`;
                    
                    if (isConsistent) {
                        explanation += `✅ A Razão de Consistência (CR) agregada foi de **${calculationResults.consistencyReport.criteriaCR.toFixed(4)}**, atestando que os julgamentos do grupo possuem lógica interna sólida e consistente (CR < 0.10).\n\n`;
                    } else {
                        explanation += `⚠️ A Razão de Consistência (CR) agregada foi de **${calculationResults.consistencyReport.criteriaCR.toFixed(4)}**. Como esse valor excede o limite tolerado de 10% (0.10), as comparações aos pares do grupo são consideradas **inconsistentes**. Recomenda-se debater os julgamentos e repeti-los na calculadora para garantir conclusões confiáveis.\n\n`;
                    }
                    
                    explanation += `O método de agregação utilizado foi o **${calculationResults.aggregationMethod}**. Para mais análises de sensibilidade, modifique levemente os pesos dos participantes ou critérios e observe a estabilidade do ranking.`;
                    if (citations.length) {
                        explanation += `\n\n**Referências sugeridas:**\n- ${citations.join('\n- ')}`;
                    }
                }

                hideTypingIndicator();
                appendMessage('bot', explanation);
            } catch (err) {
                hideTypingIndicator();
                appendMessage('bot', `Houve um erro ao processar o relatório de resultados: ${err.message}. Aqui está o relatório bruto:\n\n${report}`);
            }
        }, 1000);
    }

    function downloadMarkdownReport() {
        if (!calculationResults) return;
        const report = AHPCalculator.generateMarkdownReport(calculationResults);
        AHPUtils.downloadFile(report, 'relatorio_ahp_grupo.md', 'text/markdown');
        AHPUtils.showToast('Relatório Markdown baixado!', 'success');
    }

    function exportProjectJSON() {
        const project = {
            setup: calcSetup,
            judgments: calcJudgments,
            results: calculationResults
        };
        const str = JSON.stringify(project, null, 2);
        AHPUtils.downloadFile(str, 'projeto_ahp_grupo.json', 'application/json');
        AHPUtils.showToast('Projeto JSON exportado com sucesso!', 'success');
    }

    function importProjectJSON(e) {
        const file = e.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = function(evt) {
            try {
                const project = JSON.parse(evt.target.result);
                if (!project.setup || !project.judgments) {
                    throw new Error("Formato inválido: propriedades 'setup' ou 'judgments' ausentes.");
                }

                calcSetup = project.setup;
                calcJudgments = project.judgments;
                calculationResults = project.results || null;

                // Salva no storage
                saveCalculatorStateToStorage();

                // Recarrega na UI
                renderCriteriaTags();
                renderAlternativesTags();
                renderParticipantsList();
                
                // Configura o método de rádio
                const radio = document.querySelector(`input[name="aggregation-method"][value="${calcSetup.aggregationMethod}"]`);
                if (radio) radio.checked = true;

                if (calculationResults) {
                    renderResultsTab();
                    switchCalculatorTab('calc-results');
                } else {
                    switchCalculatorTab('calc-setup');
                }

                AHPUtils.showToast('Projeto importado com sucesso!', 'success');
            } catch (err) {
                AHPUtils.showToast(`Erro ao importar arquivo: ${err.message}`, 'error');
            }
        };
        reader.readAsText(file);
    }

    // --- RENDERIZADORES DE CHAT ---

    function registerChatEventListeners() {
        const form = document.getElementById('chat-form');
        const input = document.getElementById('chat-input');

        form.addEventListener('submit', (e) => {
            e.preventDefault();
            const text = input.value.trim();
            if (!text) return;

            appendMessage('user', text);
            input.value = '';
            
            processBotResponse(text);
        });

        // Evento de submissão do formulário ao apertar Enter sem Shift
        input.addEventListener('keydown', (e) => {
            if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault();
                form.dispatchEvent(new Event('submit'));
            }
        });
    }

    function appendMessage(sender, text, isSystem = false) {
        const container = document.getElementById('chat-messages-container');
        const row = document.createElement('div');
        row.className = `message-row ${sender === 'user' ? 'user-message' : 'bot-message'}`;

        const isUser = sender === 'user';
        const avatarIcon = isUser ? 'user' : 'bot';
        
        // Parser de Markdown
        const htmlContent = AHPMarkdown.parse(text);

        row.innerHTML = `
            <div class="message-avatar">
                <i data-lucide="${isUser ? 'user' : 'bot'}"></i>
            </div>
            <div class="message-content-wrapper">
                <div class="message-bubble">
                    ${htmlContent}
                </div>
                ${!isUser && !isSystem ? `
                    <div class="message-actions">
                        <button type="button" class="message-action-btn copy-btn"><i data-lucide="copy"></i> Copiar</button>
                        <button type="button" class="message-action-btn regen-btn"><i data-lucide="refresh-cw"></i> Regenerar</button>
                    </div>
                ` : ''}
            </div>
        `;

        // Evento de copiar texto da bolha
        if (!isUser && !isSystem) {
            row.querySelector('.copy-btn').addEventListener('click', () => {
                AHPUtils.copyToClipboard(text, 'Resposta copiada!');
            });
            row.querySelector('.regen-btn').addEventListener('click', () => {
                // Recupera a última mensagem do usuário do histórico
                const history = AHPChat.state.history;
                let lastUserMsg = '';
                for (let i = history.length - 1; i >= 0; i--) {
                    if (history[i].sender === 'user') {
                        lastUserMsg = history[i].text;
                        break;
                    }
                }
                if (lastUserMsg) {
                    appendMessage('user', lastUserMsg);
                    processBotResponse(lastUserMsg);
                } else {
                    AHPUtils.showToast('Nenhuma pergunta anterior para regenerar.', 'warning');
                }
            });
        }

        container.appendChild(row);
        AHPUtils.updateIcons();
        
        // Scroll suave para o fim do chat
        container.scrollTop = container.scrollHeight;

        // Persistir no histórico se não for uma mensagem interna/configuração
        if (!isSystem) {
            AHPChat.state.history.push({ sender, text, timestamp: Date.now() });
            AHPStorage.saveChatHistory(AHPChat.state.history);
            renderChatHistoryList();
        }
    }

    function renderChatHistory() {
        const container = document.getElementById('chat-messages-container');
        container.innerHTML = '';
        AHPChat.state.history.forEach(msg => {
            appendMessage(msg.sender, msg.text, msg.isSystem);
        });
    }

    function renderChatHistoryList() {
        const container = document.getElementById('chat-history-list');
        container.innerHTML = '';

        // Agrupa o histórico por conversas
        const history = AHPChat.state.history;
        const userMessages = history.filter(m => m.sender === 'user');
        
        if (userMessages.length === 0) {
            container.innerHTML = `<span class="config-hint">Nenhuma conversa recente.</span>`;
            return;
        }

        // Mostra as últimas 5 perguntas
        const recent = userMessages.slice(-5).reverse();
        recent.forEach(msg => {
            const item = document.createElement('div');
            item.className = 'history-item';
            item.innerHTML = `
                <span class="history-text" title="${msg.text}">${msg.text}</span>
                <button type="button" class="delete-hist-btn" title="Excluir"><i data-lucide="trash-2"></i></button>
            `;
            // Clicar para repetir a pergunta
            item.querySelector('.history-text').addEventListener('click', () => {
                if (AHPChat.state.mode !== 'learn') {
                    switchPlatformMode('learn');
                }
                appendMessage('user', msg.text);
                processBotResponse(msg.text);
            });
            // Clicar para deletar do histórico
            item.querySelector('.delete-hist-btn').addEventListener('click', (e) => {
                e.stopPropagation();
                const idx = AHPChat.state.history.findIndex(m => m.timestamp === msg.timestamp);
                if (idx !== -1) {
                    // Remove a pergunta do usuário e a resposta subsequente do bot
                    AHPChat.state.history.splice(idx, 2);
                    AHPStorage.saveChatHistory(AHPChat.state.history);
                    renderChatHistoryList();
                    renderChatHistory();
                    AHPUtils.showToast('Mensagem excluída do histórico.', 'info');
                }
            });
            container.appendChild(item);
        });
        AHPUtils.updateIcons();
    }

    function showTypingIndicator() {
        document.getElementById('typing-indicator').classList.remove('hidden');
        const container = document.getElementById('chat-messages-container');
        container.scrollTop = container.scrollHeight;
    }

    function hideTypingIndicator() {
        document.getElementById('typing-indicator').classList.add('hidden');
    }

    function renderSuggestions(arr) {
        const container = document.getElementById('chat-suggestions-container');
        container.innerHTML = '';
        arr.forEach(s => {
            const btn = document.createElement('button');
            btn.className = 'suggestion-btn';
            btn.textContent = s;
            btn.addEventListener('click', () => {
                appendMessage('user', s);
                processBotResponse(s);
            });
            container.appendChild(btn);
        });
    }

    function renderQuizSuggestions() {
        const container = document.getElementById('chat-suggestions-container');
        container.innerHTML = '';
        const opts = AHPChat.getQuizOptions();
        opts.forEach(opt => {
            const btn = document.createElement('button');
            btn.className = 'suggestion-btn';
            btn.style.fontWeight = 'bold';
            btn.textContent = opt;
            btn.addEventListener('click', () => {
                appendMessage('user', opt);
                processBotResponse(opt);
            });
            container.appendChild(btn);
        });
    }

    // --- GERENCIADOR DE RESPOSTAS DO BOT (ROTEADOR DE MODOS) ---

    function processBotResponse(userText) {
        showTypingIndicator();

        setTimeout(async () => {
            let replyText = '';

            try {
                if (AHPChat.state.mode === 'quiz') {
                    // Processa no modo Quiz
                    replyText = AHPChat.handleQuizAnswer(userText);
                    hideTypingIndicator();
                    appendMessage('bot', replyText);
                    
                    if (AHPChat.state.quiz.active) {
                        renderQuizSuggestions();
                    } else {
                        renderSuggestions(['Começar Novo Quiz', 'Voltar ao Chat', 'Ver Calculadora']);
                    }
                    return;
                }

                if (AHPChat.state.mode === 'presentation') {
                    // Processa no modo Treinar Apresentação
                    const isIA = document.getElementById('gemini-toggle').checked;
                    
                    replyText = await AHPChat.handlePresentationAnswer(userText, isIA);
                    hideTypingIndicator();
                    appendMessage('bot', replyText);
                    
                    if (AHPChat.state.presentation.active) {
                        renderSuggestions(['Não sei responder', 'Pode dar uma dica?', 'Próxima pergunta']);
                    } else {
                        renderSuggestions(['Treinar Novamente', 'Voltar ao Chat', 'Começar Quiz']);
                    }
                    return;
                }

                // --- MODO APRENDER & CHAT ---
                // Caso o usuário clique em botões especiais de controle
                if (userText === 'Começar Novo Quiz' || userText === 'Treinar Novamente' || userText === 'Começar Quiz') {
                    hideTypingIndicator();
                    switchPlatformMode('quiz');
                    return;
                }
                if (userText === 'Voltar ao Chat') {
                    hideTypingIndicator();
                    switchPlatformMode('learn');
                    return;
                }
                if (userText === 'Ver Calculadora') {
                    hideTypingIndicator();
                    document.getElementById('calculator-panel').classList.remove('collapsed');
                    AHPUtils.updateIcons();
                    return;
                }

                // Roteia para backend ou Offline
                const isIA = document.getElementById('gemini-toggle').checked;

                const requestId = AHPChat.state.activeRequestToken + 1;
                AHPChat.state.isGenerating = true;
                if (isIA) {
                    try {
                        const response = await fetch('/api/chat', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({
                                message: userText,
                                history: AHPChat.state.history,
                                calculatorReport: '',
                                mode: 'chat'
                            })
                        });
                        const data = await response.json();
                        if (!response.ok || !data.success) {
                            throw new Error(data.error || 'Falha ao conversar com o backend.');
                        }
                        replyText = data.response;
                    } catch (err) {
                        if (AHPChat.state.activeRequestToken !== requestId) {
                            hideTypingIndicator();
                            return;
                        }
                        replyText = `⚠️ ${err.message}`;
                    }
                } else {
                    replyText = 'A IA está temporariamente indisponível. Ative o modo Gemini quando a conexão estiver disponível.';
                }
                if (AHPChat.state.activeRequestToken !== requestId) {
                    hideTypingIndicator();
                    return;
                }
                AHPChat.state.isGenerating = false;

                hideTypingIndicator();
                appendMessage('bot', replyText);
                
                // Atualiza sugestões rápidas aleatórias do modo livre
                renderSuggestions(getRandomSuggestions());
            } catch (err) {
                hideTypingIndicator();
                // Exibição clara de erro de IA com fallback educado
                appendMessage('bot', `⚠️ **Falha na comunicação com a Inteligência Artificial:**\n\n${err.message}\n\n*Nota: O sistema reverteu automaticamente para o **Modo Offline**. Como posso ajudar você usando a base de conhecimento local?*`);
                
                // Desativa toggle temporariamente em caso de falha de chave incorreta/conexão
                document.getElementById('gemini-toggle').checked = false;
                AHPStorage.saveIAActive(false);
                updateAIServiceStatus();
            }
        }, 800);
    }

    function getRandomSuggestions() {
        const allSuggestions = [
            'O que é AHP?',
            'O que é AIJ?',
            'O que é AIP?',
            'Qual a diferença entre AIJ e AIP?',
            'Como funciona a escala de Saaty?',
            'O que significa CR?',
            'Quais são as limitações do método?',
            'Diferença entre AHP e TOPSIS',
            'O AHP elimina a subjetividade?',
            'Como calcular a consistência?'
        ];
        // Embaralha e pega 3
        return allSuggestions.sort(() => Math.random() - 0.5).slice(0, 3);
    }

    // --- RENDERIZAÇÃO DOS FLASHCARDS DE ESTUDO ---

    let currentFlashcardIdx = 0;
    let cardList = [];

    function renderFlashcardWelcome() {
        currentFlashcardIdx = 0;
        cardList = [...AHPKnowledgeBase.flashcards].sort(() => Math.random() - 0.5);

        const container = document.getElementById('chat-messages-container');
        container.innerHTML = `
            <div class="message-row bot-message">
                <div class="message-avatar"><i data-lucide="bot"></i></div>
                <div class="message-content-wrapper">
                    <div class="message-bubble">
                        <h3>Flashcards de Estudo 🎴</h3>
                        <p>Memorize conceitos-chave do AHP em Grupo. Clique no cartão para virar e ver a resposta.</p>
                        
                        <div class="flashcard-wrapper">
                            <div class="flashcard" id="active-flashcard">
                                <div class="flashcard-inner">
                                    <div class="flashcard-front">
                                        <h4 id="flashcard-front-text">Carregando...</h4>
                                        <span class="card-hint">Frente (Clique para virar)</span>
                                    </div>
                                    <div class="flashcard-back">
                                        <p id="flashcard-back-text">Carregando...</p>
                                        <span class="card-hint">Verso (Clique para virar)</span>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div class="dialog-actions" style="justify-content: center; gap: 16px;">
                            <button class="btn secondary-btn" id="btn-prev-card"><i data-lucide="chevron-left"></i> Anterior</button>
                            <button class="btn secondary-btn" id="btn-shuffle-cards"><i data-lucide="shuffle"></i> Embaralhar</button>
                            <button class="btn primary-btn" id="btn-next-card">Próximo <i data-lucide="chevron-right"></i></button>
                        </div>
                    </div>
                </div>
            </div>
        `;
        AHPUtils.updateIcons();

        // Registrar eventos do flashcard
        const card = document.getElementById('active-flashcard');
        card.addEventListener('click', () => {
            card.classList.toggle('flipped');
        });

        document.getElementById('btn-prev-card').addEventListener('click', () => {
            if (currentFlashcardIdx > 0) {
                currentFlashcardIdx--;
                showFlashcard(currentFlashcardIdx);
            } else {
                AHPUtils.showToast('Este é o primeiro cartão.', 'info');
            }
        });

        document.getElementById('btn-next-card').addEventListener('click', () => {
            if (currentFlashcardIdx < cardList.length - 1) {
                currentFlashcardIdx++;
                showFlashcard(currentFlashcardIdx);
            } else {
                AHPUtils.showToast('Você revisou todos os cartões! Embaralhando novamente.', 'success');
                renderFlashcardWelcome();
            }
        });

        document.getElementById('btn-shuffle-cards').addEventListener('click', () => {
            renderFlashcardWelcome();
            AHPUtils.showToast('Cartões embaralhados!', 'success');
        });

        showFlashcard(0);
    }

    function showFlashcard(idx) {
        const card = document.getElementById('active-flashcard');
        card.classList.remove('flipped'); // Garante que volta para a frente
        
        setTimeout(() => {
            document.getElementById('flashcard-front-text').textContent = cardList[idx].front;
            document.getElementById('flashcard-back-text').textContent = cardList[idx].back;
        }, 150);
    }

})();
