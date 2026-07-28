# Plataforma Educacional & Chatbot de AHP em Grupo

Esta aplicação foi reestruturada para produção com uma arquitetura cliente-servidor pronta para publicar no Render. O front-end lida apenas com a interface e o back-end cuida da comunicação oficial com o Google Gemini.

## Arquitetura nova

- Front-end: HTML, CSS e JavaScript estáticos para interface, chat, calculadora e histórico local.
- Back-end: Node.js + Express com endpoint REST para o chatbot.
- Segredo do Gemini: armazenado apenas em variável de ambiente do Render.

## Como executar localmente

1. Instale as dependências:
   ```bash
   npm install
   ```
2. Defina a variável de ambiente:
   ```bash
   set GEMINI_API_KEY=sua_chave_aqui
   ```
3. Inicie o servidor:
   ```bash
   npm start
   ```
4. Acesse http://localhost:3000

## Deploy no Render

1. Crie um novo Web Service no Render.
2. Conecte este repositório.
3. Defina o comando de start como:
   ```bash
   npm start
   ```
4. Configure a variável de ambiente:
   - Nome: GEMINI_API_KEY
   - Valor: sua chave do Google Gemini
5. O endpoint de health check estará disponível em /api/health.

## Prompt de sistema

O prompt de sistema está isolado em [server/prompts/system-prompt.js](server/prompts/system-prompt.js). Para atualizar a personalidade ou regras do assistente, edite esse arquivo.

## Trocar o modelo Gemini

O modelo usado está definido em [server/server.js](server/server.js) via a variável GEMINI_MODEL. Altere o valor padrão ou defina outra opção em Render.

---

## 🚀 Funcionalidades Principais

1. **Chatbot Educacional Inteligente**:
   - **Modo Offline**: Mecanismo de busca baseado em relevância semântica integrada, gerando explicações personalizadas.
   - **Modo Gemini AI**: Integração nativa com a API oficial do Gemini via backend seguro, sem expor a chave no navegador.
2. **Estudo Interativo**:
   - **Modo Quiz**: 10 perguntas aleatórias com respostas imediatas, feedbacks e explicações detalhadas das respostas.
   - **Modo Flashcards**: Cartões virtuais interativos de memorização rápida (com efeito de virada 3D).
   - **Treinar Apresentação (Banca)**: Simulação de uma banca avaliadora acadêmica rigorosa fazendo perguntas conceituais complexas sobre AHP em Grupo.
3. **Calculadora Real de AHP em Grupo**:
   - Permite modelar critérios, alternativas e múltiplos participantes com pesos diferentes.
   - Valida reciprocidade e consistência (Índices **CI** e **CR**) em tempo real durante o preenchimento de matrizes de decisão.
   - Suporta consolidação via **AIJ (Aggregation of Individual Judgments)** e **AIP (Aggregation of Individual Priorities)**.
   - Renders visuais completos: ranking final, gráficos estatísticos dinâmicos (via Chart.js), tabelas detalhadas de prioridades locais/globais e diagrama de hierarquia do problema.
4. **Portabilidade e Relatórios**:
   - Exportação e importação completa de projetos em formato **JSON**.
   - Geração e download de relatórios em **Markdown** (`.md`).
   - Botão **"Enviar Relatório ao Chat"**: Exporta o relatório matemático diretamente para a conversa para que a IA faça diagnósticos automáticos e explique os resultados.
5. **Persistência de Dados**:
   - Integração com o `LocalStorage` do navegador para salvar conversas, histórico de cálculos, configurações e chaves de API.

---

## 📂 Arquitetura do Projeto e Estrutura de Arquivos

A modularização e responsabilidades dos arquivos estão descritas a seguir:

