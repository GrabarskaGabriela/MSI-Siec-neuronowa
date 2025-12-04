let selectedImagePath = null;

const fruitEmojis = {
  'apple': '🍎',
  'banana': '🍌',
  'orange': '🍊',
  'strawberry': '🍓',
  'grape': '🍇',
  'watermelon': '🍉',
  'pineapple': '🍍',
  'mango': '🥭',
  'peach': '🍑',
  'cherry': '🍒',
  'pear': '🍐',
  'kiwi': '🥝',
  'lemon': '🍋',
  'coconut': '🥥'
};

function getFruitEmoji(fruitName) {
  const name = fruitName.toLowerCase();
  return fruitEmojis[name] || '🍎';
}

// Sprawdź status API
async function checkAPIStatus() {
  const statusDiv = document.getElementById('status');
  try {
    const result = await window.electronAPI.checkAPI();
    if (result.connected) {
      statusDiv.className = 'status connected';
      statusDiv.textContent = `✓ Połączono z API | Dostępne klasy: ${result.data.classes.join(', ')}`;
    } else {
      statusDiv.className = 'status disconnected';
      statusDiv.textContent = `✗ Brak połączenia z API: ${result.error}`;
    }
  } catch (error) {
    statusDiv.className = 'status disconnected';
    statusDiv.textContent = '✗ Błąd sprawdzania API';
  }
}

// Wybór obrazu
document.getElementById('uploadArea').addEventListener('click', async () => {
  const imagePath = await window.electronAPI.selectImage();
  if (imagePath) {
    selectedImagePath = imagePath;
    displayImage(imagePath);
  }
});

// Drag & Drop
const uploadArea = document.getElementById('uploadArea');

uploadArea.addEventListener('dragover', (e) => {
  e.preventDefault();
  uploadArea.classList.add('drag-over');
});

uploadArea.addEventListener('dragleave', () => {
  uploadArea.classList.remove('drag-over');
});

uploadArea.addEventListener('drop', (e) => {
  e.preventDefault();
  uploadArea.classList.remove('drag-over');
  
  const file = e.dataTransfer.files[0];
  if (file && file.type.startsWith('image/')) {
    selectedImagePath = file.path;
    displayImage(file.path);
  }
});

function displayImage(imagePath) {
  const previewSection = document.getElementById('previewSection');
  const previewImage = document.getElementById('previewImage');
  const results = document.getElementById('results');
  const error = document.getElementById('error');
  
  previewImage.src = imagePath;
  previewSection.classList.add('active');
  results.classList.remove('active');
  error.classList.remove('active');
}

// Analiza obrazu
document.getElementById('analyzeBtn').addEventListener('click', async () => {
  if (!selectedImagePath) return;
  
  const loading = document.getElementById('loading');
  const results = document.getElementById('results');
  const error = document.getElementById('error');
  const analyzeBtn = document.getElementById('analyzeBtn');
  
  loading.classList.add('active');
  results.classList.remove('active');
  error.classList.remove('active');
  analyzeBtn.disabled = true;
  
  try {
    const result = await window.electronAPI.predictImage(selectedImagePath);
    
    if (result.success) {
      displayResults(result.data);
    } else {
      showError(result.error);
    }
  } catch (err) {
    showError(err.message);
  } finally {
    loading.classList.remove('active');
    analyzeBtn.disabled = false;
  }
});

function displayResults(data) {
  const results = document.getElementById('results');
  const resultEmoji = document.getElementById('resultEmoji');
  const resultName = document.getElementById('resultName');
  const resultConfidence = document.getElementById('resultConfidence');
  const otherResults = document.getElementById('otherResults');
  
  // Główny wynik
  const mainFruit = data.prediction;
  const confidence = (data.confidence * 100).toFixed(1);
  
  resultEmoji.textContent = getFruitEmoji(mainFruit);
  resultName.textContent = mainFruit;
  resultConfidence.textContent = `Pewność: ${confidence}%`;
  
  // Inne wyniki
  otherResults.innerHTML = '';
  data.all_predictions.slice(1, 5).forEach(pred => {
    const item = document.createElement('div');
    item.className = 'result-item';
    item.innerHTML = `
      <span class="result-item-name">${getFruitEmoji(pred.class)} ${pred.class}</span>
      <span class="result-item-confidence">${(pred.confidence * 100).toFixed(1)}%</span>
    `;
    otherResults.appendChild(item);
  });
  
  results.classList.add('active');
}

function showError(message) {
  const error = document.getElementById('error');
  error.textContent = `Błąd: ${message}`;
  error.classList.add('active');
}

// Nowa analiza
document.getElementById('newAnalysis').addEventListener('click', () => {
  selectedImagePath = null;
  document.getElementById('previewSection').classList.remove('active');
  document.getElementById('results').classList.remove('active');
});

// Status API przy starcie
window.electronAPI.onAPIStatus((event, data) => {
  const statusDiv = document.getElementById('status');
  if (data.connected) {
    statusDiv.className = 'status connected';
    statusDiv.textContent = `✓ Połączono z API | Dostępne klasy: ${data.classes.join(', ')}`;
  } else {
    statusDiv.className = 'status disconnected';
    statusDiv.textContent = `✗ Brak połączenia z API`;
  }
});

// Sprawdź API co 5 sekund
setInterval(checkAPIStatus, 5000);
checkAPIStatus();