import tensorflow as tf
from tensorflow import keras
from tensorflow.keras import layers
from tensorflow.keras.preprocessing.image import ImageDataGenerator
import numpy as np


# Parametry
IMG_SIZE = 224
BATCH_SIZE = 32
EPOCHS = 20

def create_model(num_classes):
    """Tworzy model CNN do klasyfikacji owoców"""
    model = keras.Sequential([
        layers.Input(shape=(IMG_SIZE, IMG_SIZE, 3)),
        
        # Blok 1
        layers.Conv2D(32, (3, 3), activation='relu', padding='same'),
        layers.BatchNormalization(),
        layers.MaxPooling2D((2, 2)),
        layers.Dropout(0.25),
        
        # Blok 2
        layers.Conv2D(64, (3, 3), activation='relu', padding='same'),
        layers.BatchNormalization(),
        layers.MaxPooling2D((2, 2)),
        layers.Dropout(0.25),
        
        # Blok 3
        layers.Conv2D(128, (3, 3), activation='relu', padding='same'),
        layers.BatchNormalization(),
        layers.MaxPooling2D((2, 2)),
        layers.Dropout(0.25),
        
        # Warstwa Dense
        layers.Flatten(),
        layers.Dense(256, activation='relu'),
        layers.BatchNormalization(),
        layers.Dropout(0.5),
        layers.Dense(num_classes, activation='softmax')
    ])
    
    return model

def train_model(train_dir, val_dir):
    """Trenuje model na danych"""
    
    # Augmentacja danych treningowych
    train_datagen = ImageDataGenerator(
        rescale=1./255,
        rotation_range=20,
        width_shift_range=0.2,
        height_shift_range=0.2,
        horizontal_flip=True,
        zoom_range=0.2,
        shear_range=0.2,
        fill_mode='nearest'
    )
    
    # Tylko skalowanie dla walidacji
    val_datagen = ImageDataGenerator(rescale=1./255)
    
    # Generatory danych
    train_generator = train_datagen.flow_from_directory(
        train_dir,
        target_size=(IMG_SIZE, IMG_SIZE),
        batch_size=BATCH_SIZE,
        class_mode='categorical'
    )
    
    val_generator = val_datagen.flow_from_directory(
        val_dir,
        target_size=(IMG_SIZE, IMG_SIZE),
        batch_size=BATCH_SIZE,
        class_mode='categorical'
    )
    
    num_classes = len(train_generator.class_indices)
    print(f"Znalezione klasy: {train_generator.class_indices}")
    
    # Tworzenie modelu
    model = create_model(num_classes)
    
    # Kompilacja
    model.compile(
        optimizer=keras.optimizers.Adam(learning_rate=0.001),
        loss='categorical_crossentropy',
        metrics=['accuracy']
    )
    
    # Callbacki
    callbacks = [
        keras.callbacks.EarlyStopping(
            patience=5,
            restore_best_weights=True
        ),
        keras.callbacks.ReduceLROnPlateau(
            factor=0.5,
            patience=3,
            min_lr=1e-7
        ),
        keras.callbacks.ModelCheckpoint(
            'models/best_model.keras',
            save_best_only=True
        )
    ]
    
    # Trening
    history = model.fit(
        train_generator,
        epochs=EPOCHS,
        validation_data=val_generator,
        callbacks=callbacks
    )
    
    # Zapis modelu i klas
    model.save('models/fruit_model.keras')
    
    # Zapis nazw klas
    import json
    class_names = {v: k for k, v in train_generator.class_indices.items()}
    with open('models/class_names.json', 'w') as f:
        json.dump(class_names, f)
    
    print("Model zapisany!")
    return model, history

if __name__ == "__main__":
    # Ścieżki do danych
    train_dir = '../dataset/train'
    val_dir = '../dataset/test'
    
    # Trenowanie
    model, history = train_model(train_dir, val_dir)