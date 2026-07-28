/**
 * storage.js
 * Encapsula o acesso ao LocalStorage para persistência de dados de forma segura.
 */
(function() {
    const KEYS = {
        CHAT_HISTORY: 'ahp_chat_history',
        CALCULATOR_STATE: 'ahp_calculator_state',
        GEMINI_ACTIVE: 'ahp_gemini_active',
        PROJECTS: 'ahp_projects_list',
        ACTIVE_PROJECT_ID: 'ahp_active_project_id'
    };

    // Helper genérico para salvar
    function save(key, data) {
        try {
            localStorage.setItem(key, JSON.stringify(data));
        } catch (e) {
            console.error(`Erro ao salvar dados no LocalStorage para chave ${key}:`, e);
        }
    }

    // Helper genérico para recuperar
    function get(key, defaultValue = null) {
        try {
            const val = localStorage.getItem(key);
            return val ? JSON.parse(val) : defaultValue;
        } catch (e) {
            console.error(`Erro ao ler dados do LocalStorage para chave ${key}:`, e);
            return defaultValue;
        }
    }

    window.AHPStorage = {
        // Histórico de Conversas
        saveChatHistory: (history) => save(KEYS.CHAT_HISTORY, history),
        getChatHistory: () => get(KEYS.CHAT_HISTORY, []),

        // Estado da Calculadora
        saveCalculatorState: (state) => save(KEYS.CALCULATOR_STATE, state),
        getCalculatorState: () => get(KEYS.CALCULATOR_STATE, null),

        // Configurações do Gemini
        saveIAActive: (isActive) => save(KEYS.GEMINI_ACTIVE, isActive),
        getIAActive: () => get(KEYS.GEMINI_ACTIVE, false),

        // Projetos / Cálculos Salvos
        saveProjects: (projects) => save(KEYS.PROJECTS, projects),
        getProjects: () => get(KEYS.PROJECTS, []),
        
        saveActiveProjectId: (id) => save(KEYS.ACTIVE_PROJECT_ID, id),
        getActiveProjectId: () => get(KEYS.ACTIVE_PROJECT_ID, null),

        // Limpar tudo
        clearAll: () => {
            Object.values(KEYS).forEach(k => localStorage.removeItem(k));
        }
    };
})();
