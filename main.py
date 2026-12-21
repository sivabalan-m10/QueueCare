
from fastapi import FastAPI, HTTPException, Depends
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from sqlalchemy.orm import Session
from typing import Optional

from database import engine, get_db, Base
from models import PatientDB, AppointmentDB, DoctorDB
from ml_model import predict_waiting_time

Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="MedNova Hospital API",
    description="Hospital Appointment and AI Waiting-Time Prediction System",
    version="5.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# PYDANTIC MODELS

class Patient(BaseModel):
    name: str
    age: int
    gender: str
    phone: str
    symptoms: Optional[str] = None


class Appointment(BaseModel):
    patient_id: int
    doctor_name: str
    appointment_date: str
    appointment_time: str


class Doctor(BaseModel):
    name: str
    specialization: str
    phone: str
    available_days: str
    consultation_time: str


# HOME

@app.get("/")
def home():
    return {
        "message": "Welcome to MedNova Hospital API",
        "version": "5.0",
        "features": [
            "Patient Management",
            "Doctor Management",
            "Appointment Booking",
            "Unique Token Generation",
            "Live Patient Queue",
            "Machine Learning Waiting Time Prediction"
        ]
    }


@app.get("/health")
def health():
    return {"status": "MedNova Hospital API is running"}


# PATIENT MANAGEMENT

@app.post("/patients")
def create_patient(patient: Patient, db: Session = Depends(get_db)):

    new_patient = PatientDB(
        name=patient.name,
        age=patient.age,
        gender=patient.gender,
        phone=patient.phone,
        symptoms=patient.symptoms
    )

    db.add(new_patient)
    db.commit()
    db.refresh(new_patient)

    return {
        "message": "Patient registered successfully",
        "patient_id": new_patient.patient_id
    }


@app.get("/patients")
def get_patients(db: Session = Depends(get_db)):

    patients = db.query(PatientDB).all()

    return {
        "total_patients": len(patients),
        "patients": [
            {
                "patient_id": p.patient_id,
                "name": p.name,
                "age": p.age,
                "gender": p.gender,
                "phone": p.phone,
                "symptoms": p.symptoms
            }
            for p in patients
        ]
    }


# DOCTOR MANAGEMENT

@app.post("/doctors")
def create_doctor(doctor: Doctor, db: Session = Depends(get_db)):

    new_doctor = DoctorDB(
        name=doctor.name,
        specialization=doctor.specialization,
        phone=doctor.phone,
        available_days=doctor.available_days,
        consultation_time=doctor.consultation_time
    )

    db.add(new_doctor)
    db.commit()
    db.refresh(new_doctor)

    return {
        "message": "Doctor added successfully",
        "doctor_id": new_doctor.doctor_id
    }


@app.get("/doctors")
def get_doctors(db: Session = Depends(get_db)):

    doctors = db.query(DoctorDB).all()

    return {
        "total_doctors": len(doctors),
        "doctors": [
            {
                "doctor_id": d.doctor_id,
                "name": d.name,
                "specialization": d.specialization,
                "phone": d.phone,
                "available_days": d.available_days,
                "consultation_time": d.consultation_time
            }
            for d in doctors
        ]
    }


@app.put("/doctors/{doctor_id}")
def update_doctor(
    doctor_id: int,
    doctor: Doctor,
    db: Session = Depends(get_db)
):

    existing_doctor = db.query(DoctorDB).filter(
        DoctorDB.doctor_id == doctor_id
    ).first()

    if not existing_doctor:
        raise HTTPException(404, "Doctor not found")

    existing_doctor.name = doctor.name
    existing_doctor.specialization = doctor.specialization
    existing_doctor.phone = doctor.phone
    existing_doctor.available_days = doctor.available_days
    existing_doctor.consultation_time = doctor.consultation_time

    db.commit()
    db.refresh(existing_doctor)

    return {
        "message": "Doctor updated successfully",
        "doctor_id": existing_doctor.doctor_id
    }


