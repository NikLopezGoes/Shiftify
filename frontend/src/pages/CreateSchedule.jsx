import '../css/Create.css'; 
import { useState } from "react";

function CreateSchedule() {
  const [startDate, setStartDate] = useState('');
  const [duration, setDuration] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setMessage(null);

    if (!startDate || !duration) {
      setMessage({ success: false, text: "Please fill in all fields" });
      setSubmitting(false);
      return;
    }

    // Calculate end date from start date + duration days
    const start = new Date(startDate);
    const end = new Date(start);
    end.setDate(end.getDate() + parseInt(duration));
    const endDate = end.toISOString().split('T')[0];

    try {
      const res = await fetch("http://localhost:5002/api/schedules", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "week",
          startDate,
          endDate,
        })
      });

      const data = await res.json();
      if (data.success) {
        setMessage({ success: true, text: "Schedule created! " });
        setStartDate('');
        setDuration('');
      } else {
        setMessage({ success: false, text: data.message || "Error creating schedule" });
      }
    } catch (err) {
      setMessage({ success: false, text: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="availability-container">
      <h2>Create Schedule</h2>
      <form onSubmit={handleSubmit}>
        <div className="name-field">
          <label>Start Date:</label>
          <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} required />
        </div>

        <div className="name-field">
          <label>Duration (days):</label>
          <input type="number" min="1" value={duration} onChange={e => setDuration(e.target.value)} placeholder="e.g., 7" required />
        </div>

        <button type="submit" disabled={submitting}>
          {submitting ? 'Creating...' : 'Create'}
        </button>

        {message && (
          <p className="small-note" style={{ color: message.success ? 'green' : 'crimson', marginTop: '12px' }}>
            {message.text}
            {message.success && (
              <button 
                onClick={() => window.location.href = '/view_schedules'}
                style={{ marginLeft: '12px', padding: '4px 12px', cursor: 'pointer', background: 'green', color: 'white', border: 'none', borderRadius: '6px' }}
              >
                View Schedules
              </button>
            )}
          </p>
        )}
      </form>
    </div>
  );
}

export default CreateSchedule;
