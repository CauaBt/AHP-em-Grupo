/**
 * markdown.js
 * Conversor leve de Markdown para HTML seguro, com suporte a tabelas, listas, fórmulas básicas e blocos de código.
 */
(function() {
    
    function parse(markdownText) {
        if (!markdownText) return '';
        
        let html = markdownText;
        
        // 1. Escapar HTML perigoso para evitar XSS
        html = html
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;');

        // 2. Blocos de Código (Fenced Code Blocks)
        // ```lang ... ```
        html = html.replace(/```(\w*)\n([\s\S]*?)```/gm, (match, lang, code) => {
            return `<pre><code class="language-${lang}">${code.trim()}</code></pre>`;
        });

        // 3. Código Inline
        // `code`
        html = html.replace(/`([^`]+)`/g, '<code>$1</code>');

        // 4. Tabelas Markdown
        // Processa linhas que começam e terminam com |
        const lines = html.split('\n');
        let inTable = false;
        let tableRows = [];
        let newLines = [];

        for (let i = 0; i < lines.length; i++) {
            const line = lines[i].trim();
            if (line.startsWith('|') && line.endsWith('|')) {
                inTable = true;
                tableRows.push(line);
            } else {
                if (inTable) {
                    newLines.push(renderTable(tableRows));
                    tableRows = [];
                    inTable = false;
                }
                newLines.push(lines[i]);
            }
        }
        if (inTable) {
            newLines.push(renderTable(tableRows));
        }
        html = newLines.join('\n');

        // 5. Cabeçalhos (Headings)
        html = html.replace(/^### (.*$)/gim, '<h3>$1</h3>');
        html = html.replace(/^## (.*$)/gim, '<h2>$1</h2>');
        html = html.replace(/^# (.*$)/gim, '<h1>$1</h1>');

        // 6. Negrito (Bold)
        html = html.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');

        // 7. Listas Não Ordenadas
        // * item ou - item
        html = html.replace(/^\s*[\*\-]\s+(.*$)/gim, '<li>$1</li>');
        // Agrupa li consecutivos em <ul>
        html = html.replace(/(<li>.*<\/li>)/gim, '<ul>$1<\/ul>');
        // Corrige <ul> duplicados consecutivos
        html = html.replace(/<\/ul>\s*<ul>/g, '');

        // 8. Listas Ordenadas
        // 1. item
        html = html.replace(/^\s*\d+\.\s+(.*$)/gim, '<ol-li>$1</ol-li>');
        html = html.replace(/(<ol-li>.*<\/ol-li>)/gim, '<ol>$1<\/ol>');
        html = html.replace(/<\/ol-li>/g, '</li>');
        html = html.replace(/<ol-li>/g, '<li>');
        html = html.replace(/<\/ol>\s*<ol>/g, '');

        // 9. Linhas Horizontais
        html = html.replace(/^---$/gim, '<hr>');

        // 10. Fórmulas Simples (LaTeX Inline Mock)
        // $E = mc^2$ -> <code>E = mc^2</code>
        html = html.replace(/\$([^$]+)\$/g, '<code class="formula">$1</code>');

        // 11. Parágrafos e Quebras de Linha
        // Evita quebras de linha dentro de elementos bloco
        const blockTags = ['h1', 'h2', 'h3', 'pre', 'code', 'ul', 'ol', 'li', 'table', 'tr', 'td', 'th', 'hr'];
        html = html.split('\n').map(line => {
            const trimmed = line.trim();
            if (!trimmed) return '';
            
            // Verifica se a linha começa com alguma tag bloco
            const isBlock = blockTags.some(tag => trimmed.startsWith(`<${tag}`) || trimmed.startsWith(`</${tag}`));
            if (isBlock) return line;
            
            return `<p>${line}</p>`;
        }).join('\n');

        // Limpa parágrafos vazios causados por quebras múltiplas
        html = html.replace(/<p><\/p>/g, '');

        return html;
    }

    // Auxiliar para compilar linhas de tabelas markdown em HTML
    function renderTable(rows) {
        if (rows.length < 1) return '';
        
        let html = '<table>';
        
        // Remove delimitadores extremos de cada linha
        const parsedRows = rows.map(r => {
            return r.split('|')
                .map(cell => cell.trim())
                .filter((_, idx, arr) => idx > 0 && idx < arr.length - 1);
        });

        // Verifica se há linha divisória de cabeçalho (ex: |---|---|)
        let headerRow = parsedRows[0];
        let startIdx = 1;
        
        if (parsedRows[1] && parsedRows[1].every(cell => cell.startsWith('-') || cell.endsWith('-'))) {
            startIdx = 2;
        }

        // Cabeçalho
        html += '<thead><tr>';
        headerRow.forEach(cell => {
            html += `<th>${cell}</th>`;
        });
        html += '</tr></thead>';

        // Corpo
        html += '<tbody>';
        for (let i = startIdx; i < parsedRows.length; i++) {
            html += '<tr>';
            parsedRows[i].forEach(cell => {
                html += `<td>${cell}</td>`;
            });
            html += '</tr>';
        }
        html += '</tbody></table>';
        
        return html;
    }

    window.AHPMarkdown = {
        parse: parse
    };
})();
