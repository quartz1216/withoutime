let isStrictMode = false;
let currentTyping = '';
let convertedHistory = [];
const MAX_HISTORY = 2; // Keep last 2 converted sentences for context

const displayArea = document.querySelector('.display-area');
const convertedTextEl = document.getElementById('converted-text');
const currentTypingEl = document.getElementById('current-typing');
const modeIndicator = document.getElementById('mode-indicator');
const loadingIndicator = document.getElementById('loading-indicator');
const hiddenInput = document.getElementById('hidden-input');

// Ensure hidden input always has focus so it captures keys nicely on mobile too
document.addEventListener('click', () => {
    hiddenInput.focus();
});
hiddenInput.focus();

// Toggle Strict Mode
function toggleStrictMode() {
    isStrictMode = !isStrictMode;
    if (isStrictMode) {
        modeIndicator.textContent = 'Strict Mode (Raw ASCII)';
        modeIndicator.className = 'mode-strict';
        // In strict mode, we don't necessarily clear typing, but we treat input as raw.
    } else {
        modeIndicator.textContent = 'Normal Mode (Romaji)';
        modeIndicator.className = 'mode-normal';
    }
}

// Convert current typing using Wanakana if not in strict mode
function updateCurrentTypingDisplay() {
    if (isStrictMode) {
        currentTypingEl.textContent = currentTyping;
    } else {
        // Wanakana converts romaji to hiragana automatically
        currentTypingEl.textContent = wanakana.toHiragana(currentTyping);
    }
}

document.addEventListener('keydown', (e) => {
    // Prevent default browser behavior for some keys if needed, but standard input is fine
    // Ignore meta/ctrl combinations
    if (e.ctrlKey || e.metaKey || e.altKey) {
        return;
    }

    if (e.key === '\\') {
        e.preventDefault();
        toggleStrictMode();
        return;
    }

    // Handle backspace
    if (e.key === 'Backspace') {
        e.preventDefault();
        if (currentTyping.length > 0) {
            currentTyping = currentTyping.slice(0, -1);
            updateCurrentTypingDisplay();
        } else if (convertedTextEl.textContent.length > 0) {
            // Optional: allow deleting previously converted text
            convertedTextEl.textContent = convertedTextEl.textContent.slice(0, -1);
        }
        return;
    }

    // Handle Enter (can add a newline to the text)
    if (e.key === 'Enter') {
        e.preventDefault();
        if (currentTyping.length > 0) {
            // If there's typing, we might want to just commit it as is
            commitTypingAsIs();
        } else {
            convertedTextEl.textContent += '\n';
        }
        return;
    }

    // Only allow ASCII characters
    // A simple regex check for ASCII characters (0-127)
    if (/^[\x00-\x7F]$/.test(e.key) && e.key.length === 1) {
        e.preventDefault();

        if (e.key === '.') {
            // Trigger conversion
            if (isStrictMode) {
                // In strict mode, just append the period and commit as is
                currentTyping += '.';
                commitTypingAsIs();
            } else {
                // In normal mode, convert typing to hiragana and call API
                const hiraganaText = wanakana.toHiragana(currentTyping) + '。';
                triggerConversion(hiraganaText);
            }
        } else {
            currentTyping += e.key;
            updateCurrentTypingDisplay();
        }
    }
});

function commitTypingAsIs() {
    let finalString = isStrictMode ? currentTyping : wanakana.toHiragana(currentTyping);
    convertedTextEl.textContent += finalString;
    currentTyping = '';
    updateCurrentTypingDisplay();

    // Add to history
    addHistory(finalString);
}

function addHistory(text) {
    if (text.trim() === '') return;
    convertedHistory.push(text);
    if (convertedHistory.length > MAX_HISTORY) {
        convertedHistory.shift();
    }
}

async function triggerConversion(textToConvert) {
    if (!textToConvert.trim() || textToConvert === '。') {
        currentTyping = '';
        updateCurrentTypingDisplay();
        return;
    }

    loadingIndicator.classList.remove('hidden');
    currentTyping = '';
    updateCurrentTypingDisplay();

    // Optimistic UI update: show what we are sending temporarily (optional)
    // We can just rely on the loading indicator.

    try {
        const response = await fetch('/api/convert', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify({
                text: textToConvert,
                history: convertedHistory
            })
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const data = await response.json();
        const converted = data.convertedText;

        convertedTextEl.textContent += converted;
        addHistory(converted);

    } catch (error) {
        console.error("Conversion failed:", error);
        alert("Conversion failed. Please check the server logs.");
        // Revert current typing back to what it was
        // In a robust implementation, we would keep track of the original text.
        convertedTextEl.textContent += textToConvert;
        addHistory(textToConvert);
    } finally {
        loadingIndicator.classList.add('hidden');
    }
}
