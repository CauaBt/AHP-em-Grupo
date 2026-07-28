/**
 * theme.js
 * Gerencia o tema da aplicação (padrão Dark Mode).
 */
(function() {
    const themeKey = 'ahp_group_theme';

    function initTheme() {
        const savedTheme = localStorage.getItem(themeKey) || 'dark';
        setTheme(savedTheme);
    }

    function setTheme(theme) {
        if (theme === 'light') {
            document.body.classList.remove('dark-theme');
            document.body.classList.add('light-theme');
        } else {
            document.body.classList.remove('light-theme');
            document.body.classList.add('dark-theme');
        }
        localStorage.setItem(themeKey, theme);
    }

    // Inicialização automática
    window.addEventListener('DOMContentLoaded', initTheme);

    // Exportar para uso global
    window.AHPTheme = {
        setTheme: setTheme,
        getTheme: () => document.body.classList.contains('dark-theme') ? 'dark' : 'light'
    };
})();