* **[index.html](file:///c:/Users/cauab/Downloads/AHP%20em%20Grupo/index.html)**: Define a estrutura semântica das três colunas (Sidebar de controle, Chat central e Painel da calculadora colapsável à direita). Importa os CDNs da biblioteca *Chart.js* e dos ícones *Lucide*.
* **[style.css](file:///c:/Users/cauab/Downloads/AHP%20em%20Grupo/style.css)**: Centraliza a estilização geral. Aplica variáveis CSS globais, design responsivo para desktops, tablets e celulares, efeitos de *glassmorphism* translúcidos e animações 3D (para os flashcards e transições de mensagens).
* **[theme.js](file:///c:/Users/cauab/Downloads/AHP%20em%20Grupo/theme.js)**: Controla a ativação e persistência do tema (Dark Mode como tema padrão de alto apelo estético).
* **[storage.js](file:///c:/Users/cauab/Downloads/AHP%20em%20Grupo/storage.js)**: Fachada para salvar e carregar dados no `LocalStorage` (histórico de chat, chaves, estados da calculadora e listas de projetos).
* **[utils.js](file:///c:/Users/cauab/Downloads/AHP%20em%20Grupo/utils.js)**: Reúne funções utilitárias como alertas Toast, caixa de confirmação personalizada, manipuladores de cópia e downloads de arquivos.
* **[markdown.js](file:///c:/Users/cauab/Downloads/AHP%20em%20Grupo/markdown.js)**: Um compilador leve e seguro de Markdown em HTML. Trata negritos, cabeçalhos, listas não ordenadas e tabelas de decisão.
* **[knowledge-base.js](file:///c:/Users/cauab/Downloads/AHP%20em%20Grupo/knowledge-base.js)**: Base de conhecimento estruturada em JavaScript contendo todos os dados sobre os tópicos conceituais, banco de questões do quiz, flashcards, perguntas de banca e templates de casos simulados.
* **[ahp-calculator.js](file:///c:/Users/cauab/Downloads/AHP%20em%20Grupo/ahp-calculator.js)**: O motor matemático. Executa cálculo da média geométrica das matrizes par a par, normalização para obter prioridades locais, autovetores aproximados, $\lambda_{max}$, índices CI e CR, e agregações grupais (AIJ e AIP). Não possui acoplamento com a interface do usuário.
* **[chat.js](file:///c:/Users/cauab/Downloads/AHP%20em%20Grupo/chat.js)**: Gerencia o fluxo conversacional de aprendizado (busca offline por relevância de tópicos, interconexão com o Gemini via `fetch`, quiz, apresentações e casos).
* **[app.js](file:///c:/Users/cauab/Downloads/AHP%20em%20Grupo/app.js)**: O script orquestrador. Captura os eventos de click/digitação, monta as tabelas dinâmicas das matrizes, renderiza os gráficos Chart.js e atualiza as abas e painéis.

---

## 🛠️ Como estender o projeto

### 1. Adicionando novos assuntos na Base de Conhecimento
Abra o arquivo `knowledge-base.js` e localize a constante `topics`. Você pode adicionar um novo objeto com a seguinte estrutura:

```javascript
{
    id: 'novo_topico_id',
    title: 'Título do Assunto',
    shortDesc: 'Resumo de uma linha.',
    keywords: ['palavra1', 'palavra2', 'pesquisa'],
    content: `### Definição
Sua definição simples aqui.

### Explicação Detalhada
Explicação mais longa.

### Exemplo
Exemplo prático de aplicação.

### Relação com o AHP em Grupo
Como isso se aplica em decisões coletivas.`,
    relatedQuestions: [
        'Pergunta frequente 1?',
        'Pergunta frequente 2?'
    ]
}
```
A plataforma irá processar e integrar o novo tópico automaticamente na busca semântica offline e criará um botão de atalho correspondente na barra lateral esquerda.

### 2. Integrando outra Inteligência Artificial (ex: OpenAI GPT ou Claude)
A chamada de inteligência artificial ocorre de forma assíncrona dentro da função `callGeminiAPI` no arquivo `chat.js`. Para integrar a API da OpenAI (GPT-4), por exemplo, você pode reescrever ou duplicar essa chamada seguindo o formato:

```javascript
async function callOpenAI(userMessage, apiKey) {
    const url = 'https://api.openai.com/v1/chat/completions';
    const requestBody = {
        model: 'gpt-4o-mini',
        messages: [
            { role: 'system', content: SYSTEM_PROMPT },
            { role: 'user', content: userMessage }
        ]
    };
    
    const response = await fetch(url, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${apiKey}`
        },
        body: JSON.stringify(requestBody)
    });
    
    const data = await response.json();
    return data.choices[0].message.content;
}
```

---

## ⚖️ Licença
Este projeto foi desenvolvido para fins estritamente educacionais e acadêmicos, visando facilitar o ensino do método Analytic Hierarchy Process em contextos corporativos, universitários e de engenharia.
