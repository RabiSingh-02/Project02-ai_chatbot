(function () {
    var form = document.getElementById('chatForm');
    var sendBtn = document.getElementById('sendBtn');
    var textbox = document.getElementById('textbox');
    var chatContainer = document.getElementById('chatContainer');

    var REQUEST_TIMEOUT_MS = 45000;
    var busy = false;

    function scrollToBottom() {
        chatContainer.scrollTop = chatContainer.scrollHeight;
    }

    function addMessage(text, type, extraClass) {
        var el = document.createElement('div');
        el.classList.add('message', type);
        if (extraClass) el.classList.add(extraClass);
        el.textContent = text;
        chatContainer.appendChild(el);
        scrollToBottom();
        return el;
    }

    function showThinking() {
        var el = document.createElement('div');
        el.classList.add('message', 'bot-message');
        el.setAttribute('aria-label', 'Chatbot is typing');
        el.innerHTML = '<span class="dot"></span><span class="dot"></span><span class="dot"></span>';
        chatContainer.appendChild(el);
        scrollToBottom();
        return el;
    }

    function setBusy(state) {
        busy = state;
        sendBtn.disabled = state;
        textbox.disabled = state;
        if (!state) textbox.focus();
    }

    async function askBot(message) {
        var controller = new AbortController();
        var timer = setTimeout(function () { controller.abort(); }, REQUEST_TIMEOUT_MS);
        try {
            var response = await fetch('/chat', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ message: message }),
                signal: controller.signal
            });
            var data = await response.json();
            if (!response.ok || !data.reply) {
                throw new Error(data.error || 'No reply received');
            }
            return data.reply;
        } finally {
            clearTimeout(timer);
        }
    }

    form.addEventListener('submit', async function (e) {
        e.preventDefault();
        if (busy) return;

        var message = textbox.value.trim();
        if (message === '') {
            textbox.value = '';
            textbox.focus();
            return;
        }

        textbox.value = '';
        addMessage(message, 'user-message');
        var thinking = showThinking();
        setBusy(true);

        try {
            var reply = await askBot(message);
            thinking.remove();
            addMessage(reply, 'bot-message');
        } catch (error) {
            thinking.remove();
            var text = error.name === 'AbortError'
                ? 'The AI took too long to respond. Please try again.'
                : "The AI couldn't respond right now. Please try again in a moment.";
            addMessage(text, 'bot-message', 'error-message');
        } finally {
            setBusy(false);
        }
    });

    addMessage("Hi, I'm your AI assistant. Ask me anything.", 'bot-message');

})();
