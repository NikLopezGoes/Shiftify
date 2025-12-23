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
  const [selectedDate, setSelectedDate] = useState(null); // store clicked date

  // availability map per day: { available:boolean, start: '09:00', end: '17:00' }
  const [availability, setAvailability] = useState({});
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState(null);

  useEffect(() => {
    // initialize availability for a new selected date
    if (selectedDate) {
      const initial = {};
      for (const d of DAYS) {
        initial[d] = { available: false, start: "09:00", end: "17:00" };
      }
      // try to load saved availability for this date from localStorage
      const key = `availability:${selectedDate.toISOString().slice(0,10)}`;
      const saved = localStorage.getItem(key);
      if (saved) {
        try {
          const parsed = JSON.parse(saved);
          for (const item of parsed.availability || []) {
            if (initial[item.day]) initial[item.day] = { available: true, start: item.start, end: item.end };
          }
        } catch (e) {
          console.warn("Failed to parse saved availability", e);
        }
      }
      setAvailability(initial);
      setMessage(null);
    }
  }, [selectedDate]);

  const handleDateClick = (date) => {
    setSelectedDate(date); // we will use this to show the form later
  };

  if (!selectedDate) {
    return (
      <div className="calendar">
        <Calendar
          onChange={setValue}
          value={value}
          onClickDay={handleDateClick}
        />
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

    const err = validate();
    if (err) {
      setMessage({ type: 'error', text: err });
      return;
    }

    const dateKey = selectedDate.toISOString().slice(0,10);
    const payload = {
      date: dateKey,
      availability: DAYS.filter(d => availability[d] && availability[d].available).map(d => ({ day: d, start: availability[d].start, end: availability[d].end }))
    };

    // For now, persist locally so the UX can be tested without backend
    try {
      setSaving(true);
      localStorage.setItem(`availability:${dateKey}`, JSON.stringify(payload));
      setMessage({ type: 'success', text: 'Availability saved locally.' });
    } catch (err) {
      console.error(err);
      setMessage({ type: 'error', text: 'Failed to save availability.' });
    } finally {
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
          const d = availability[day] || { available: false, start: '09:00', end: '17:00' };
          return (
            <label key={day} className="day-row">
              <div className="day-left">
                <input type="checkbox" checked={d.available} onChange={() => toggleAvailable(day)} />
                <span className="day-name">{day}</span>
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
