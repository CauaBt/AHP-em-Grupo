/**
 * utils.js
 * Funções utilitárias reutilizáveis em toda a aplicação (Notificações Toast, Diálogos, Cópia de texto, etc.)
 */
(function() {
    
    // Sistema de Notificações Toast
    function showToast(message, type = 'info', duration = 3500) {
        const container = document.getElementById('toast-container');
        if (!container) return;

        const toast = document.createElement('div');
        toast.className = `toast toast-${type}`;
        
        let iconName = 'info';
        if (type === 'success') iconName = 'check-circle';
        if (type === 'warning') iconName = 'alert-triangle';
        if (type === 'error') iconName = 'alert-octagon';

        toast.innerHTML = `
            <i data-lucide="${iconName}"></i>
            <span>${message}</span>
        `;
        
        container.appendChild(toast);
        
        // Re-executa Lucide para renderizar o ícone do toast
        if (window.lucide) {
            window.lucide.createIcons({
                attrs: { class: 'toast-icon' },
                nameAttr: 'data-lucide'
            });
        }

        // Animação de saída
        setTimeout(() => {
            toast.style.opacity = '0';
            toast.style.transform = 'translateY(20px) scale(0.9)';
            toast.style.transition = 'all 0.3s ease';
            setTimeout(() => toast.remove(), 300);
        }, duration);
    }

    // Modal de Confirmação customizado (UX limpa)
    function showConfirmDialog(title, message, onConfirm, onCancel = null) {
        const overlay = document.getElementById('dialog-overlay');
        const titleEl = document.getElementById('dialog-title');
        const msgEl = document.getElementById('dialog-message');
        const confirmBtn = document.getElementById('btn-dialog-confirm');
        const cancelBtn = document.getElementById('btn-dialog-cancel');

        if (!overlay || !confirmBtn || !cancelBtn) return;

        titleEl.textContent = title;
        msgEl.textContent = message;
        overlay.classList.remove('hidden');

        // Remove listeners antigos criando clones dos botões
        const newConfirm = confirmBtn.cloneNode(true);
        const newCancel = cancelBtn.cloneNode(true);
        confirmBtn.parentNode.replaceChild(newConfirm, confirmBtn);
        cancelBtn.parentNode.replaceChild(newCancel, cancelBtn);

        newConfirm.addEventListener('click', () => {
            overlay.classList.add('hidden');
            if (onConfirm) onConfirm();
        });

        newCancel.addEventListener('click', () => {
            overlay.classList.add('hidden');
            if (onCancel) onCancel();
        });
    }

    // Copiar Texto para área de transferência
    function copyToClipboard(text, successMsg = 'Texto copiado com sucesso!') {
        navigator.clipboard.writeText(text).then(() => {
            showToast(successMsg, 'success');
        }).catch(err => {
            console.error('Falha ao copiar texto: ', err);
            showToast('Erro ao copiar texto.', 'error');
        });
    }

    // Formata números decimais (padrão Saaty)
    function formatNumber(num, decimals = 4) {
        if (num === null || num === undefined || isNaN(num)) return '-';
        return parseFloat(num.toFixed(decimals));
    }

    // Formata frações de Saaty para exibição legível
    function formatFraction(val) {
        if (val === 1) return '1';
        if (val < 1) {
            const denom = Math.round(1 / val);
            return `1/${denom}`;
        }
        return Math.round(val).toString();
    }

    // Gera ID único
    function generateUUID() {
        return 'ahp_' + Math.random().toString(36).substr(2, 9) + '_' + Date.now().toString(36);
    }

    // Atalho para recalcular ícones do Lucide
    function updateIcons() {
        if (window.lucide) {
            window.lucide.createIcons();
        }
    }

    // Interpreta uma resposta JSON, com fallback amigável para HTML ou texto inválido.
    async function parseJSONResponse(response) {
        const contentType = response.headers.get('content-type') || '';
        const text = await response.text();
        if (!contentType.includes('application/json')) {
            const preview = text.trim().slice(0, 200);
            const hint = preview.startsWith('<') ? ' (provavelmente HTML)' : '';
            throw new Error(`Resposta inválida do servidor: esperado JSON, mas recebeu outro conteúdo${hint}. Status ${response.status}. Corpo: ${preview}`);
        }

        try {
            return JSON.parse(text);
        } catch (err) {
            const preview = text.trim().slice(0, 200);
            throw new Error(`Falha ao parsear JSON do servidor. Status ${response.status}. Corpo: ${preview}`);
        }
    }

    // Baixa arquivo no navegador
    function downloadFile(content, filename, contentType) {
        const a = document.createElement("a");
        const file = new Blob([content], {type: contentType});
        a.href = URL.createObjectURL(file);
        a.download = filename;
        a.click();
        URL.revokeObjectURL(a.href);
    }

    window.AHPUtils = {
        showToast,
        showConfirmDialog,
        copyToClipboard,
        formatNumber,
        formatFraction,
        generateUUID,
        updateIcons,
        downloadFile
    };
})();
