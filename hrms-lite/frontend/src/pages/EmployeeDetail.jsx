import React, { useEffect, useState, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { employeeAPI, attendanceAPI } from '../utils/api';

const today = new Date().toISOString().split('T')[0];

export default function EmployeeDetail() {
  const { id } = useParams();
  const [employee, setEmployee] = useState(null);
  const [attendance, setAttendance] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Filters
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  // Mark attendance
  const [showMark, setShowMark] = useState(false);
  const [markDate, setMarkDate] = useState(today);
  const [markStatus, setMarkStatus] = useState('Present');
  const [marking, setMarking] = useState(false);
  const [markError, setMarkError] = useState(null);
  const [toast, setToast] = useState(null);

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  const fetchData = useCallback(() => {
    setLoading(true);
    employeeAPI.getAttendance(id, {
      start_date: startDate, end_date: endDate, status: statusFilter
    })
      .then(res => {
        const d = res.data.data;
        setEmployee(d.employee);
        setAttendance(d.attendance || []);
      })
      .catch(err => setError(err.displayMessage || 'Failed to load employee data'))
      .finally(() => setLoading(false));
  }, [id, startDate, endDate, statusFilter]);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleMark = async (e) => {
    e.preventDefault();
    setMarking(true);
    setMarkError(null);
    try {
      await attendanceAPI.create({ employee: parseInt(id), date: markDate, status: markStatus });
      setShowMark(false);
      fetchData();
      showToast(`Attendance marked as ${markStatus} for ${markDate}`);
    } catch (err) {
      const fieldMsg = err.response?.data?.error?.fields?.non_field_errors?.[0]
        || err.response?.data?.error?.fields?.[0]
        || err.displayMessage;
      setMarkError(fieldMsg || 'Failed to mark attendance');
    } finally {
      setMarking(false);
    }
  };

  const handleDelete = async (attId) => {
    try {
      await attendanceAPI.delete(attId);
      fetchData();
      showToast('Attendance record deleted.');
    } catch (err) {
      showToast(err.displayMessage || 'Failed to delete', 'error');
    }
  };

  const initials = (name) => name?.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase() || '?';

  if (loading) return <div className="page"><div className="loading-wrap"><div className="spinner" /></div></div>;
  if (error) return <div className="page"><div className="error-banner">⚠ {error}</div></div>;
  if (!employee) return null;

  const presentCount = attendance.filter(a => a.status === 'Present').length;
  const absentCount = attendance.filter(a => a.status === 'Absent').length;

  return (
    <div className="page">
      {toast && (
        <div style={{
          position: 'fixed', bottom: 24, right: 24, zIndex: 999,
          background: toast.type === 'error' ? 'var(--red-dim)' : 'var(--green-dim)',
          border: `1px solid ${toast.type === 'error' ? 'rgba(248,113,113,0.3)' : 'rgba(52,211,153,0.3)'}`,
          color: toast.type === 'error' ? 'var(--red)' : 'var(--green)',
          borderRadius: 'var(--radius-sm)',
          padding: '10px 18px', fontSize: 13.5, fontWeight: 600,
          boxShadow: 'var(--shadow)', animation: 'fadeSlide 0.2s ease',
        }}>{toast.msg}</div>
      )}

      {/* Header */}
      <div className="page-header">
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <Link to="/employees" className="btn btn-ghost btn-sm btn-icon" title="Back">←</Link>
          <div className="avatar" style={{ width: 44, height: 44, fontSize: 16 }}>{initials(employee.full_name)}</div>
          <div>
            <div className="page-title">{employee.full_name}</div>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginTop: 3 }}>
              <span className="text-mono">{employee.employee_id}</span>
              <span style={{ color: 'var(--text-3)' }}>·</span>
              <span className="badge badge-dept">{employee.department}</span>
              <span style={{ color: 'var(--text-3)' }}>·</span>
              <span style={{ fontSize: 12.5, color: 'var(--text-3)' }}>{employee.email}</span>
            </div>
          </div>
        </div>
        <button className="btn btn-primary" onClick={() => { setShowMark(true); setMarkError(null); setMarkDate(today); setMarkStatus('Present'); }}>
          <PlusIcon /> Mark Attendance
        </button>
      </div>

      {/* Stats row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 14, marginBottom: 24 }}>
        <MiniStat label="Total Records" value={employee.total_records} color="var(--accent)" />
        <MiniStat label="Present Days" value={employee.present_days} color="var(--green)" />
        <MiniStat label="Absent Days" value={employee.total_records - employee.present_days} color="var(--red)" />
      </div>

      {/* Filters */}
      <div className="toolbar" style={{ marginBottom: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <label style={{ fontSize: 12, color: 'var(--text-3)', textTransform: 'none', letterSpacing: 0 }}>From</label>
          <input type="date" value={startDate} onChange={e => setStartDate(e.target.value)} style={{ width: 'auto' }} />
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <label style={{ fontSize: 12, color: 'var(--text-3)', textTransform: 'none', letterSpacing: 0 }}>To</label>
          <input type="date" value={endDate} onChange={e => setEndDate(e.target.value)} style={{ width: 'auto' }} />
        </div>
        <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} style={{ width: 'auto', minWidth: 130 }}>
          <option value="">All Statuses</option>
          <option value="Present">Present</option>
          <option value="Absent">Absent</option>
        </select>
        {(startDate || endDate || statusFilter) && (
          <button className="btn btn-ghost btn-sm" onClick={() => { setStartDate(''); setEndDate(''); setStatusFilter(''); }}>
            Clear Filters
          </button>
        )}
      </div>

      {/* Attendance Table */}
      {attendance.length === 0 ? (
        <div className="table-wrap">
          <div className="empty-state">
            <div className="empty-icon"><CalIcon /></div>
            <div className="empty-title">No attendance records</div>
            <div className="empty-sub">
              {startDate || endDate || statusFilter
                ? 'No records match your filters'
                : 'Mark attendance to start tracking'}
            </div>
          </div>
        </div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>Date</th>
                <th>Day</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {attendance.map((rec, i) => (
                <tr key={rec.id}>
                  <td style={{ color: 'var(--text-3)', fontFamily: 'var(--mono)', fontSize: 12 }}>{i + 1}</td>
                  <td><span className="text-mono">{rec.date}</span></td>
                  <td style={{ color: 'var(--text-2)', fontSize: 12.5 }}>
                    {new Date(rec.date + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'long' })}
                  </td>
                  <td>
                    <span className={`badge ${rec.status === 'Present' ? 'badge-present' : 'badge-absent'}`}>
                      {rec.status === 'Present' ? '✓' : '✗'} {rec.status}
                    </span>
                  </td>
                  <td>
                    <button className="btn btn-danger btn-sm" onClick={() => handleDelete(rec.id)}>Remove</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <div style={{ padding: '12px 16px', borderTop: '1px solid var(--border)', display: 'flex', gap: 16 }}>
            <span style={{ fontSize: 12.5, color: 'var(--green)' }}>✓ Present: {presentCount}</span>
            <span style={{ fontSize: 12.5, color: 'var(--red)' }}>✗ Absent: {absentCount}</span>
            <span style={{ fontSize: 12.5, color: 'var(--text-3)' }}>
              Attendance rate: {attendance.length ? Math.round((presentCount / attendance.length) * 100) : 0}%
            </span>
          </div>
        </div>
      )}

      {/* Mark Attendance Modal */}
      {showMark && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setShowMark(false)}>
          <div className="modal" style={{ maxWidth: 400 }}>
            <div className="modal-header">
              <div className="modal-title">Mark Attendance</div>
              <button className="btn btn-ghost btn-icon" onClick={() => setShowMark(false)}><CloseIcon /></button>
            </div>
            <form onSubmit={handleMark}>
              <div className="modal-body">
                {markError && <div className="error-banner">⚠ {markError}</div>}
                <div className="form-grid" style={{ gridTemplateColumns: '1fr' }}>
                  <div className="form-group">
                    <label>Employee</label>
                    <input value={`${employee.full_name} (${employee.employee_id})`} disabled style={{ opacity: 0.6 }} />
                  </div>
                  <div className="form-group">
                    <label>Date *</label>
                    <input type="date" value={markDate} onChange={e => setMarkDate(e.target.value)} max={today} required />
                  </div>
                  <div className="form-group">
                    <label>Status *</label>
                    <select value={markStatus} onChange={e => setMarkStatus(e.target.value)}>
                      <option value="Present">Present</option>
                      <option value="Absent">Absent</option>
                    </select>
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-ghost" onClick={() => setShowMark(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={marking}>
                  {marking ? 'Saving…' : 'Mark Attendance'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

function MiniStat({ label, value, color }) {
  return (
    <div className="card" style={{ padding: '16px 18px' }}>
      <div style={{ fontSize: 22, fontWeight: 700, color, letterSpacing: -0.5 }}>{value}</div>
      <div style={{ fontSize: 12, color: 'var(--text-3)', marginTop: 2 }}>{label}</div>
    </div>
  );
}

function PlusIcon() {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" width="15" height="15"><path d="M12 5v14M5 12h14" /></svg>;
}
function CloseIcon() {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16"><path d="M18 6L6 18M6 6l12 12" /></svg>;
}
function CalIcon() {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" width="24" height="24"><rect x="3" y="4" width="18" height="18" rx="2" /><path d="M16 2v4M8 2v4M3 10h18" /></svg>;
}
