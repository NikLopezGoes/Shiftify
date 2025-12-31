import "react-calendar/dist/Calendar.css";
import "../css/Availability.css";
import { useState, useEffect } from "react";
import Calendar from "react-calendar";

const DAYS = [
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
  "Sunday",
];

function Availability() {
  const [value, setValue] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(null);
  const [userId, setUserId] = useState(localStorage.getItem("userId") || "");
  const [showUserInput, setShowUserInput] = useState(!localStorage.getItem("userId"));
  const [users, setUsers] = useState([]);
  const [loadingUsers, setLoadingUsers] = useState(false);

  // availability map per day: { available:boolean, start: '09:00', end: '17:00' }
  const [availability, setAvailability] = useState({});
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);

  useEffect(() => {
    // Fetch users when component mounts
    const fetchUsers = async () => {
      try {
        setLoadingUsers(true);
        const response = await fetch('http://localhost:5002/api/users');
        const data = await response.json();
        if (data.success) {
          setUsers(data.data || []);
        }
      } catch (err) {
        console.error('Error fetching users:', err);
      } finally {
        setLoadingUsers(false);
      }
    };
    
    fetchUsers();
  }, []);

  useEffect(() => {
    // initialize availability for a new selected date
    if (selectedDate) {
      const initial = {};
      
      // Calculate dates for the week starting from selectedDate's Monday
      const dayOfWeek = selectedDate.getDay(); // 0 = Sunday, 1 = Monday, etc.
      const diff = selectedDate.getDate() - dayOfWeek + (dayOfWeek === 0 ? -6 : 1); // Adjust for Sunday
      const monday = new Date(selectedDate.setDate(diff));
      
      for (let i = 0; i < DAYS.length; i++) {
        const dayDate = new Date(monday);
        dayDate.setDate(monday.getDate() + i);
        initial[DAYS[i]] = { 
          available: false, 
          start: "09:00", 
          end: "17:00",
          date: dayDate.toISOString().slice(0, 10)
        };
      }
      
      setAvailability(initial);
      setMessage(null);
    }
  }, [selectedDate]);

  const handleDateClick = (date) => {
    setSelectedDate(date); // we will use this to show the form later
  };

  if (!selectedDate) {
    if (showUserInput) {
      return (
        <div className="calendar">
          <h2>Select Your User ID</h2>
          <form onSubmit={(e) => {
            e.preventDefault();
            if (userId) {
              localStorage.setItem("userId", userId);
              setShowUserInput(false);
            }
          }}>
            <div className="name-field">
              <label>
                User:
                <select 
                  value={userId} 
                  onChange={(e) => setUserId(e.target.value)}
                  required
                >
                  <option value="">-- Select User --</option>
                  {users.map((user) => (
                    <option key={user._id} value={user.userId}>
                      {user.userId} - {user.name}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <button type="submit" disabled={loadingUsers || !userId}>
              {loadingUsers ? 'Loading...' : 'Continue'}
            </button>
          </form>
        </div>
      );
    }

    return (
      <div className="calendar">
        <h3>User ID: {userId}</h3>
        <Calendar
          onChange={setValue}
          value={value}
          onClickDay={handleDateClick}
        />
        <button onClick={() => {
          localStorage.removeItem("userId");
          setUserId("");
          setShowUserInput(true);
        }} style={{ marginTop: '10px' }}>
          Change User
        </button>
      </div>
    );
  }

  const toggleAvailable = (day) => {
    setAvailability(prev => ({ ...prev, [day]: { ...prev[day], available: !prev[day].available } }));
  };

  const setTime = (day, field, value) => {
    setAvailability(prev => ({ ...prev, [day]: { ...prev[day], [field]: value } }));
  };

  const validate = () => {
    for (const day of DAYS) {
      const d = availability[day];
      if (d && d.available) {
        if (!d.start || !d.end) return `${day}: start and end time required`;
        if (d.start >= d.end) return `${day}: start must be before end`;
      }
    }
    return null;
  };

  const handleSave = (e) => {
    e.preventDefault();
    setMessage(null);

    if (!userId) {
      setMessage({ type: 'error', text: 'Please enter your User ID' });
      return;
    }

    const err = validate();
    if (err) {
      setMessage({ type: 'error', text: err });
      return;
    }

    const dateKey = selectedDate.toISOString().slice(0,10);
    const payload = {
      userId,
      date: dateKey,
      availability: DAYS.filter(d => availability[d] && availability[d].available).map(d => ({ day: d, start: availability[d].start, end: availability[d].end }))
    };

    // Submit to backend
    try {
      setSaving(true);
      fetch("http://localhost:5002/api/availability/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      })
        .then(res => res.json())
        .then(data => {
          if (data.success) {
            setMessage({ 
              type: 'success', 
              text: `Availability submitted successfully! ${data.data.shiftsCreated} shift(s) created.` 
            });
          } else {
            setMessage({ type: 'error', text: `Error: ${data.message}` });
          }
        })
        .catch(err => {
          console.error(err);
          setMessage({ type: 'error', text: 'Network error. Please try again.' });
        })
        .finally(() => setSaving(false));
    } catch (err) {
      console.error(err);
      setMessage({ type: 'error', text: 'Failed to submit availability.' });
      setSaving(false);
    }
  };

  const handleBack = () => {
    setSelectedDate(null);
  };

  return (
    <div className="calendar">
      <h2>Availability for {selectedDate.toDateString()}</h2>

      <form className="availability-form" onSubmit={handleSave}>
        {DAYS.map((day) => {
          const d = availability[day] || { available: false, start: '09:00', end: '17:00', date: '' };
          const displayDate = d.date ? new Date(d.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : '';
          return (
            <label key={day} className="day-row">
              <div className="day-left">
                <input type="checkbox" checked={d.available} onChange={() => toggleAvailable(day)} />
                <span className="day-name">{day} - {displayDate}</span>
              </div>

              <div className="time-range">
                <input type="time" value={d.start} onChange={e => setTime(day, 'start', e.target.value)} disabled={!d.available} />
                <span className="to">—</span>
                <input type="time" value={d.end} onChange={e => setTime(day, 'end', e.target.value)} disabled={!d.available} />
              </div>
            </label>
          );
        })}

        {message && (
          <div className="message" style={{ color: message.type === 'error' ? 'crimson' : 'green' }}>{message.text}</div>
        )}

        <div className="form-actions">
          <button type="button" className="secondary" onClick={handleBack}>Back</button>
          <button type="submit" disabled={saving}>{saving ? 'Saving...' : 'Save Availability'}</button>
        </div>
      </form>
    </div>
  );
}

export default Availability;