@app.delete("/doctors/{doctor_id}")
def delete_doctor(
    doctor_id: int,
    db: Session = Depends(get_db)
):

    existing_doctor = db.query(DoctorDB).filter(
        DoctorDB.doctor_id == doctor_id
    ).first()

    if not existing_doctor:
        raise HTTPException(404, "Doctor not found")

    db.delete(existing_doctor)
    db.commit()

    return {
        "message": "Doctor deleted successfully",
        "doctor_id": doctor_id
    }


# UNIQUE TOKEN GENERATOR

def generate_unique_token(db: Session):

    appointments = db.query(AppointmentDB).all()

    existing_numbers = []

    for appointment in appointments:

        token = appointment.token_number

        if token and token.startswith("Q"):

            try:
                number = int(token[1:])
                existing_numbers.append(number)

            except ValueError:
                continue

    next_number = max(existing_numbers, default=0) + 1

    return f"Q{next_number:03d}"


# APPOINTMENT MANAGEMENT

@app.post("/appointments")
def create_appointment(
    appointment: Appointment,
    db: Session = Depends(get_db)
):

    patient = db.query(PatientDB).filter(
        PatientDB.patient_id == appointment.patient_id
    ).first()

    if not patient:
        raise HTTPException(404, "Patient not found")

    doctor = db.query(DoctorDB).filter(
        DoctorDB.name == appointment.doctor_name
    ).first()

    if not doctor:
        raise HTTPException(404, "Doctor not found")

    existing = db.query(AppointmentDB).filter(
        AppointmentDB.doctor_name == appointment.doctor_name,
        AppointmentDB.appointment_date == appointment.appointment_date
    ).all()

    queue_position = max(
        [a.queue_position or 0 for a in existing],
        default=0
    ) + 1

    token_number = generate_unique_token(db)

    new_appointment = AppointmentDB(
        patient_id=appointment.patient_id,
        doctor_name=appointment.doctor_name,
        appointment_date=appointment.appointment_date,
        appointment_time=appointment.appointment_time,
        token_number=token_number,
        queue_position=queue_position,
        status="Waiting"
    )

    db.add(new_appointment)
    db.commit()
    db.refresh(new_appointment)

    return {
        "message": "Appointment booked successfully",
        "appointment_id": new_appointment.appointment_id,
        "patient_name": patient.name,
        "doctor_name": new_appointment.doctor_name,
        "token_number": new_appointment.token_number,
        "queue_position": new_appointment.queue_position,
        "status": new_appointment.status
    }


@app.get("/appointments")
def get_appointments(db: Session = Depends(get_db)):

    appointments = db.query(AppointmentDB).all()

    result = []

    for a in appointments:

        patient = db.query(PatientDB).filter(
            PatientDB.patient_id == a.patient_id
        ).first()

        result.append({
            "appointment_id": a.appointment_id,
            "patient_id": a.patient_id,
            "patient_name": patient.name if patient else "Unknown",
            "doctor_name": a.doctor_name,
            "appointment_date": a.appointment_date,
            "appointment_time": a.appointment_time,
            "token_number": a.token_number,
            "queue_position": a.queue_position,
            "status": a.status
        })

    return {
        "total_appointments": len(result),
        "appointments": result
    }


@app.get("/appointments/{appointment_id}")
def get_appointment(
    appointment_id: int,
    db: Session = Depends(get_db)
):

    appointment = db.query(AppointmentDB).filter(
        AppointmentDB.appointment_id == appointment_id
    ).first()

    if not appointment:
        raise HTTPException(404, "Appointment not found")

    patient = db.query(PatientDB).filter(
        PatientDB.patient_id == appointment.patient_id
    ).first()

    return {
        "appointment_id": appointment.appointment_id,
        "patient_id": appointment.patient_id,
        "patient_name": patient.name if patient else "Unknown",
        "doctor_name": appointment.doctor_name,
        "appointment_date": appointment.appointment_date,
        "appointment_time": appointment.appointment_time,
        "token_number": appointment.token_number,
        "queue_position": appointment.queue_position,
        "status": appointment.status
    }


# LIVE QUEUE

