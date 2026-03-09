// ===== ENHANCED DICTIONARY APP - JAVASCRIPT =====

// ===== GLOBAL STATE =====
const AppState = {
    currentTheme: 'light',
    currentWord: null,
    searchHistory: [],
    savedWords: [],
    totalSearches: 0,
    recentWords: [],
    currentTab: 'meanings'
};

// ===== DOM ELEMENTS =====
const elements = {
    searchInput: document.getElementById('searchInput'),
    searchBtn: document.getElementById('searchBtn'),
    clearBtn: document.getElementById('clearBtn'),
    voiceBtn: document.getElementById('voiceBtn'),
    loading: document.getElementById('loading'),
    error: document.getElementById('error'),
    results: document.getElementById('results'),
    suggestions: document.getElementById('suggestions'),
    recentSearches: document.getElementById('recentSearches'),
    savedWords: document.getElementById('savedWords'),
    quickActions: document.getElementById('quickActions'),
    themeToggle: document.getElementById('themeToggle')
};

// ===== WORD OF THE DAY DATABASE =====
const WORDS_OF_DAY = [
    'serendipity', 'ephemeral', 'luminous', 'resilience', 'eloquent',
    'paradigm', 'ethereal', 'mellifluous', 'nostalgia', 'enigma',
    'euphoria', 'pristine', 'vivacious', 'tranquil', 'zenith'
];

// ===== INITIALIZATION =====
document.addEventListener('DOMContentLoaded', () => {
    loadFromStorage();
    setupEventListeners();
    setupTheme();
    updateStats();
    showQuickActions();
    
    // Auto-focus search input
    elements.searchInput.focus();
});

// ===== THEME MANAGEMENT =====
function setupTheme() {
    const savedTheme = localStorage.getItem('wordwise_theme') || 'light';
    AppState.currentTheme = savedTheme;
    document.documentElement.setAttribute('data-theme', savedTheme);
    updateThemeIcon();
}

function toggleTheme() {
    const newTheme = AppState.currentTheme === 'light' ? 'dark' : 'light';
    AppState.currentTheme = newTheme;
    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('wordwise_theme', newTheme);
    updateThemeIcon();
    showToast('Theme changed to ' + newTheme + ' mode', 'success');
}

function updateThemeIcon() {
    const icon = document.querySelector('.theme-icon');
    icon.textContent = AppState.currentTheme === 'light' ? '🌙' : '☀️';
}

// ===== EVENT LISTENERS =====
function setupEventListeners() {
    // Search
    elements.searchBtn.addEventListener('click', handleSearch);
    elements.searchInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') handleSearch();
    });
    
    // Input changes
    elements.searchInput.addEventListener('input', handleInputChange);
    
    // Clear button
    elements.clearBtn.addEventListener('click', clearSearch);
    
    // Voice search
    elements.voiceBtn.addEventListener('click', startVoiceSearch);
    
    // Theme toggle
    elements.themeToggle.addEventListener('click', toggleTheme);
    
    // Click outside suggestions to close
    document.addEventListener('click', (e) => {
        if (!elements.suggestions.contains(e.target) && e.target !== elements.searchInput) {
            hideSuggestions();
        }
    });
}

// ===== INPUT HANDLING =====
function handleInputChange(e) {
    const value = e.target.value.trim();
    
    // Show/hide clear button
    if (value) {
        elements.clearBtn.classList.remove('hidden');
    } else {
        elements.clearBtn.classList.add('hidden');
        hideSuggestions();
    }
    
    // Show suggestions from history
    if (value.length >= 2) {
        showSuggestions(value);
    } else {
        hideSuggestions();
    }
}

function showSuggestions(query) {
    const matches = AppState.searchHistory
        .filter(word => word.toLowerCase().startsWith(query.toLowerCase()))
        .slice(0, 5);
    
    if (matches.length === 0) {
        hideSuggestions();
        return;
    }
    
    elements.suggestions.innerHTML = matches.map(word => 
        `<div class="suggestion-item" onclick="searchWord('${word}')">${word}</div>`
    ).join('');
    
    elements.suggestions.classList.remove('hidden');
}

