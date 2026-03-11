import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { employeeAPI } from '../utils/api';

const DEPARTMENTS = [
  'Engineering', 'Design', 'Product', 'Marketing',
  'Sales', 'HR', 'Finance', 'Operations', 'Legal', 'Other'
];

const INITIAL_FORM = { employee_id: '', full_name: '', email: '', department: '' };

export default function Employees() {
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState(INITIAL_FORM);
  const [formErrors, setFormErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [toast, setToast] = useState(null);

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3000);
  };

  const fetchEmployees = useCallback(() => {
    setLoading(true);
    employeeAPI.list({ search, department: deptFilter })
      .then(res => setEmployees(res.data.data || []))
      .catch(err => setError(err.displayMessage || 'Failed to load employees'))
      .finally(() => setLoading(false));
  }, [search, deptFilter]);

  useEffect(() => { fetchEmployees(); }, [fetchEmployees]);

  const handleFormChange = (e) => {
    setForm(f => ({ ...f, [e.target.name]: e.target.value }));
    setFormErrors(fe => ({ ...fe, [e.target.name]: null }));
  };

  const validate = () => {
    const errs = {};
    if (!form.employee_id.trim()) errs.employee_id = 'Required';
    if (!form.full_name.trim()) errs.full_name = 'Required';
    if (!form.email.trim()) errs.email = 'Required';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) errs.email = 'Invalid email';
    if (!form.department) errs.department = 'Required';
    return errs;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const errs = validate();
    if (Object.keys(errs).length) { setFormErrors(errs); return; }

    setSubmitting(true);
    setSubmitError(null);
    try {
      await employeeAPI.create(form);
      setShowModal(false);
      setForm(INITIAL_FORM);
      setFormErrors({});
      fetchEmployees();
      showToast('Employee added successfully!');
    } catch (err) {
      const fieldErrors = err.response?.data?.error?.fields;
      if (fieldErrors) {
        const mapped = {};
        Object.entries(fieldErrors).forEach(([k, v]) => {
          mapped[k] = Array.isArray(v) ? v[0] : v;
        });
        setFormErrors(mapped);
      } else {
        setSubmitError(err.displayMessage || 'Failed to add employee');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await employeeAPI.delete(deleteTarget.id);
      setDeleteTarget(null);
      fetchEmployees();
      showToast(`${deleteTarget.full_name} deleted.`);
    } catch (err) {
      showToast(err.displayMessage || 'Delete failed', 'error');
    } finally {
      setDeleting(false);
    }
  };

  const initials = (name) => name.split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();

  return (
    <div className="page">
      {/* Toast */}
      {toast && (
        <div style={{
          position: 'fixed', bottom: 24, right: 24, zIndex: 999,
          background: toast.type === 'error' ? 'var(--red-dim)' : 'var(--green-dim)',
          border: `1px solid ${toast.type === 'error' ? 'rgba(248,113,113,0.3)' : 'rgba(52,211,153,0.3)'}`,
          color: toast.type === 'error' ? 'var(--red)' : 'var(--green)',
          borderRadius: 'var(--radius-sm)',
          padding: '10px 18px',
          fontSize: 13.5,
          fontWeight: 600,
          boxShadow: 'var(--shadow)',
          animation: 'fadeSlide 0.2s ease',
        }}>
          {toast.msg}
        </div>
      )}

      <div className="page-header">
        <div>
          <div className="page-title">Employees</div>
          <div className="page-sub">{employees.length} employee{employees.length !== 1 ? 's' : ''} found</div>
        </div>
        <button className="btn btn-primary" onClick={() => { setShowModal(true); setForm(INITIAL_FORM); setFormErrors({}); setSubmitError(null); }}>
          <PlusIcon /> Add Employee
        </button>
      </div>

      {/* Toolbar */}
      <div className="toolbar" style={{ marginBottom: 20 }}>
        <div className="search-wrap">
          <SearchIcon />
          <input
            type="text"
            placeholder="Search by name or ID…"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
        <select
          value={deptFilter}
          onChange={e => setDeptFilter(e.target.value)}
          style={{ width: 'auto', minWidth: 160 }}
        >
          <option value="">All Departments</option>
          {DEPARTMENTS.map(d => <option key={d} value={d}>{d}</option>)}
        </select>
      </div>

      {/* Table */}
      {loading ? (
        <div className="loading-wrap"><div className="spinner" /></div>
      ) : error ? (
        <div className="error-banner">⚠ {error}</div>
      ) : employees.length === 0 ? (
        <div className="table-wrap">
          <div className="empty-state">
            <div className="empty-icon"><UsersIcon /></div>
            <div className="empty-title">No employees found</div>
            <div className="empty-sub">{search || deptFilter ? 'Try adjusting your search or filter' : 'Add your first employee to get started'}</div>
          </div>
        </div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Employee</th>
                <th>Employee ID</th>
                <th>Email</th>
                <th>Department</th>
                <th>Present Days</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {employees.map(emp => (
                <tr key={emp.id}>
                  <td>
                    <div className="flex items-center gap-8">
                      <div className="avatar" style={{ fontSize: 12 }}>{initials(emp.full_name)}</div>
                      <span style={{ fontWeight: 600 }}>{emp.full_name}</span>
                    </div>
                  </td>
                  <td><span className="text-mono">{emp.employee_id}</span></td>
                  <td style={{ color: 'var(--text-2)' }}>{emp.email}</td>
                  <td><span className="badge badge-dept">{emp.department}</span></td>
                  <td>
                    <span style={{ fontFamily: 'var(--mono)', color: 'var(--green)', fontWeight: 600 }}>
                      {emp.present_days}
                    </span>
                    <span style={{ color: 'var(--text-3)', fontSize: 12 }}> / {emp.total_records}</span>
                  </td>
                  <td>
                    <div className="flex gap-8">
                      <Link to={`/employees/${emp.id}`} className="btn btn-ghost btn-sm">View</Link>
                      <button
                        className="btn btn-danger btn-sm"
                        onClick={() => setDeleteTarget(emp)}
                      >Delete</button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Add Modal */}
      {showModal && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setShowModal(false)}>
          <div className="modal">
            <div className="modal-header">
              <div className="modal-title">Add New Employee</div>
              <button className="btn btn-ghost btn-icon" onClick={() => setShowModal(false)}>
                <CloseIcon />
              </button>
            </div>
            <form onSubmit={handleSubmit}>
              <div className="modal-body">
                {submitError && <div className="error-banner">⚠ {submitError}</div>}
                <div className="form-grid">
                  <div className="form-group">
                    <label>Employee ID *</label>
                    <input
                      name="employee_id"
                      value={form.employee_id}
                      onChange={handleFormChange}
                      placeholder="e.g. EMP-001"
                    />
                    {formErrors.employee_id && <div className="field-error">{formErrors.employee_id}</div>}
                  </div>
                  <div className="form-group">
                    <label>Department *</label>
                    <select name="department" value={form.department} onChange={handleFormChange}>
                      <option value="">Select department</option>
                      {DEPARTMENTS.map(d => <option key={d} value={d}>{d}</option>)}
                    </select>
                    {formErrors.department && <div className="field-error">{formErrors.department}</div>}
                  </div>
                  <div className="form-group full">
                    <label>Full Name *</label>
                    <input
                      name="full_name"
                      value={form.full_name}
                      onChange={handleFormChange}
                      placeholder="e.g. Jane Smith"
                    />
                    {formErrors.full_name && <div className="field-error">{formErrors.full_name}</div>}
                  </div>
                  <div className="form-group full">
                    <label>Email Address *</label>
                    <input
                      name="email"
                      type="email"
                      value={form.email}
                      onChange={handleFormChange}
                      placeholder="e.g. jane@company.com"
                    />
                    {formErrors.email && <div className="field-error">{formErrors.email}</div>}
                  </div>
                </div>
              </div>
              <div className="modal-footer">
                <button type="button" className="btn btn-ghost" onClick={() => setShowModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? <><div className="spinner" style={{ width: 14, height: 14, borderWidth: 2 }} /> Saving…</> : 'Add Employee'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Delete Confirm */}
      {deleteTarget && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setDeleteTarget(null)}>
          <div className="modal" style={{ maxWidth: 400 }}>
            <div className="modal-header">
              <div className="modal-title">Delete Employee</div>
              <button className="btn btn-ghost btn-icon" onClick={() => setDeleteTarget(null)}><CloseIcon /></button>
            </div>
            <div className="modal-body">
              <p style={{ color: 'var(--text-2)', lineHeight: 1.6 }}>
                Are you sure you want to delete <strong style={{ color: 'var(--text-1)' }}>{deleteTarget.full_name}</strong>? This will also delete all their attendance records. This action cannot be undone.
              </p>
            </div>
            <div className="modal-footer">
              <button className="btn btn-ghost" onClick={() => setDeleteTarget(null)}>Cancel</button>
              <button className="btn btn-danger" onClick={handleDelete} disabled={deleting}>
                {deleting ? 'Deleting…' : 'Delete Employee'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function PlusIcon() {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" width="15" height="15"><path d="M12 5v14M5 12h14" /></svg>;
}
function SearchIcon() {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="15" height="15"><circle cx="11" cy="11" r="8" /><path d="M21 21l-4.35-4.35" /></svg>;
}
function CloseIcon() {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="16" height="16"><path d="M18 6L6 18M6 6l12 12" /></svg>;
}
function UsersIcon() {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" width="24" height="24"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /></svg>;
}
