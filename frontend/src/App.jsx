
import { useEffect, useState } from 'react'
import './App.css'

const API = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000'

function App() {
  const [page, setPage] = useState('Dashboard')
  const [patients, setPatients] = useState([])
  const [doctors, setDoctors] = useState([])
  const [appointments, setAppointments] = useState([])
  const [queue, setQueue] = useState([])
  const [loading, setLoading] = useState(false)
  const [prediction, setPrediction] = useState(null)
  const [selectedAppointment, setSelectedAppointment] = useState('')
  const [editingDoctorId, setEditingDoctorId] = useState(null)
  const [message, setMessage] = useState('')

  const [patientForm, setPatientForm] = useState({
    name: '',
    age: '',
    gender: 'Male',
    phone: '',
    symptoms: ''
  })

  const [doctorForm, setDoctorForm] = useState({
    name: '',
    specialization: '',
    phone: '',
    available_days: '',
    consultation_time: ''
  })

  const [bookingForm, setBookingForm] = useState({
    patient_id: '',
    doctor_name: '',
    appointment_date: '',
    appointment_time: ''
  })

  const readData = async (endpoint) => {
    const response = await fetch(`${API}${endpoint}`)
    if (!response.ok) throw new Error(`Failed to load ${endpoint}`)
    return response.json()
  }

  const loadData = async () => {
    setLoading(true)
    try {
      const [p, d, a, q] = await Promise.all([
        readData('/patients'),
        readData('/doctors'),
        readData('/appointments'),
        readData('/queue')
      ])

      setPatients(Array.isArray(p) ? p : p.patients || [])
      setDoctors(Array.isArray(d) ? d : d.doctors || [])
      setAppointments(Array.isArray(a) ? a : a.appointments || [])
      setQueue(Array.isArray(q) ? q : q.queue || [])
    } catch (error) {
      setMessage('Unable to connect to backend. Please check the server.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  const addPatient = async (e) => {
    e.preventDefault()
    try {
      const response = await fetch(`${API}/patients`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...patientForm,
          age: Number(patientForm.age)
        })
      })

      if (!response.ok) throw new Error('Patient registration failed')

      setPatientForm({
        name: '',
        age: '',
        gender: 'Male',
        phone: '',
        symptoms: ''
      })

      setMessage('Patient registered successfully!')
      await loadData()
    } catch (error) {
      setMessage(error.message)
    }
  }

  const saveDoctor = async (e) => {
    e.preventDefault()
    try {
      const url = editingDoctorId
        ? `${API}/doctors/${editingDoctorId}`
        : `${API}/doctors`

      const response = await fetch(url, {
        method: editingDoctorId ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(doctorForm)
      })

      if (!response.ok) throw new Error('Unable to save doctor')

      setDoctorForm({
        name: '',
        specialization: '',
        phone: '',
        available_days: '',
        consultation_time: ''
      })
      setEditingDoctorId(null)
      setMessage('Doctor details saved successfully!')
      await loadData()
    } catch (error) {
      setMessage(error.message)
    }
  }

  const editDoctor = (doctor) => {
    setEditingDoctorId(doctor.doctor_id)
    setDoctorForm({
      name: doctor.name || '',
      specialization: doctor.specialization || '',
      phone: doctor.phone || '',
      available_days: doctor.available_days || '',
      consultation_time: doctor.consultation_time || ''
    })
  }

  const deleteDoctor = async (id) => {
    if (!window.confirm('Are you sure you want to delete this doctor?')) return

    try {
      const response = await fetch(`${API}/doctors/${id}`, {
        method: 'DELETE'
      })
      if (!response.ok) throw new Error('Unable to delete doctor')
      setMessage('Doctor deleted successfully!')
      await loadData()
    } catch (error) {
      setMessage(error.message)
    }
  }

  const bookAppointment = async (e) => {
    e.preventDefault()
    try {
      const response = await fetch(`${API}/appointments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...bookingForm,
          patient_id: Number(bookingForm.patient_id)
        })
      })

      if (!response.ok) {
        const error = await response.json()
        throw new Error(error.detail || 'Appointment booking failed')
      }

      setBookingForm({
        patient_id: '',
        doctor_name: '',
        appointment_date: '',
        appointment_time: ''
      })

      setMessage('Appointment booked successfully!')
      await loadData()
      setPage('Appointments')
    } catch (error) {
      setMessage(error.message)
    }
  }

  const updateAppointmentStatus = async (id, status) => {
    try {
      const response = await fetch(
        `${API}/appointments/${id}/status?status=${encodeURIComponent(status)}`,
        { method: 'PUT' }
      )

      if (!response.ok) throw new Error('Unable to update appointment')

      setMessage(`Appointment status updated to ${status}`)
      await loadData()
    } catch (error) {
      setMessage(error.message)
    }
  }

  const predictWaitingTime = async (e) => {
    e.preventDefault()
    if (!selectedAppointment) {
      setMessage('Please select an appointment first.')
      return
    }

    try {
      const data = await readData(
        `/appointments/${selectedAppointment}/waiting-time`
      )
      setPrediction(data)
    } catch (error) {
      setMessage('Unable to calculate waiting time.')
    }
  }

  const waitingCount = appointments.filter(
    a => a.status === 'Waiting'
  ).length

  const consultationCount = appointments.filter(
    a => a.status === 'In Consultation'
  ).length

  const completedCount = appointments.filter(
    a => a.status === 'Completed'
  ).length

  const cancelledCount = appointments.filter(
    a => a.status === 'Cancelled'
  ).length

  const analyticsData = [
    { label: 'Waiting', count: waitingCount, color: '#2878d0' },
    { label: 'In Consultation', count: consultationCount, color: '#efa43b' },
    { label: 'Completed', count: completedCount, color: '#20a779' },
    { label: 'Cancelled', count: cancelledCount, color: '#df6262' }
  ]

  const maxStatusCount = Math.max(
    ...analyticsData.map(item => item.count),
    1
  )

  const menuItems = [
    'Dashboard',
    'Patients',
    'Doctors',
    'Book Appointment',
    'Appointments',
    'Live Queue',
    'AI Prediction'
  ]

  const changePage = (item) => {
    setPage(item)
    setMessage('')
  }

  const recentAppointments = [...appointments].slice(-5).reverse()

  return (
    <div className="app">

      {/* SIDEBAR */}

      <aside className="sidebar">
        <h2>🏥 MedNova</h2>
        <p>Smart Healthcare Management</p>

        {menuItems.map(item => (
          <button
            key={item}
            className={page === item ? 'active' : ''}
            onClick={() => changePage(item)}
          >
            {item === 'Dashboard' && '📊 '}
            {item === 'Patients' && '👥 '}
            {item === 'Doctors' && '👨‍⚕️ '}
            {item === 'Book Appointment' && '📅 '}
            {item === 'Appointments' && '📋 '}
            {item === 'Live Queue' && '⏳ '}
            {item === 'AI Prediction' && '🤖 '}
            {item}
          </button>
        ))}
      </aside>

      {/* MAIN CONTENT */}

      <main className="main-content">

        <header className="topbar">
          <div>
            <h1>{page}</h1>
            <p>MedNova Hospital | Smart Healthcare Management</p>
          </div>

          <button className="refresh-btn" onClick={loadData}>
            🔄 Refresh
          </button>
        </header>

        {message && (
          <div className="panel">
            {message}
            <button onClick={() => setMessage('')}> ✕ </button>
          </div>
        )}

        {loading && <p>Loading hospital information...</p>}

        {/* DASHBOARD */}

        {page === 'Dashboard' && (
          <>
            <section className="hero">
              <p>SMART HEALTHCARE MANAGEMENT</p>
              <h2>Welcome to MedNova Hospital 👋</h2>
              <p>
                Manage patients, doctors and appointments from one place.
                Monitor your hospital activity in real time.
              </p>
              <br />
              <button
                className="action-btn"
                onClick={() => setPage('Book Appointment')}
              >
                + Book New Appointment
              </button>
            </section>

            <section className="stats">
              {[
                ['👥 Total Patients', patients.length],
                ['👨‍⚕️ Total Doctors', doctors.length],
                ['📅 Appointments', appointments.length],
                ['⏳ Queue Patients', queue.length],
                ['🕒 Waiting', waitingCount],
                ['🩺 In Consultation', consultationCount],
                ['✅ Completed', completedCount]
              ].map(([label, count]) => (
                <div className="stat-card" key={label}>
                  <span>{label}</span>
                  <h2>{count}</h2>
                </div>
              ))}
            </section>

            <section className="analytics-grid">
              <div className="panel">
                <h3>📊 Appointment Status Analytics</h3>
                <p>Current appointment distribution</p>

                {analyticsData.map(item => (
                  <div className="chart-row" key={item.label}>
                    <div className="chart-info">
                      <span>{item.label}</span>
                      <strong>{item.count}</strong>
                    </div>
                    <div className="chart-track">
                      <div
                        className="chart-fill"
                        style={{
                          width: `${item.count / maxStatusCount * 100}%`,
                          background: item.color
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="panel">
                <h3>📈 Hospital Overview</h3>
                <p>Registered hospital records</p>

                {[
                  {
                    label: 'Patients',
                    count: patients.length,
                    color: '#2878d0'
                  },
                  {
                    label: 'Doctors',
                    count: doctors.length,
                    color: '#20a779'
                  },
                  {
                    label: 'Appointments',
                    count: appointments.length,
                    color: '#9566d5'
                  }
                ].map(item => (
                  <div className="chart-row" key={item.label}>
                    <div className="chart-info">
                      <span>{item.label}</span>
                      <strong>{item.count}</strong>
                    </div>
                    <div className="chart-track">
                      <div
                        className="chart-fill"
                        style={{
                          width: `${Math.min(item.count * 10, 100)}%`,
                          background: item.color
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section className="panel">
              <h3>Quick Actions</h3>
              <p>Frequently used hospital features</p>

              <div className="actions">
                <button onClick={() => setPage('Patients')}>
                  👥 Register Patient
                </button>
                <button onClick={() => setPage('Doctors')}>
                  👨‍⚕️ Manage Doctors
                </button>
                <button onClick={() => setPage('Book Appointment')}>
                  📅 Book Appointment
                </button>
                <button onClick={() => setPage('AI Prediction')}>
                  🤖 AI Prediction
                </button>
              </div>
            </section>

            <section className="panel">
              <h3>Recent Appointments</h3>
              <p>Latest hospital appointment records</p>

              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Appointment ID</th>
                      <th>Patient ID</th>
                      <th>Doctor</th>
                      <th>Date</th>
                      <th>Time</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentAppointments.length === 0 ? (
                      <tr>
                        <td colSpan="6">No appointments found.</td>
                      </tr>
                    ) : recentAppointments.map(a => (
                      <tr key={a.appointment_id}>
                        <td>#{a.appointment_id}</td>
                        <td>{a.patient_id}</td>
                        <td>{a.doctor_name}</td>
                        <td>{a.appointment_date}</td>
                        <td>{a.appointment_time}</td>
                        <td>{a.status}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>

            <section className="panel">
              <h3>🏥 Hospital Information</h3>
              <div className="hospital-info">
                <div>
                  <strong>Hospital</strong>
                  <span>MedNova Hospital</span>
                </div>
                <div>
                  <strong>Doctors</strong>
                  <span>{doctors.length}</span>
                </div>
                <div>
                  <strong>Patients</strong>
                  <span>{patients.length}</span>
                </div>
              </div>
            </section>

            <section className="ai-card">
              <h3>🤖 AI Healthcare Assistant</h3>
              <p>
                Estimate patient waiting times using the machine
                learning prediction feature.
              </p>
              <br />
              <button
                className="action-btn"
                onClick={() => setPage('AI Prediction')}
              >
                Open AI Prediction →
              </button>
            </section>
          </>
        )}

        {/* PATIENTS */}

        {page === 'Patients' && (
          <>
            <section className="panel">
              <h3>👥 Register New Patient</h3>

              <form className="patient-form" onSubmit={addPatient}>
                <input
                  placeholder="Patient Name"
                  required
                  value={patientForm.name}
                  onChange={e => setPatientForm({
                    ...patientForm, name: e.target.value
                  })}
                />

                <input
                  type="number"
                  placeholder="Age"
                  required
                  value={patientForm.age}
                  onChange={e => setPatientForm({
                    ...patientForm, age: e.target.value
                  })}
                />

                <select
                  value={patientForm.gender}
                  onChange={e => setPatientForm({
                    ...patientForm, gender: e.target.value
                  })}
                >
                  <option>Male</option>
                  <option>Female</option>
                  <option>Other</option>
                </select>

                <input
                  placeholder="Phone Number"
                  value={patientForm.phone}
                  onChange={e => setPatientForm({
                    ...patientForm, phone: e.target.value
                  })}
                />

                <input
                  placeholder="Symptoms"
                  value={patientForm.symptoms}
                  onChange={e => setPatientForm({
                    ...patientForm, symptoms: e.target.value
                  })}
                />

                <button type="submit">Register Patient</button>
              </form>
            </section>

            <section className="panel">
              <h3>Patient Records</h3>

              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Patient ID</th>
                      <th>Name</th>
                      <th>Age</th>
                      <th>Gender</th>
                      <th>Phone</th>
                      <th>Symptoms</th>
                    </tr>
                  </thead>
                  <tbody>
                    {patients.map(p => (
                      <tr key={p.patient_id}>
                        <td>{p.patient_id}</td>
                        <td>{p.name}</td>
                        <td>{p.age}</td>
                        <td>{p.gender}</td>
                        <td>{p.phone}</td>
                        <td>{p.symptoms}</td>
                      </tr>
                    ))}
                    {patients.length === 0 && (
                      <tr>
                        <td colSpan="6">No patients found.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        )}

        {/* DOCTORS */}

        {page === 'Doctors' && (
          <>
            <section className="panel">
              <h3>👨‍⚕️ {editingDoctorId ? 'Update Doctor' : 'Add New Doctor'}</h3>

              <form className="patient-form" onSubmit={saveDoctor}>
                <input
                  placeholder="Doctor Name"
                  required
                  value={doctorForm.name}
                  onChange={e => setDoctorForm({
                    ...doctorForm, name: e.target.value
                  })}
                />

                <input
                  placeholder="Specialization"
                  required
                  value={doctorForm.specialization}
                  onChange={e => setDoctorForm({
                    ...doctorForm, specialization: e.target.value
                  })}
                />

                <input
                  placeholder="Phone Number"
                  value={doctorForm.phone}
                  onChange={e => setDoctorForm({
                    ...doctorForm, phone: e.target.value
                  })}
                />

                <input
                  placeholder="Available Days"
                  value={doctorForm.available_days}
                  onChange={e => setDoctorForm({
                    ...doctorForm, available_days: e.target.value
                  })}
                />

                <input
                  placeholder="Consultation Time"
                  value={doctorForm.consultation_time}
                  onChange={e => setDoctorForm({
                    ...doctorForm, consultation_time: e.target.value
                  })}
                />

                <button type="submit">
                  {editingDoctorId ? 'Update Doctor' : 'Add Doctor'}
                </button>

                {editingDoctorId && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingDoctorId(null)
                      setDoctorForm({
                        name: '',
                        specialization: '',
                        phone: '',
                        available_days: '',
                        consultation_time: ''
                      })
                    }}
                  >
                    Cancel Edit
                  </button>
                )}
              </form>
            </section>

            <section className="panel">
              <h3>Doctor Records</h3>

              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Name</th>
                      <th>Specialization</th>
                      <th>Phone</th>
                      <th>Available Days</th>
                      <th>Consultation Time</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {doctors.map(d => (
                      <tr key={d.doctor_id}>
                        <td>{d.doctor_id}</td>
                        <td>{d.name}</td>
                        <td>{d.specialization}</td>
                        <td>{d.phone}</td>
                        <td>{d.available_days}</td>
                        <td>{d.consultation_time}</td>
                        <td>
                          <button onClick={() => editDoctor(d)}>
                            Edit
                          </button>
                          <button onClick={() => deleteDoctor(d.doctor_id)}>
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                    {doctors.length === 0 && (
                      <tr>
                        <td colSpan="7">No doctors found.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        )}

        {/* BOOK APPOINTMENT */}

        {page === 'Book Appointment' && (
          <section className="panel">
            <h3>📅 Book New Appointment</h3>
            <p>Enter patient and doctor appointment details.</p>

            <form className="patient-form" onSubmit={bookAppointment}>
              <select
                required
                value={bookingForm.patient_id}
                onChange={e => setBookingForm({
                  ...bookingForm, patient_id: e.target.value
                })}
              >
                <option value="">Select Patient</option>
                {patients.map(p => (
                  <option key={p.patient_id} value={p.patient_id}>
                    {p.name} - ID {p.patient_id}
                  </option>
                ))}
              </select>

              <select
                required
                value={bookingForm.doctor_name}
                onChange={e => setBookingForm({
                  ...bookingForm, doctor_name: e.target.value
                })}
              >
                <option value="">Select Doctor</option>
                {doctors.map(d => (
                  <option key={d.doctor_id} value={d.name}>
                    {d.name} - {d.specialization}
                  </option>
                ))}
              </select>

              <input
                type="date"
                required
                value={bookingForm.appointment_date}
                onChange={e => setBookingForm({
                  ...bookingForm, appointment_date: e.target.value
                })}
              />

              <input
                type="time"
                required
                value={bookingForm.appointment_time}
                onChange={e => setBookingForm({
                  ...bookingForm, appointment_time: e.target.value
                })}
              />

              <button type="submit">Book Appointment</button>
            </form>
          </section>
        )}

        {/* APPOINTMENTS */}

        {page === 'Appointments' && (
          <section className="panel">
            <h3>📋 All Appointments</h3>

            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Patient</th>
                    <th>Doctor</th>
                    <th>Date</th>
                    <th>Time</th>
                    <th>Token</th>
                    <th>Status</th>
                    <th>Update Status</th>
                  </tr>
                </thead>
                <tbody>
                  {appointments.map(a => (
                    <tr key={a.appointment_id}>
                      <td>#{a.appointment_id}</td>
                      <td>{a.patient_name || a.patient_id}</td>
                      <td>{a.doctor_name}</td>
                      <td>{a.appointment_date}</td>
                      <td>{a.appointment_time}</td>
                      <td>{a.token_number || '-'}</td>
                      <td>{a.status}</td>
                      <td>
                        <select
                          value={a.status || 'Waiting'}
                          onChange={e => updateAppointmentStatus(
                            a.appointment_id, e.target.value
                          )}
                        >
                          <option>Waiting</option>
                          <option>In Consultation</option>
                          <option>Completed</option>
                          <option>Cancelled</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                  {appointments.length === 0 && (
                    <tr>
                      <td colSpan="8">No appointments found.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* LIVE QUEUE */}

        {page === 'Live Queue' && (
          <section className="panel">
            <h3>⏳ Live Patient Queue</h3>
            <p>Monitor patient tokens and consultation status.</p>

            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Token</th>
                    <th>Patient Name</th>
                    <th>Doctor</th>
                    <th>Queue Position</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {queue.length === 0 ? (
                    <tr>
                      <td colSpan="5">No patients currently in queue.</td>
                    </tr>
                  ) : queue.map(q => (
                    <tr key={q.appointment_id}>
                      <td><strong>{q.token_number || '-'}</strong></td>
                      <td>{q.patient_name || q.patient_id}</td>
                      <td>{q.doctor_name || '-'}</td>
                      <td>{q.queue_position ?? '-'}</td>
                      <td>{q.status || 'Waiting'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* AI PREDICTION */}

        {page === 'AI Prediction' && (
          <section className="panel">
            <h3>🤖 AI Waiting Time Prediction</h3>
            <p>
              Estimate patient waiting time using the machine learning model.
            </p>

            <form onSubmit={predictWaitingTime}>
              <label>Select Appointment</label>
              <br /><br />
              <select
                required
                value={selectedAppointment}
                onChange={e => {
                  setSelectedAppointment(e.target.value)
                  setPrediction(null)
                }}
              >
                <option value="">Select Appointment</option>
                {appointments.map(a => (
                  <option
                    key={a.appointment_id}
                    value={a.appointment_id}
                  >
                    {a.token_number || `Appointment ${a.appointment_id}`}
                    {' - '}
                    {a.patient_name || `Patient ${a.patient_id}`}
                  </option>
                ))}
              </select>

              <br /><br />
              <button type="submit" className="action-btn">
                Predict Waiting Time
              </button>
            </form>

            {prediction && (
              <div className="prediction-result">
                <h3>Prediction Result</h3>
                <p>
                  <strong>Token:</strong>{' '}
                  {prediction.token_number || '-'}
                </p>
                <p>
                  <strong>Queue Position:</strong>{' '}
                  {prediction.queue_position ?? '-'}
                </p>
                <p>
                  <strong>Patients Ahead:</strong>{' '}
                  {prediction.patients_ahead ?? '-'}
                </p>
                <p>
                  <strong>Estimated Waiting Time:</strong>{' '}
                  {prediction.estimated_waiting_time_minutes ??
                    prediction.estimated_waiting_time ?? '-'} minutes
                </p>
                <p>
                  <strong>Doctor:</strong>{' '}
                  {prediction.doctor_name || '-'}
                </p>
                <p>
                  <strong>Prediction Model:</strong>{' '}
                  {prediction.prediction_type || 'Machine Learning'}
                </p>
                {prediction.note && <p>{prediction.note}</p>}
              </div>
            )}
          </section>
        )}

        <footer>
          © 2026 MedNova Hospital | Smart Healthcare Management System
        </footer>

      </main>
    </div>
  )
}

export default App