function hideSuggestions() {
    elements.suggestions.classList.add('hidden');
}

// ===== SEARCH FUNCTIONALITY =====
async function handleSearch() {
    const query = elements.searchInput.value.trim().toLowerCase();
    
    if (!query) {
        elements.searchInput.focus();
        return;
    }
    
    searchWord(query);
}

async function searchWord(word) {
    // Update input
    elements.searchInput.value = word;
    hideSuggestions();
    
    // Show loading
    showLoading();
    hideError();
    hideResults();
    
    try {
        const response = await fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${word}`);
        
        if (!response.ok) {
            throw new Error('Word not found');
        }
        
        const data = await response.json();
        
        // Save to history
        addToHistory(word);
        AppState.currentWord = data[0];
        
        // Display results
        displayResults(data[0]);
        
        // Update stats
        AppState.totalSearches++;
        updateStats();
        saveToStorage();
        
    } catch (err) {
        showError(word);
    } finally {
        hideLoading();
    }
}

// ===== DISPLAY RESULTS =====
function displayResults(data) {
    // Word and phonetic
    document.getElementById('word').textContent = data.word;
    
    const phoneticText = data.phonetic || 
        (data.phonetics && data.phonetics[0] ? data.phonetics[0].text : '');
    document.getElementById('phonetic').textContent = phoneticText;
    
    // Audio
    const audioBtn = document.getElementById('audioBtn');
    const audioUrl = data.phonetics?.find(p => p.audio)?.audio;
    
    if (audioUrl) {
        audioBtn.classList.remove('hidden');
        audioBtn.onclick = () => playAudio(audioUrl);
    } else {
        audioBtn.classList.add('hidden');
    }
    
    // Word stats
    displayWordStats(data.word);
    
    // Meanings
    displayMeanings(data.meanings);
    
    // Related words
    displayRelatedWords(data.meanings);
    
    // Origin
    displayOrigin(data.origin);
    
    // Source link
    document.getElementById('sourceLink').href = data.sourceUrls ? data.sourceUrls[0] : '#';
    
    // Update save button
    updateSaveButton();
    
    // Show results
    showResults();
}

function displayWordStats(word) {
    document.getElementById('wordLength').textContent = `${word.length} letters`;
    
    // Simple frequency estimation based on word length
    const frequency = word.length < 6 ? 'Very Common' : 
                     word.length < 9 ? 'Common' : 
                     word.length < 12 ? 'Uncommon' : 'Rare';
    document.getElementById('wordFrequency').textContent = frequency;
}

function displayMeanings(meanings) {
    const container = document.getElementById('meanings');
    container.innerHTML = '';
    
    meanings.forEach(meaning => {
        const block = createMeaningBlock(meaning);
        container.appendChild(block);
    });
}

function createMeaningBlock(meaning) {
    const block = document.createElement('div');
    block.className = 'meaning-block';
    
    // Part of speech
    const pos = document.createElement('span');
    pos.className = 'part-of-speech';
    pos.textContent = meaning.partOfSpeech;
    block.appendChild(pos);
    
    // Definitions
    meaning.definitions.slice(0, 5).forEach((def, index) => {
        const defItem = document.createElement('div');
        defItem.className = 'definition-item';
        
        const definition = document.createElement('div');
        definition.className = 'definition';
        definition.textContent = `${index + 1}. ${def.definition}`;
        defItem.appendChild(definition);
        
        // Example
        if (def.example) {
            const example = document.createElement('div');
            example.className = 'example';
            example.textContent = def.example;
            defItem.appendChild(example);
        }
        
        block.appendChild(defItem);
    });
    
    return block;
}

function displayRelatedWords(meanings) {
    let allSynonyms = [];
    let allAntonyms = [];
    
    meanings.forEach(meaning => {
        if (meaning.synonyms) allSynonyms = allSynonyms.concat(meaning.synonyms);
        if (meaning.antonyms) allAntonyms = allAntonyms.concat(meaning.antonyms);
        
        meaning.definitions.forEach(def => {
            if (def.synonyms) allSynonyms = allSynonyms.concat(def.synonyms);
            if (def.antonyms) allAntonyms = allAntonyms.concat(def.antonyms);
        });
    });
    
    // Remove duplicates
    allSynonyms = [...new Set(allSynonyms)].slice(0, 12);
    allAntonyms = [...new Set(allAntonyms)].slice(0, 12);
    
    // Display synonyms
    const synonymsSection = document.getElementById('synonymsSection');
    if (allSynonyms.length > 0) {
        const synonymsList = document.getElementById('synonymsList');
        synonymsList.innerHTML = allSynonyms.map(word => 
            `<button class="word-chip-enhanced" onclick="searchWord('${word}')">${word}</button>`
        ).join('');
        synonymsSection.classList.remove('hidden');
    } else {
        synonymsSection.classList.add('hidden');
    }
    
    // Display antonyms
    const antonymsSection = document.getElementById('antonymsSection');
    if (allAntonyms.length > 0) {
        const antonymsList = document.getElementById('antonymsList');
        antonymsList.innerHTML = allAntonyms.map(word => 
            `<button class="word-chip-enhanced" onclick="searchWord('${word}')">${word}</button>`
        ).join('');
        antonymsSection.classList.remove('hidden');
    } else {
        antonymsSection.classList.add('hidden');
    }
    
    // Show/hide empty state
    const relatedEmpty = document.getElementById('relatedEmpty');
    if (allSynonyms.length === 0 && allAntonyms.length === 0) {
        relatedEmpty.classList.remove('hidden');
    } else {
        relatedEmpty.classList.add('hidden');
    }
}

function displayOrigin(origin) {
    const originText = document.getElementById('originText');
    const originEmpty = document.getElementById('originEmpty');
    
    if (origin) {
        originText.textContent = origin;
        originEmpty.classList.add('hidden');
    } else {
        originEmpty.classList.remove('hidden');
    }
}

// ===== TAB SWITCHING =====
function switchTab(tabName) {
    // Update tab buttons
    document.querySelectorAll('.tab').forEach(tab => {
        tab.classList.remove('active');
    });
    document.querySelector(`[data-tab="${tabName}"]`).classList.add('active');
    
    // Update tab panes
    document.querySelectorAll('.tab-pane').forEach(pane => {
        pane.classList.remove('active');
    });
    document.getElementById(`${tabName}Pane`).classList.add('active');
    
    AppState.currentTab = tabName;
}

// ===== AUDIO PLAYBACK =====
function playAudio(url) {
    const audio = new Audio(url);
    audio.play();
    showToast('Playing pronunciation', 'success');
}

// ===== WORD ACTIONS =====
function saveWord() {
    if (!AppState.currentWord) return;
    
    const word = AppState.currentWord.word;
    
    if (AppState.savedWords.includes(word)) {
        // Unsave
        AppState.savedWords = AppState.savedWords.filter(w => w !== word);
        showToast('Word removed from saved list', 'success');
    } else {
        // Save
        AppState.savedWords.push(word);
        showToast('Word saved successfully!', 'success');
    }
    
    updateSaveButton();
    updateStats();
    saveToStorage();
}

function updateSaveButton() {
    const saveBtn = document.getElementById('saveBtn');
    if (!AppState.currentWord) return;
    
    const word = AppState.currentWord.word;
    const isSaved = AppState.savedWords.includes(word);
    
    saveBtn.querySelector('span').textContent = isSaved ? '❤️' : '🔖';
    saveBtn.title = isSaved ? 'Unsave word' : 'Save word';
}

function shareWord() {
    if (!AppState.currentWord) return;
    
    const word = AppState.currentWord.word;
    const text = `Check out the word "${word}" on WordWise Dictionary!`;
    
    if (navigator.share) {
        navigator.share({
            title: 'WordWise Dictionary',
            text: text,
            url: window.location.href
        }).then(() => {
            showToast('Shared successfully!', 'success');
        }).catch(() => {
            copyToClipboard(text);
        });
    } else {
        copyToClipboard(text);
    }
}

function copyWord() {
    if (!AppState.currentWord) return;
    
    const word = AppState.currentWord.word;
    copyToClipboard(word);
}

function copyToClipboard(text) {
    navigator.clipboard.writeText(text).then(() => {
        showToast('Copied to clipboard!', 'success');
    }).catch(() => {
        showToast('Failed to copy', 'error');
    });
}

// ===== VOICE SEARCH =====
function startVoiceSearch() {
    if (!('webkitSpeechRecognition' in window)) {
        showToast('Voice search not supported in your browser', 'error');
        return;
    }
    
    const recognition = new webkitSpeechRecognition();
    recognition.lang = 'en-US';
    recognition.continuous = false;
    
    elements.voiceBtn.classList.add('listening');
    
    recognition.onresult = (event) => {
        const transcript = event.results[0][0].transcript;
        elements.searchInput.value = transcript;
        searchWord(transcript);
    };
    
    recognition.onerror = () => {
        showToast('Voice search failed', 'error');
        elements.voiceBtn.classList.remove('listening');
    };
    
    recognition.onend = () => {
        elements.voiceBtn.classList.remove('listening');
    };
    
    recognition.start();
    showToast('Listening...', 'success');
}

// ===== HISTORY & SAVED WORDS =====
function addToHistory(word) {
    // Remove if already exists
    AppState.searchHistory = AppState.searchHistory.filter(w => w !== word);
    
    // Add to beginning
    AppState.searchHistory.unshift(word);
    
    // Keep only last 50
    if (AppState.searchHistory.length > 50) {
        AppState.searchHistory = AppState.searchHistory.slice(0, 50);
    }
    
    // Update recent words for display
    AppState.recentWords = AppState.searchHistory.slice(0, 8);
    
    displayRecentSearches();
    saveToStorage();
}

function displayRecentSearches() {
    if (AppState.recentWords.length === 0) {
        elements.recentSearches.classList.add('hidden');
        return;
    }
    
    const list = document.getElementById('recentList');
    list.innerHTML = AppState.recentWords.map(word => 
        `<button class="recent-item" onclick="searchWord('${word}')">${word}</button>`
    ).join('');
    
    elements.recentSearches.classList.remove('hidden');
}

function clearAllHistory() {
    if (!confirm('Clear all search history?')) return;
    
    AppState.searchHistory = [];
    AppState.recentWords = [];
    displayRecentSearches();
    saveToStorage();
    showToast('History cleared', 'success');
}

function showSavedWords() {
    if (AppState.savedWords.length === 0) {
        showToast('No saved words yet', 'error');
        return;
    }
    
    const list = document.getElementById('savedList');
    list.innerHTML = AppState.savedWords.map(word => `
        <div class="saved-word-item">
            <span onclick="searchWord('${word}')" style="cursor: pointer;">${word}</span>
            <button class="action-btn-small" onclick="removeSavedWord('${word}')" title="Remove">
                <span>❌</span>
            </button>
        </div>
    `).join('');
    
    elements.savedWords.classList.remove('hidden');
    hideResults();
}

function closeSavedWords() {
    elements.savedWords.classList.add('hidden');
}

function removeSavedWord(word) {
    AppState.savedWords = AppState.savedWords.filter(w => w !== word);
    showSavedWords();
    updateStats();
    saveToStorage();
    showToast('Word removed', 'success');
}

function showHistory() {
    if (AppState.searchHistory.length === 0) {
        showToast('No search history yet', 'error');
        return;
    }
    
    displayRecentSearches();
    elements.recentSearches.scrollIntoView({ behavior: 'smooth' });
}

// ===== WORD OF THE DAY =====
function showWordOfDay() {
    const today = new Date().getDate();
    const wordIndex = today % WORDS_OF_DAY.length;
    const word = WORDS_OF_DAY[wordIndex];
    
    searchWord(word);
    showToast('Word of the Day!', 'success');
}

// ===== UI HELPERS =====
function showLoading() {
    elements.loading.classList.remove('hidden');
}

function hideLoading() {
    elements.loading.classList.add('hidden');
}

function showError(word) {
    const errorMsg = document.getElementById('errorMessage');
    errorMsg.textContent = `We couldn't find "${word}". Check the spelling or try another word.`;
    
    // Show similar suggestions
    const didYouMean = document.getElementById('didYouMean');
    const suggestions = getSimilarWords(word);
    
    if (suggestions.length > 0) {
        didYouMean.innerHTML = `
            <p style="margin-bottom: 0.5rem;"><strong>Did you mean:</strong></p>
            ${suggestions.map(w => `<button class="word-chip-enhanced" onclick="searchWord('${w}')">${w}</button>`).join('')}
        `;
    } else {
        didYouMean.innerHTML = '';
    }
    
    elements.error.classList.remove('hidden');
}

function hideError() {
    elements.error.classList.add('hidden');
}

function showResults() {
    elements.results.classList.remove('hidden');
    hideQuickActions();
}

function hideResults() {
    elements.results.classList.add('hidden');
}

function showQuickActions() {
    if (!elements.results.classList.contains('hidden')) return;
    elements.quickActions.classList.remove('hidden');
}

function hideQuickActions() {
    elements.quickActions.classList.add('hidden');
}

function clearSearch() {
    elements.searchInput.value = '';
    elements.clearBtn.classList.add('hidden');
    hideSuggestions();
    elements.searchInput.focus();
}

// ===== SIMILAR WORDS =====
function getSimilarWords(word) {
    // Simple suggestion based on history
    return AppState.searchHistory
        .filter(w => {
            const similarity = calculateSimilarity(word.toLowerCase(), w.toLowerCase());
            return similarity > 0.5;
        })
        .slice(0, 3);
}

function calculateSimilarity(str1, str2) {
    const longer = str1.length > str2.length ? str1 : str2;
    const shorter = str1.length > str2.length ? str2 : str1;
    
    if (longer.length === 0) return 1.0;
    
    const editDistance = getEditDistance(longer, shorter);
    return (longer.length - editDistance) / longer.length;
}

function getEditDistance(str1, str2) {
    const matrix = [];
    
    for (let i = 0; i <= str2.length; i++) {
        matrix[i] = [i];
    }
    
    for (let j = 0; j <= str1.length; j++) {
        matrix[0][j] = j;
    }
    
    for (let i = 1; i <= str2.length; i++) {
        for (let j = 1; j <= str1.length; j++) {
            if (str2.charAt(i - 1) === str1.charAt(j - 1)) {
                matrix[i][j] = matrix[i - 1][j - 1];
            } else {
                matrix[i][j] = Math.min(
                    matrix[i - 1][j - 1] + 1,
                    matrix[i][j - 1] + 1,
                    matrix[i - 1][j] + 1
                );
            }
        }
    }
    
    return matrix[str2.length][str1.length];
}

// ===== TOAST NOTIFICATIONS =====
function showToast(message, type = 'success') {
    const container = document.getElementById('toastContainer');
    
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.innerHTML = `
        <span>${type === 'success' ? '✓' : '✗'}</span>
        <span>${message}</span>
    `;
    
    container.appendChild(toast);
    
    setTimeout(() => {
        toast.style.opacity = '0';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

// ===== STATS =====
function updateStats() {
    document.getElementById('totalSearches').textContent = `${AppState.totalSearches} searches`;
    document.getElementById('wordsSaved').textContent = `${AppState.savedWords.length} saved`;
}

// ===== LOCAL STORAGE =====
function saveToStorage() {
    localStorage.setItem('wordwise_data', JSON.stringify(AppState));
}

function loadFromStorage() {
    const saved = localStorage.getItem('wordwise_data');
    if (saved) {
        const data = JSON.parse(saved);
        Object.assign(AppState, data);
        displayRecentSearches();
    }
}

// ===== EXPOSE FUNCTIONS GLOBALLY =====
window.searchWord = searchWord;
window.clearSearch = clearSearch;
window.switchTab = switchTab;
window.saveWord = saveWord;
window.shareWord = shareWord;
window.copyWord = copyWord;
window.showSavedWords = showSavedWords;
window.closeSavedWords = closeSavedWords;
window.removeSavedWord = removeSavedWord;
window.showHistory = showHistory;
window.showWordOfDay = showWordOfDay;
window.clearAllHistory = clearAllHistory;
