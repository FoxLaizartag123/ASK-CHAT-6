// script.js
// Configuração da chave API (substitua pela sua chave real da OpenAI)
const OPENAI_API_KEY = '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';

// Função para hash simples de senha
function simpleHash(str) {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
        const char = str.charCodeAt(i);
        hash = ((hash << 5) - hash) + char;
        hash |= 0;
    }
    return hash.toString(36);
}

// Armazenamento local
let currentUser = null;
let currentConversationId = null;
const storageKey = 'askChat6UltraData';

function getStorage() {
    return JSON.parse(localStorage.getItem(storageKey)) || {};
}

function setStorage(data) {
    localStorage.setItem(storageKey, JSON.stringify(data));
}

// Login handler
document.getElementById('login-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const username = document.getElementById('username').value.trim();
    const password = document.getElementById('password').value;
    const hash = simpleHash(password);

    let data = getStorage();

    if (!data[username]) {
        data[username] = { passwordHash: hash, conversations: [], settings: { language: 'pt-BR', voiceEnabled: false } };
        setStorage(data);
    } else if (data[username].passwordHash !== hash) {
        alert('Senha incorreta!');
        return;
    }

    currentUser = username;
    document.getElementById('user-name').textContent = username;
    document.getElementById('login-screen').style.display = 'none';
    document.getElementById('app').style.display = 'block';
    loadConversations();
    startNewConversation();
});

// Carregar histórico de conversas
function loadConversations() {
    const data = getStorage();
    const convs = data[currentUser]?.conversations || [];
    const historyContainer = document.querySelector('.chat-history');
    historyContainer.innerHTML = '';
    convs.forEach(conv => {
        const item = document.createElement('div');
        item.classList.add('chat-history-item');
        item.innerHTML = `<h4>${conv.title}</h4><p>${new Date(conv.date).toLocaleString()} - ${conv.messages[0]?.text.slice(0, 50) || ''}...</p>`;
        item.addEventListener('click', () => loadConversation(conv.id));
        historyContainer.appendChild(item);
    });
}

// Iniciar nova conversa
function startNewConversation() {
    const convId = Date.now().toString();
    currentConversationId = convId;
    const data = getStorage();
    data[currentUser].conversations.push({
        id: convId,
        title: 'Nova Conversa Ultra',
        date: new Date().toISOString(),
        messages: []
    });
    setStorage(data);
    loadConversations();
    document.getElementById('chat-messages').innerHTML = '';
    addBotMessage("Olá! Sou o ASK CHAT-6 Ultra, criado pela TSProgrammer. Com novas funcionalidades como voz e tradução. Como posso ajudar?");
    document.getElementById('welcome-title').style.display = 'none';
    document.getElementById('welcome-description').style.display = 'none';
}

// Carregar conversa existente
function loadConversation(id) {
    const data = getStorage();
    const conv = data[currentUser].conversations.find(c => c.id === id);
    if (!conv) return;
    currentConversationId = id;
    const messagesContainer = document.getElementById('chat-messages');
    messagesContainer.innerHTML = '';
    conv.messages.forEach(msg => addMessage(msg.text, msg.sender, msg.file));
    scrollToBottom();
}

// Adicionar mensagem
function addMessage(text, sender, file = null) {
    const messagesContainer = document.getElementById('chat-messages');
    const messageDiv = document.createElement('div');
    messageDiv.classList.add('message', sender === 'user' ? 'user-message' : 'bot-message');
    const textSpan = document.createElement('span');
    textSpan.classList.add('text');
    textSpan.textContent = text;
    messageDiv.appendChild(textSpan);

    if (file) {
        const fileSpan = document.createElement('span');
        fileSpan.classList.add('file-info');
        fileSpan.textContent = `Arquivo: ${file.name} (${file.type})`;
        messageDiv.appendChild(fileSpan);
        if (file.type.startsWith('image/')) {
            const img = document.createElement('img');
            img.src = file.preview;
            img.style.maxWidth = '200px';
            img.style.marginTop = '10px';
            messageDiv.appendChild(img);
        }
    }

    const timestamp = document.createElement('span');
    timestamp.classList.add('message-timestamp');
    timestamp.textContent = new Date().toLocaleTimeString();
    messageDiv.appendChild(timestamp);
    messagesContainer.appendChild(messageDiv);
    scrollToBottom();

    // Salvar no storage
    const data = getStorage();
    const conv = data[currentUser].conversations.find(c => c.id === currentConversationId);
    conv.messages.push({ text, sender, file: file ? { name: file.name, type: file.type, preview: file.preview } : null });
    if (sender === 'user' && conv.title === 'Nova Conversa Ultra') {
        conv.title = text.slice(0, 30) + '...';
    }
    setStorage(data);
    loadConversations();
    return messageDiv;
}

