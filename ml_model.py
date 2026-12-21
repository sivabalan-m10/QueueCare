
import numpy as np
from sklearn.ensemble import RandomForestRegressor

# Demo training data
# Features:
# patients_ahead, average_consultation_minutes,
# doctor_delay_minutes

X = np.array([
    [0, 10, 0],
    [1, 10, 0],
    [2, 10, 0],
    [3, 10, 0],
    [4, 10, 0],
    [1, 15, 5],
    [2, 15, 5],
    [3, 15, 5],
    [4, 15, 5],
    [5, 15, 5],
    [1, 20, 10],
    [2, 20, 10],
    [3, 20, 10],
    [4, 20, 10],
    [5, 20, 10],
    [6, 20, 10]
])

# Target: actual waiting time in minutes
y = np.array([
    0, 10, 20, 30, 40,
    20, 35, 50, 65, 80,
    30, 50, 70, 90, 110, 130
])

# Train Machine Learning model
model = RandomForestRegressor(
    n_estimators=100,
    random_state=42
)

model.fit(X, y)


def predict_waiting_time(
    patients_ahead,
    average_consultation_minutes=15,
    doctor_delay_minutes=0
):
    features = np.array([[
        patients_ahead,
        average_consultation_minutes,
        doctor_delay_minutes
    ]])

    prediction = model.predict(features)[0]

    return max(0, round(float(prediction)))


if __name__ == "__main__":
    result = predict_waiting_time(3, 15, 5)
    print("Predicted waiting time:", result, "minutes")
