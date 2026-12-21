# QueueCare – AI-Powered Hospital Appointment & Waiting-Time Intelligence

QueueCare is a full-stack hospital appointment and patient queue management prototype built to demonstrate how software and machine learning can support hospital front-desk workflows.

The demo hospital interface uses the name **MedNova Hospital**.

## Features

- Patient registration and patient records
- Doctor management
- Appointment booking and status updates
- Live patient queue with token numbers
- Queue position and estimated waiting-time display
- Dashboard with appointment and queue summaries

## Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React, Vite, JavaScript, CSS |
| Backend | Python, FastAPI |
| Database | SQLite, SQLAlchemy |
| Machine learning | scikit-learn, Random Forest Regressor |

## Project Structure

```text
QueueCare/
├── main.py
├── database.py
├── models.py
├── ml_model.py
├── fix_tokens.py
└── frontend/
    ├── package.json
    └── src/
        ├── App.jsx
        ├── App.css
        └── index.css
```

## Run Locally

### 1. Backend

Open a terminal in the project root and install the required packages used by the project:

```bash
pip install fastapi uvicorn sqlalchemy scikit-learn pandas numpy
```

Start the API:

```bash
uvicorn main:app --reload
```

Backend API: http://127.0.0.1:8000  
Interactive API documentation: http://127.0.0.1:8000/docs

### 2. Frontend

Open a second terminal:

```bash
cd frontend
npm install
npm run dev
```

Open the local URL printed by Vite (normally http://localhost:5173).

## Machine Learning Note

The waiting-time prediction feature uses a Random Forest Regressor prototype. Its predictions are based on sample/demo data and are intended for project demonstration only. They are not clinically validated and should not be used to make real hospital staffing or patient-care decisions.

## Privacy and Demo Data

This repository is intended for demonstration and learning. Do not commit real patient information, database files, passwords, API keys, or environment secrets. The local SQLite database is excluded from version control.

## Project Status

Academic / portfolio prototype. Further work can include automated tests, authentication and role-based access, production database hosting, deployment, monitoring, and validation using suitable real-world operational data.
