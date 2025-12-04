import tensorflow as tf

# Lista dostępnych urządzeń GPU
gpus = tf.config.list_physical_devices('GPU')
print("Dostępne GPU:", gpus)
 