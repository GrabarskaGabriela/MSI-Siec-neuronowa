from flask import Flask, request, jsonify
from flask_cors import CORS
import tensorflow as tf
import numpy as np
from PIL import Image
import io
import json
import base64

app = Flask(__name__)
CORS(app)

# Załaduj model i nazwy klas
model = tf.keras.models.load_model('models/fruit_model.keras')

with open('models/class_names.json', 'r') as f:
    class_names = json.load(f)

IMG_SIZE = 224

def preprocess_image(image_bytes):
    """Przygotowanie obrazu do predykcji"""
    img = Image.open(io.BytesIO(image_bytes))
    
    # Konwersja do RGB
    if img.mode != 'RGB':
        img = img.convert('RGB')
    
    # Zmiana rozmiaru
    img = img.resize((IMG_SIZE, IMG_SIZE))
    
    # Konwersja do array i normalizacja
    img_array = np.array(img) / 255.0
    img_array = np.expand_dims(img_array, axis=0)
    
    return img_array

@app.route('/predict', methods=['POST'])
def predict():
    """Endpoint do predykcji"""
    try:
        # Pobierz obrazek z requestu
        if 'image' not in request.files:
            return jsonify({'error': 'Brak obrazka'}), 400
        
        image_file = request.files['image']
        image_bytes = image_file.read()
        
        # Przetworzenie obrazu
        processed_image = preprocess_image(image_bytes)
        
        # Predykcja
        predictions = model.predict(processed_image, verbose=0)
        predicted_class_idx = np.argmax(predictions[0])
        confidence = float(predictions[0][predicted_class_idx])
        
        # Nazwa klasy
        predicted_class = class_names[str(predicted_class_idx)]
        
        # Wszystkie wyniki
        all_predictions = []
        for idx, prob in enumerate(predictions[0]):
            all_predictions.append({
                'class': class_names[str(idx)],
                'confidence': float(prob)
            })
        
        # Sortowanie po pewności
        all_predictions.sort(key=lambda x: x['confidence'], reverse=True)
        
        return jsonify({
            'success': True,
            'prediction': predicted_class,
            'confidence': confidence,
            'all_predictions': all_predictions[:5]  # Top 5
        })
        
    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e)
        }), 500

@app.route('/health', methods=['GET'])
def health():
    """Sprawdzenie czy serwer działa"""
    return jsonify({
        'status': 'ok',
        'model_loaded': model is not None,
        'classes': list(class_names.values())
    })

@app.route('/classes', methods=['GET'])
def get_classes():
    """Zwraca dostępne klasy"""
    return jsonify({
        'classes': list(class_names.values())
    })

if __name__ == '__main__':
    print("Uruchamianie API...")
    print(f"Dostępne klasy: {list(class_names.values())}")
    app.run(host='localhost', port=5000, debug=False)