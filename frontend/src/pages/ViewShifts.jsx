import { useState, useEffect } from 'react';
import '../css/ViewSchedules.css';

function ViewShifts() {
  const [users, setUsers] = useState([]);
  const [selectedUser, setSelectedUser] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchUsers();
  }, []);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await fetch('http://localhost:5002/api/users');
      const data = await response.json();
      
      if (data.success) {
        setUsers(data.data || []);
      } else {
        setError(data.message || 'Failed to fetch users');
      }
    } catch (err) {
      setError('Error fetching users: ' + err.message);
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

  if (loading && users.length === 0) {
    return (
      <div className="view-schedules-container">
        <h1>View User Shifts</h1>
        <div className="loading">Loading users...</div>
      </div>
    );
  }

  if (error && !selectedUser) {
    return (
      <div className="view-schedules-container">
        <h1>View User Shifts</h1>
        <div className="error">{error}</div>
        <button onClick={fetchUsers} className="retry-btn">Retry</button>
      </div>
    );
  }

  if (selectedUser) {
    const userShifts = selectedUser.shifts || [];

    const deleteShift = async (shiftId) => {
      try {
        const response = await fetch(`http://localhost:5002/api/shifts/${shiftId}`, {
          method: 'DELETE',
          headers: { 'Content-Type': 'application/json' },
        });

        const data = await response.json();
        if (data.success) {
          // Update the selected user's shifts
          setSelectedUser({
            ...selectedUser,
            shifts: selectedUser.shifts.filter(s => s._id !== shiftId)
          });
        } else {
          alert('Error deleting shift: ' + (data.message || 'Unknown error'));
        }
      } catch (err) {
        alert('Error deleting shift: ' + err.message);
      }
    };

    return (
      <div className="view-schedules-container">
        <button onClick={() => setSelectedUser(null)} style={{ marginBottom: '20px' }}>
          ← Back to Users
        </button>
        <h1>{selectedUser.name}'s Shifts</h1>
        
        <div style={{ marginTop: '20px' }}>
          {userShifts.length === 0 ? (
            <div className="no-schedules">
              <p>No shifts assigned to this user.</p>
            </div>
          ) : (
            <div style={{ display: 'grid', gap: '15px' }}>
              {userShifts.map((shift) => (
                <div key={shift._id} style={{ 
                  background: 'white', 
                  border: '1px solid #e0e0e0',
                  borderRadius: '8px',
                  padding: '15px',
                  boxShadow: '0 2px 4px rgba(0,0,0,0.05)'
                }}>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 100px', gap: '20px', alignItems: 'start' }}>
                    <div>
                      <div style={{ fontSize: '0.9em', color: '#666', marginBottom: '4px' }}>Date</div>
                      <div style={{ fontWeight: 'bold', fontSize: '1.1em' }}>
                        {shift.startTime ? formatShiftDate(shift.startTime) : 'Invalid Date'}
                      </div>
                    </div>
                    
                    <div>
                      <div style={{ fontSize: '0.9em', color: '#666', marginBottom: '4px' }}>Time</div>
                      <div style={{ fontWeight: 'bold', fontSize: '1.1em' }}>
                        {shift.startTime && shift.endTime ? `${formatTime(shift.startTime)} - ${formatTime(shift.endTime)}` : 'Invalid Date'}
                      </div>
                    </div>

                    <button
                      onClick={() => deleteShift(shift._id)}
                      style={{
                        padding: '8px 12px',
                        background: '#dc2626',
                        color: 'white',
                        border: 'none',
                        borderRadius: '6px',
                        cursor: 'pointer',
                        fontSize: '0.85rem',
                        height: 'fit-content'
                      }}
                    >
                      Delete
                    </button>

                    {shift.notes && (
                      <div style={{ gridColumn: '1 / -1' }}>
                        <div style={{ fontSize: '0.9em', color: '#666', marginBottom: '4px' }}>Notes</div>
                        <div style={{ fontSize: '0.95em' }}>{shift.notes}</div>
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="view-schedules-container">
      <h1>View User Shifts</h1>
      
      <div style={{ maxWidth: '500px', margin: '30px auto' }}>
        <label style={{ display: 'block', marginBottom: '10px', fontWeight: 'bold' }}>
          Select a User:
        </label>
        <div style={{ display: 'grid', gap: '10px' }}>
          {users.map((user) => (
            <button
              key={user._id}
              onClick={() => setSelectedUser(user)}
              style={{
                padding: '15px',
                background: '#f9fafb',
                border: '1px solid #e5e7eb',
                borderRadius: '8px',
                cursor: 'pointer',
                textAlign: 'left',
                transition: 'all 0.2s',
                fontSize: '1em'
              }}
              onMouseEnter={(e) => {
                e.target.style.background = '#f3f4f6';
                e.target.style.borderColor = '#d1d5db';
              }}
              onMouseLeave={(e) => {
                e.target.style.background = '#f9fafb';
                e.target.style.borderColor = '#e5e7eb';
              }}
            >
              <div style={{ fontWeight: 'bold' }}>
                {user.userId ? `${user.userId}` : 'No ID'} - {user.name}
              </div>
              <div style={{ fontSize: '0.85em', color: '#666', marginTop: '4px' }}>
                {user.email}
              </div>
              <div style={{ fontSize: '0.8em', color: '#999', marginTop: '4px' }}>
                {user.shifts?.length || 0} shifts
              </div>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export default ViewShifts;
