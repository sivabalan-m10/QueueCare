
from sqlalchemy import Column, Integer, String, ForeignKey
from database import Base


class PatientDB(Base):
    __tablename__ = "patients"

    patient_id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    age = Column(Integer, nullable=False)
    gender = Column(String, nullable=False)
    phone = Column(String, nullable=False)
    symptoms = Column(String, nullable=True)


class AppointmentDB(Base):
    __tablename__ = "appointments"

    appointment_id = Column(Integer, primary_key=True, index=True)
    patient_id = Column(Integer, ForeignKey("patients.patient_id"))
    doctor_name = Column(String, nullable=False)
    appointment_date = Column(String, nullable=False)
    appointment_time = Column(String, nullable=False)
    token_number = Column(String, nullable=True)
    queue_position = Column(Integer, nullable=True)
    status = Column(String, default="Waiting")


class DoctorDB(Base):
    __tablename__ = "doctors"

    doctor_id = Column(Integer, primary_key=True, index=True)
    name = Column(String, nullable=False)
    specialization = Column(String, nullable=False)
    phone = Column(String, nullable=False)
    available_days = Column(String, nullable=False)
    consultation_time = Column(String, nullable=False)