@app.get("/queue")
def get_queue(db: Session = Depends(get_db)):

    queue = db.query(AppointmentDB).filter(
        AppointmentDB.status.in_(["Waiting", "In Consultation"])
    ).order_by(
        AppointmentDB.appointment_date,
        AppointmentDB.doctor_name,
        AppointmentDB.queue_position
    ).all()

    result = []

    for a in queue:

        patient = db.query(PatientDB).filter(
            PatientDB.patient_id == a.patient_id
        ).first()

        result.append({
            "appointment_id": a.appointment_id,
            "patient_id": a.patient_id,
            "patient_name": patient.name if patient else "Unknown",
            "doctor_name": a.doctor_name,
            "token_number": a.token_number,
            "queue_position": a.queue_position,
            "status": a.status
        })

    return {
        "total_waiting": len(result),
        "queue": result
    }


# UPDATE APPOINTMENT STATUS

@app.put("/appointments/{appointment_id}/status")
def update_status(
    appointment_id: int,
    status: str,
    db: Session = Depends(get_db)
):

    appointment = db.query(AppointmentDB).filter(
        AppointmentDB.appointment_id == appointment_id
    ).first()

    if not appointment:
        raise HTTPException(404, "Appointment not found")

    allowed_statuses = [
        "Waiting",
        "In Consultation",
        "Completed",
        "Cancelled"
    ]

    if status not in allowed_statuses:
        raise HTTPException(400, "Invalid appointment status")

    appointment.status = status

    db.commit()
    db.refresh(appointment)

    return {
        "message": "Appointment status updated successfully",
        "appointment_id": appointment.appointment_id,
        "token_number": appointment.token_number,
        "status": appointment.status
    }


# MACHINE LEARNING WAITING TIME PREDICTION

@app.get("/appointments/{appointment_id}/waiting-time")
def get_waiting_time(
    appointment_id: int,
    db: Session = Depends(get_db)
):

    appointment = db.query(AppointmentDB).filter(
        AppointmentDB.appointment_id == appointment_id
    ).first()

    if not appointment:
        raise HTTPException(404, "Appointment not found")

    patients_ahead = db.query(AppointmentDB).filter(
        AppointmentDB.doctor_name == appointment.doctor_name,
        AppointmentDB.appointment_date == appointment.appointment_date,
        AppointmentDB.queue_position < appointment.queue_position,
        AppointmentDB.status.in_(["Waiting", "In Consultation"])
    ).count()

    average_consultation_minutes = 15
    doctor_delay_minutes = 0

    if appointment.status in ["Completed", "Cancelled"]:

        estimated_waiting_time = 0
        prediction_status = appointment.status

    else:

        estimated_waiting_time = predict_waiting_time(
            patients_ahead=patients_ahead,
            average_consultation_minutes=average_consultation_minutes,
            doctor_delay_minutes=doctor_delay_minutes
        )

        if appointment.status == "In Consultation":
            prediction_status = "In Consultation"

        elif patients_ahead == 0:
            prediction_status = "Next Patient"

        else:
            prediction_status = "Waiting"

    return {
        "appointment_id": appointment.appointment_id,
        "token_number": appointment.token_number,
        "doctor_name": appointment.doctor_name,
        "queue_position": appointment.queue_position,
        "patients_ahead": patients_ahead,
        "estimated_waiting_time_minutes": estimated_waiting_time,
        "prediction_status": prediction_status,
        "prediction_type": "Random Forest Regressor",
        "note": "Demo prediction using sample training data. Actual waiting time may vary."
    }


# QUEUE SUMMARY

@app.get("/queue/summary")
def queue_summary(db: Session = Depends(get_db)):

    waiting = db.query(AppointmentDB).filter(
        AppointmentDB.status == "Waiting"
    ).count()

    in_consultation = db.query(AppointmentDB).filter(
        AppointmentDB.status == "In Consultation"
    ).count()

    completed = db.query(AppointmentDB).filter(
        AppointmentDB.status == "Completed"
    ).count()

    cancelled = db.query(AppointmentDB).filter(
        AppointmentDB.status == "Cancelled"
    ).count()

    return {
        "waiting": waiting,
        "in_consultation": in_consultation,
        "completed": completed,
        "cancelled": cancelled,
        "total_appointments": waiting + in_consultation + completed + cancelled
    }
