import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { attendanceAPI, employeeAPI } from '../utils/api';

const today = new Date().toISOString().split('T')[0];

export default function AttendancePage() {
  const [records, setRecords] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Filters
  const [dateFilter, setDateFilter] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [empFilter, setEmpFilter] = useState('');

  // Mark modal
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ employee: '', date: today, status: 'Present' });
  const [formErrors, setFormErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);
  const [toast, setToast] = useState(null);

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  useEffect(() => {
    employeeAPI.list()
      .then(res => setEmployees(res.data.data || []))
      .catch(() => {});
  }, []);

  const fetchRecords = useCallback(() => {
    setLoading(true);
    attendanceAPI.list({
      date: dateFilter,
      start_date: startDate,
      end_date: endDate,
      status: statusFilter,
      employee: empFilter,
    })
      .then(res => setRecords(res.data.data || []))
      .catch(err => setError(err.displayMessage || 'Failed to load records'))
      .finally(() => setLoading(false));
  }, [dateFilter, startDate, endDate, statusFilter, empFilter]);

  useEffect(() => { fetchRecords(); }, [fetchRecords]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!form.employee) errs.employee = 'Required';
    if (!form.date) errs.date = 'Required';
    if (!form.status) errs.status = 'Required';
    if (Object.keys(errs).length) { setFormErrors(errs); return; }

    setSubmitting(true);
    setSubmitError(null);
    try {
      await attendanceAPI.create({ ...form, employee: parseInt(form.employee) });
      setShowModal(false);
      setForm({ employee: '', date: today, status: 'Present' });
      setFormErrors({});
      fetchRecords();
      showToast('Attendance marked successfully!');
    } catch (err) {
      const fieldErrors = err.response?.data?.error?.fields;
      if (fieldErrors?.non_field_errors) {
        setSubmitError(fieldErrors.non_field_errors[0]);
      } else if (fieldErrors) {
        const mapped = {};
        Object.entries(fieldErrors).forEach(([k, v]) => {
          mapped[k] = Array.isArray(v) ? v[0] : v;
        });
        setFormErrors(mapped);
      } else {
        setSubmitError(err.displayMessage || 'Failed to mark attendance');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await attendanceAPI.delete(id);
      fetchRecords();
      showToast('Record removed.');
    } catch (err) {
      showToast(err.displayMessage || 'Failed to delete', 'error');
    }
  };

  const clearFilters = () => {
    setDateFilter(''); setStartDate(''); setEndDate('');
    setStatusFilter(''); setEmpFilter('');
  };

  const hasFilters = dateFilter || startDate || endDate || statusFilter || empFilter;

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

      <div className="page-header">
        <div>
          <div className="page-title">Attendance</div>
          <div className="page-sub">{records.length} record{records.length !== 1 ? 's' : ''}</div>
        </div>
        <button
          className="btn btn-primary"
          onClick={() => { setShowModal(true); setSubmitError(null); setFormErrors({}); }}
          disabled={employees.length === 0}
          title={employees.length === 0 ? 'Add employees first' : ''}
        >
          <PlusIcon /> Mark Attendance
        </button>
      </div>

      {/* Filters */}
      <div style={{ marginBottom: 20 }}>
        <div className="toolbar" style={{ flexWrap: 'wrap' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <label style={{ fontSize: 12, color: 'var(--text-3)', textTransform: 'none', letterSpacing: 0, whiteSpace: 'nowrap' }}>Date</label>
            <input type="date" value={dateFilter} onChange={e => { setDateFilter(e.target.value); if (e.target.value) { setStartDate(''); setEndDate(''); } }} style={{ width: 'auto' }} />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <label style={{ fontSize: 12, color: 'var(--text-3)', textTransform: 'none', letterSpacing: 0 }}>From</label>
            <input type="date" value={startDate} onChange={e => { setStartDate(e.target.value); if (e.target.value) setDateFilter(''); }} style={{ width: 'auto' }} />
            <label style={{ fontSize: 12, color: 'var(--text-3)', textTransform: 'none', letterSpacing: 0 }}>To</label>
            <input type="date" value={endDate} onChange={e => { setEndDate(e.target.value); if (e.target.value) setDateFilter(''); }} style={{ width: 'auto' }} />
          </div>
          <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} style={{ width: 'auto', minWidth: 130 }}>
            <option value="">All Statuses</option>
            <option value="Present">Present</option>
            <option value="Absent">Absent</option>
          </select>
          <select value={empFilter} onChange={e => setEmpFilter(e.target.value)} style={{ width: 'auto', minWidth: 180 }}>
            <option value="">All Employees</option>
            {employees.map(e => <option key={e.id} value={e.id}>{e.full_name}</option>)}
          </select>
          {hasFilters && (
            <button className="btn btn-ghost btn-sm" onClick={clearFilters}>Clear All</button>
          )}
        </div>
      </div>

      {/* Table */}
      {loading ? (
        <div className="loading-wrap"><div className="spinner" /></div>
      ) : error ? (
        <div className="error-banner">⚠ {error}</div>
      ) : records.length === 0 ? (
        <div className="table-wrap">
          <div className="empty-state">
            <div className="empty-icon"><CalIcon /></div>
            <div className="empty-title">No attendance records</div>
            <div className="empty-sub">
              {hasFilters ? 'No records match your filters' : 'Mark attendance for employees to see records here'}
            </div>
          </div>
        </div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Employee</th>
                <th>Employee ID</th>
                <th>Department</th>
                <th>Date</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {records.map(rec => (
                <tr key={rec.id}>
                  <td>
                    <Link
                      to={`/employees/${rec.employee}`}
                      style={{ color: 'var(--text-1)', fontWeight: 600, textDecoration: 'none' }}
                      className="hover-link"
                    >
                      {rec.employee_name}
                    </Link>
                  </td>
                  <td><span className="text-mono">{rec.employee_id}</span></td>
                  <td><span className="badge badge-dept">{rec.department}</span></td>
                  <td>
                    <span className="text-mono">{rec.date}</span>
                    <span style={{ fontSize: 11.5, color: 'var(--text-3)', marginLeft: 6 }}>
                      {new Date(rec.date + 'T00:00:00').toLocaleDateString('en', { weekday: 'short' })}
                    </span>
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
          <div style={{ padding: '10px 16px', borderTop: '1px solid var(--border)', display: 'flex', gap: 16, fontSize: 12.5 }}>
            <span style={{ color: 'var(--green)' }}>
              ✓ Present: {records.filter(r => r.status === 'Present').length}
            </span>
            <span style={{ color: 'var(--red)' }}>
              ✗ Absent: {records.filter(r => r.status === 'Absent').length}
            </span>
          </div>
        </div>
      )}

      {/* Mark Attendance Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setShowModal(false)}>
          <div className="modal" style={{ maxWidth: 440 }}>
            <div className="modal-header">
              <div className="modal-title">Mark Attendance</div>
              <button className="btn btn-ghost btn-icon" onClick={() => setShowModal(false)}><CloseIcon /></button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                {submitError && <div className="error-banner">⚠ {submitError}</div>}
                <div className="form-grid" style={{ gridTemplateColumns: '1fr' }}>
                  <div className="form-group">
                    <label>Employee *</label>
                    <select value={form.employee} onChange={e => { setForm(f => ({ ...f, employee: e.target.value })); setFormErrors(fe => ({ ...fe, employee: null })); }}>
                      <option value="">Select employee</option>
                      {employees.map(emp => (
                        <option key={emp.id} value={emp.id}>{emp.full_name} ({emp.employee_id})</option>
                      ))}
                    </select>
                    {formErrors.employee && <div className="field-error">{formErrors.employee}</div>}
                  </div>
                  <div className="form-group">
                    <label>Date *</label>
                    <input
                      type="date"
                      value={form.date}
                      onChange={e => setForm(f => ({ ...f, date: e.target.value }))}
                      max={today}
                    />
                    {formErrors.date && <div className="field-error">{formErrors.date}</div>}
                  </div>
                  <div className="form-group">
                    <label>Status *</label>
                    <select value={form.status} onChange={e => setForm(f => ({ ...f, status: e.target.value }))}>
                      <option value="Present">Present</option>
                      <option value="Absent">Absent</option>
                    </select>
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-ghost" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Saving…' : 'Mark Attendance'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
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
