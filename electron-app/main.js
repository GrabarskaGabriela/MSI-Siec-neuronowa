const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('path');
const { spawn } = require('child_process');
const axios = require('axios');

let mainWindow;
let pythonProcess;
const API_URL = 'http://localhost:5000';

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js')
    },
    title: 'Rozpoznawanie Owoców',
    backgroundColor: '#f5f5f5'
  });

  mainWindow.loadFile('index.html');
  
  // Otwórz DevTools w trybie dev
  if (process.argv.includes('--dev')) {
    mainWindow.webContents.openDevTools();
  }
}

function startPythonAPI() {
  // Uruchom Flask API
  pythonProcess = spawn('python', ['python-backend/api.py']);
  
  pythonProcess.stdout.on('data', (data) => {
    console.log(`Python: ${data}`);
  });
  
  pythonProcess.stderr.on('data', (data) => {
    console.error(`Python Error: ${data}`);
  });
  
  // Czekaj na uruchomienie API
  setTimeout(() => {
    checkAPIHealth();
  }, 3000);
}

async function checkAPIHealth() {
  try {
    const response = await axios.get(`${API_URL}/health`);
    console.log('API Status:', response.data);
    mainWindow.webContents.send('api-status', { 
      connected: true, 
      classes: response.data.classes 
    });
  } catch (error) {
    console.error('API niedostępne:', error.message);
    mainWindow.webContents.send('api-status', { 
      connected: false, 
      error: error.message 
    });
  }
}

// Obsługa wyboru pliku
ipcMain.handle('select-image', async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openFile'],
    filters: [
      { name: 'Obrazy', extensions: ['jpg', 'jpeg', 'png', 'gif', 'bmp'] }
    ]
  });
  
  if (!result.canceled && result.filePaths.length > 0) {
    return result.filePaths[0];
  }
  return null;
});

// Obsługa predykcji
ipcMain.handle('predict-image', async (event, imagePath) => {
  try {
    const fs = require('fs');
    const FormData = require('form-data');
    
    const form = new FormData();
    form.append('image', fs.createReadStream(imagePath));
    
    const response = await axios.post(`${API_URL}/predict`, form, {
      headers: form.getHeaders(),
      timeout: 30000
    });
    
    return { success: true, data: response.data };
  } catch (error) {
    return { 
      success: false, 
      error: error.response?.data?.error || error.message 
    };
  }
});

// Sprawdzenie statusu API
ipcMain.handle('check-api', async () => {
  try {
    const response = await axios.get(`${API_URL}/health`, { timeout: 5000 });
    return { connected: true, data: response.data };
  } catch (error) {
    return { connected: false, error: error.message };
  }
});

app.whenReady().then(() => {
  createWindow();
  startPythonAPI();
  
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (pythonProcess) {
    pythonProcess.kill();
  }
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('quit', () => {
  if (pythonProcess) {
    pythonProcess.kill();
  }
});
