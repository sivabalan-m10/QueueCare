
from database import SessionLocal
from models import AppointmentDB

db = SessionLocal()

try:
    appointments = db.query(AppointmentDB).order_by(
        AppointmentDB.appointment_id
    ).all()

    # First assign temporary unique tokens
    for appointment in appointments:
        appointment.token_number = (
            f"TEMP{appointment.appointment_id}"
        )

    db.commit()

    # Then assign final unique tokens
    for index, appointment in enumerate(appointments, start=1):
        appointment.token_number = f"Q{index:03d}"

    db.commit()

    print("Token numbers updated successfully!")

    for appointment in appointments:
        print(
            appointment.appointment_id,
            appointment.token_number
        )

except Exception as e:
    db.rollback()
    print("Error:", e)

finally:
    db.close()
