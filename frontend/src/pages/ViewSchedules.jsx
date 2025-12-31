import { useState, useEffect } from 'react';
import './ViewSchedules.css';

function ViewSchedules() {
  const [schedules, setSchedules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedSchedule, setSelectedSchedule] = useState(null);
  const [selectedDay, setSelectedDay] = useState(null);

  useEffect(() => {
    fetchSchedules();
  }, []);

  const fetchSchedules = async () => {
    try {
      setLoading(true);
      setError(null);
      
      console.log('Fetching schedules from API...');
      const response = await fetch('http://localhost:5002/api/schedules', {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });
      
      console.log('Response status:', response.status);
      
      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }
      
      const data = await response.json();
      console.log('API response:', data);
      
      if (data.success) {
        setSchedules(data.data || []);
        console.log(`Loaded ${data.data?.length || 0} schedules`);
      } else {
        setError(data.message || 'Failed to fetch schedules');
      }
    } catch (err) {
      console.error('Error fetching schedules:', err);
      setError('Error fetching schedules: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const formatTime = (dateString) => {
    return new Date(dateString).toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });
  };

  const formatShiftDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric'
    });
  };

  const deleteSchedule = async (scheduleId) => {
    try {
      const response = await fetch(`http://localhost:5002/api/schedules/${scheduleId}`, {
        method: 'DELETE',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      const data = await response.json();
      if (data.success) {
        setSchedules(schedules.filter(s => s._id !== scheduleId));
      } else {
        alert('Error deleting schedule: ' + (data.message || 'Unknown error'));
      }
    } catch (err) {
      alert('Error deleting schedule: ' + err.message);
    }
  };

  const getHourlyWorkers = (shifts, day) => {
    const hourlyMap = {};
    for (let i = 0; i < 24; i++) {
      hourlyMap[i] = [];
    }

    shifts.forEach(shift => {
      const shiftDate = new Date(shift.startTime);
      const dayDate = new Date(day);
      
      if (shiftDate.toDateString() === dayDate.toDateString()) {
        const startHour = shiftDate.getHours();
        const endHour = new Date(shift.endTime).getHours();

        for (let hour = startHour; hour < endHour && hour < 24; hour++) {
          const workerName = shift.worker?.[0]?.name || 'Unknown';
          if (!hourlyMap[hour].includes(workerName)) {
            hourlyMap[hour].push(workerName);
          }
        }
      }
    });

    return hourlyMap;
  };

  if (loading) {
    return (
      <div className="view-schedules-container">
        <h1>View Schedules</h1>
        <div className="loading">Loading schedules...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="view-schedules-container">
        <h1>View Schedules</h1>
        <div className="error">{error}</div>
        <button onClick={fetchSchedules} className="retry-btn">Retry</button>
      </div>
    );
  }

  if (selectedSchedule && selectedDay) {
    const hourlyMap = getHourlyWorkers(selectedSchedule.shifts, selectedDay);
    
    return (
      <div className="view-schedules-container">
        <button onClick={() => setSelectedDay(null)} style={{ marginBottom: '20px' }}>
          ← Back to Calendar
        </button>
        <h1>Daily Schedule - {formatDate(selectedDay)}</h1>
        <div style={{ background: 'white', borderRadius: '8px', padding: '20px', marginTop: '20px' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '100px 1fr', gap: '10px' }}>
            {Array.from({ length: 24 }).map((_, hour) => (
              <div key={hour} style={{ display: 'contents' }}>
                <div style={{ padding: '10px', fontWeight: 'bold', borderRight: '1px solid #e0e0e0' }}>
                  {hour === 0 ? '12 AM' : hour < 12 ? `${hour} AM` : hour === 12 ? '12 PM' : `${hour - 12} PM`}
                </div>
                <div style={{ padding: '10px', borderBottom: '1px solid #e0e0e0', minHeight: '40px', display: 'flex', alignItems: 'center' }}>
                  {hourlyMap[hour].length > 0 ? (
                    <div>
                      {hourlyMap[hour].map((worker, idx) => (
                        <div key={idx} style={{ background: '#4CAF50', color: 'white', padding: '4px 8px', borderRadius: '4px', fontSize: '0.9em', marginBottom: idx < hourlyMap[hour].length - 1 ? '4px' : '0' }}>
                          {worker}
                        </div>
                      ))}
                    </div>
                  ) : (
                    <span style={{ color: '#999' }}>No workers</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (selectedSchedule) {
    const scheduleStart = new Date(selectedSchedule.startDate);
    const scheduleEnd = new Date(selectedSchedule.endDate);
    const daysInSchedule = [];
    
    for (let d = new Date(scheduleStart); d <= scheduleEnd; d.setDate(d.getDate() + 1)) {
      daysInSchedule.push(new Date(d));
    }

    return (
      <div className="view-schedules-container">
        <button onClick={() => setSelectedSchedule(null)} style={{ marginBottom: '20px' }}>
          ← Back to Schedules
        </button>
        <h1>{selectedSchedule.type.charAt(0).toUpperCase() + selectedSchedule.type.slice(1)} Schedule - {formatDate(selectedSchedule.startDate)} to {formatDate(selectedSchedule.endDate)}</h1>
        
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))', gap: '10px', marginTop: '20px' }}>
          {daysInSchedule.map((day, idx) => (
            <button
              key={idx}
              onClick={() => setSelectedDay(day)}
              style={{
                padding: '15px',
                background: '#f0f0f0',
                border: '1px solid #ddd',
                borderRadius: '8px',
                cursor: 'pointer',
                textAlign: 'center',
                fontSize: '0.95em',
                transition: 'all 0.2s'
              }}
              onMouseEnter={(e) => e.target.style.background = '#e0e0e0'}
              onMouseLeave={(e) => e.target.style.background = '#f0f0f0'}
            >
              <div style={{ fontWeight: 'bold' }}>{day.toLocaleDateString('en-US', { weekday: 'short' })}</div>
              <div>{day.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</div>
            </button>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="view-schedules-container">
      <h1>View Schedules</h1>
      
      {schedules.length === 0 ? (
        <div className="no-schedules">
          <p>No schedules found. Create your first schedule to get started!</p>
        </div>
      ) : (
        <div className="schedules-grid">
          {schedules.map((schedule) => (
            <div 
              key={schedule._id} 
              className="schedule-card"
              onClick={() => setSelectedSchedule(schedule)}
              style={{ cursor: 'pointer' }}
            >
              <div className="schedule-header">
                <h3>{schedule.type.charAt(0).toUpperCase() + schedule.type.slice(1)} Schedule</h3>
                <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                  <span className={`schedule-type ${schedule.autoGenerated ? 'auto-generated' : 'manual'}`}>
                    {schedule.autoGenerated ? 'Auto-Generated' : 'Manual'}
                  </span>
                  <button 
                    onClick={(e) => {
                      e.stopPropagation();
                      deleteSchedule(schedule._id);
                    }}
                    style={{ 
                      padding: '4px 12px', 
                      background: '#dc2626', 
                      color: 'white', 
                      border: 'none', 
                      borderRadius: '6px', 
                      cursor: 'pointer',
                      fontSize: '0.85rem'
                    }}
                  >
                    Delete
                  </button>
                </div>
              </div>
              
              <div className="schedule-dates">
                <p><strong>Start:</strong> {formatDate(schedule.startDate)}</p>
                <p><strong>End:</strong> {formatDate(schedule.endDate)}</p>
              </div>

              {schedule.holidaysOff && schedule.holidaysOff.length > 0 && (
                <div className="holidays-off">
                  <h4>Holidays Off:</h4>
                  <ul>
                    {schedule.holidaysOff.map((holiday, index) => (
                      <li key={index}>{formatDate(holiday)}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="shifts-section">
                <h4>Shifts ({schedule.shifts.length})</h4>
                {schedule.shifts.length === 0 ? (
                  <p className="no-shifts">No shifts assigned to this schedule</p>
                ) : (
                  <div className="shifts-list">
                    {schedule.shifts.map((shift) => (
                      <div key={shift._id} className="shift-item">
                        <div className="shift-header">
                          <div className="shift-date">
                            {formatShiftDate(shift.startTime)}
                          </div>
                          <div className="shift-time">
                            {formatTime(shift.startTime)} - {formatTime(shift.endTime)}
                          </div>
                        </div>
                        <div className="shift-workers">
                          {shift.worker && shift.worker.length > 0 ? (
                            <div>
                              <strong>Workers:</strong>
                              <ul>
                                {shift.worker.map((worker) => (
                                  <li key={worker._id}>
                                    {worker.name || worker.email || 'Unknown Worker'}
                                  </li>
                                ))}
                              </ul>
                            </div>
                          ) : (
                            <span className="no-workers">No workers assigned</span>
                          )}
                        </div>
                        {shift.notes && (
                          <div className="shift-notes">
                            <strong>Notes:</strong> {shift.notes}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default ViewSchedules;