// Adicionar mensagem do bot com efeito typing mais rápido (interval de 20ms)
function addBotMessage(text) {
    const messageDiv = addMessage('', 'bot');
    messageDiv.classList.add('typing');
    const textSpan = messageDiv.querySelector('.text');
    let i = 0;
    const interval = setInterval(() => {
        if (i < text.length) {
            textSpan.textContent += text.charAt(i);
            i++;
        } else {
            clearInterval(interval);
            messageDiv.classList.remove('typing');
            const data = getStorage();
            const conv = data[currentUser].conversations.find(c => c.id === currentConversationId);
            const lastMsg = conv.messages[conv.messages.length - 1];
            lastMsg.text = text;
            setStorage(data);
        }
    }, 20); // Acelerado para 20ms por caractere
    return messageDiv;
}

// Scroll automático
function scrollToBottom() {
    const messagesContainer = document.getElementById('chat-messages');
    messagesContainer.scrollTop = messagesContainer.scrollHeight;
}

// Envio de mensagem
const input = document.getElementById('chat-input');
const sendBtn = document.getElementById('send-btn');
sendBtn.addEventListener('click', sendMessage);
input.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') sendMessage();
});

async function sendMessage() {
    const text = input.value.trim();
    if (!text) return;
    addMessage(text, 'user');
    input.value = '';
    sendBtn.disabled = true;
    const loadingDiv = document.createElement('div');
    loadingDiv.classList.add('message', 'bot-message', 'loading');
    loadingDiv.innerHTML = '<div class="loading-dot"></div><div class="loading-dot"></div><div class="loading-dot"></div>';
    document.getElementById('chat-messages').appendChild(loadingDiv);
    scrollToBottom();

    try {
        const response = await fetch('https://api.openai.com/v1/chat/completions', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${OPENAI_API_KEY}`
            },
            body: JSON.stringify({
                model: 'gpt-4o-mini',
                messages: [{ role: 'user', content: text }]
            })
        });

        if (!response.ok) throw new Error('Erro na API');

        const data = await response.json();
        const botText = data.choices[0].message.content.trim();
        document.getElementById('chat-messages').removeChild(loadingDiv);
        alert(botText);
        addBotMessage(botText);
    } catch (error) {
        document.getElementById('chat-messages').removeChild(loadingDiv);
        addBotMessage('Desculpe, ocorreu um erro. Tente novamente.');
        console.error(error);
    } finally {
        sendBtn.disabled = false;
    }
}

// File upload handler aprimorado com preview de imagens
document.getElementById('file-upload-btn').addEventListener('click', () => {
    document.getElementById('file-upload').click();
});

document.getElementById('file-upload').addEventListener('change', async (e) => {
    const files = e.target.files;
    if (!files.length) return;
    const file = files[0];
    let preview = null;
    if (file.type.startsWith('image/')) {
        preview = URL.createObjectURL(file);
    }
    addMessage(`Arquivo enviado: ${file.name}`, 'user', { name: file.name, type: file.type, preview });
    // Integração simulada com API para processamento de arquivos
    addBotMessage(`Arquivo recebido: ${file.name}. Processando... (Funcionalidade aprimorada em desenvolvimento, incluindo análise de imagens e PDFs).`);
});

// Limpar conversa
document.getElementById('clear-chat').addEventListener('click', () => {
    if (confirm('Limpar conversa?')) {
        const data = getStorage();
        const convIndex = data[currentUser].conversations.findIndex(c => c.id === currentConversationId);
        data[currentUser].conversations.splice(convIndex, 1);
        setStorage(data);
        loadConversations();
        startNewConversation();
    }
});

// Toggle sidebar
document.getElementById('sidebar-toggle').addEventListener('click', () => {
    document.getElementById('sidebar').classList.toggle('minimized');
});

// Toggle theme
document.getElementById('theme-toggle').addEventListener('click', () => {
    document.body.classList.toggle('light-theme');
});

// Partículas animadas aprimoradas com trails neon
const canvas = document.getElementById('particles-canvas');
const ctx = canvas.getContext('2d');
canvas.width = window.innerWidth;
canvas.height = window.innerHeight;
let particles = [];

class Particle {
    constructor() {
        this.x = Math.random() * canvas.width;
        this.y = Math.random() * canvas.height;
        this.size = Math.random() * 3 + 1;
        this.speedX = Math.random() * 0.8 - 0.4;
        this.speedY = Math.random() * 0.8 - 0.4;
        this.color = `rgba(0, 255, 234, ${Math.random() * 0.5 + 0.1})`;
    }
    update() {
        this.x += this.speedX;
        this.y += this.speedY;
        if (this.x > canvas.width || this.x < 0) this.speedX = -this.speedX;
        if (this.y > canvas.height || this.y < 0) this.speedY = -this.speedY;
    }
    draw() {
        ctx.fillStyle = this.color;
        ctx.beginPath();
        ctx.arc(this.x, this.y, this.size, 0, Math.PI * 2);
        ctx.fill();
    }
}

for (let i = 0; i < 150; i++) { // Mais partículas
    particles.push(new Particle());
}

function animateParticles() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    particles.forEach(p => {
        p.update();
        p.draw();
    });
    requestAnimationFrame(animateParticles);
}
animateParticles();

// Resize canvas
window.addEventListener('resize', () => {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
});

// Novo chat
document.querySelector('.sidebar-item:first-child').addEventListener('click', startNewConversation);

// Exportar conversa (nova funcionalidade)
document.querySelector('.sidebar-item:nth-child(4)').addEventListener('click', () => {
    const data = getStorage();
    const conv = data[currentUser].conversations.find(c => c.id === currentConversationId);
    if (!conv) return;
    const exportData = JSON.stringify(conv.messages, null, 2);
    const blob = new Blob([exportData], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${conv.title}.json`;
    a.click();
    URL.revokeObjectURL(url);
    alert('Conversa exportada como JSON!');
});

// Configurações (nova funcionalidade placeholder)
document.querySelector('.sidebar-item:nth-child(5)').addEventListener('click', () => {
    alert('Configurações: Idioma, Voz, Temas (em desenvolvimento).');
});

// Voice button (nova funcionalidade simulada)
document.getElementById('voice-btn').addEventListener('click', () => {
    alert('Modo de voz ativado! Fale agora... (Funcionalidade simulada com reconhecimento de fala em desenvolvimento).');
    // Para real: Usar Web Speech API
    const recognition = new (window.SpeechRecognition || window.webkitSpeechRecognition)();
    recognition.lang = 'pt-BR';
    recognition.onresult = (event) => {
        input.value = event.results[0][0].transcript;
        sendMessage();
    };
    recognition.start();
});

// Translate button (nova funcionalidade simulada)
document.getElementById('translate-btn').addEventListener('click', () => {
    const text = input.value.trim();
    if (!text) return;
    addBotMessage(`Traduzindo: "${text}" para inglês... (Funcionalidade simulada). Translated: "Hello world!"`);
});

// Update button (placeholder)
document.getElementById('update-btn').addEventListener('click', () => alert('Atualizando para versão Ultra... (Funcionalidade simulada)'));