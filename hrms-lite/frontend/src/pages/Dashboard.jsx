import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { dashboardAPI } from '../utils/api';

export default function Dashboard() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    dashboardAPI.summary()
      .then(res => setData(res.data.data))
      .catch(err => setError(err.displayMessage || 'Failed to load dashboard'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return (
    <div className="page">
      <div className="loading-wrap">
        <div className="spinner" />
        <span style={{ color: 'var(--text-3)', fontSize: 13 }}>Loading dashboard…</span>
      </div>
    </div>
  );

  if (error) return (
    <div className="page">
      <div className="error-banner">⚠ {error}</div>
    </div>
  );

  const today = data?.today || {};
  const trend = data?.attendance_trend || [];
  const depts = data?.departments || {};
  const maxPresent = Math.max(...trend.map(d => d.present), 1);

  return (
    <div className="page">
      <div className="page-header">
        <div>
          <div className="page-title">Dashboard</div>
          <div className="page-sub">Welcome back, Admin · {fmtDate(today.date)}</div>
        </div>
        <div style={{ display: 'flex', gap: 10 }}>
          <Link to="/employees" className="btn btn-ghost btn-sm">View Employees</Link>
          <Link to="/attendance" className="btn btn-primary btn-sm">Mark Attendance</Link>
        </div>
      </div>

      {/* Stat Cards */}
      <div className="stat-grid">
        <StatCard
          icon={<UsersIcon />}
          value={data.total_employees}
          label="Total Employees"
          color="var(--accent)"
          bg="var(--accent-dim)"
        />
        <StatCard
          icon={<CheckIcon />}
          value={today.present}
          label="Present Today"
          color="var(--green)"
          bg="var(--green-dim)"
        />
        <StatCard
          icon={<XIcon />}
          value={today.absent}
          label="Absent Today"
          color="var(--red)"
          bg="var(--red-dim)"
        />
        <StatCard
          icon={<ClockIcon />}
          value={today.unmarked}
          label="Not Marked"
          color="var(--amber)"
          bg="var(--amber-dim)"
        />
      </div>

      {/* Charts Row */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 24 }}>
        {/* Attendance Trend */}
        <div className="card">
          <div className="card-title">7-Day Attendance Trend</div>
          <div className="mini-chart">
            {trend.map((d, i) => {
              const pct = (d.present / maxPresent) * 100;
              const dayLabel = new Date(d.date + 'T00:00:00').toLocaleDateString('en', { weekday: 'short' });
              return (
                <div key={i} className="chart-bar-wrap">
                  <div className="chart-bar-track">
                    <div
                      className="chart-bar"
                      style={{
                        height: `${Math.max(pct, 4)}%`,
                        background: d.present > 0
                          ? `linear-gradient(180deg, var(--accent-light), var(--accent))`
                          : 'var(--border)',
                      }}
                    />
                  </div>
                  <div className="chart-label">{dayLabel}</div>
                  <div style={{ fontSize: 9, color: 'var(--text-2)', fontFamily: 'var(--mono)' }}>{d.present}</div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Departments */}
        <div className="card">
          <div className="card-title">By Department</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {Object.entries(depts).slice(0, 5).map(([dept, count]) => (
              <div key={dept} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <div style={{ fontSize: 12.5, color: 'var(--text-2)', width: 90, flexShrink: 0 }}>{dept}</div>
                <div style={{ flex: 1, height: 6, background: 'var(--surface-2)', borderRadius: 3, overflow: 'hidden' }}>
                  <div style={{
                    width: `${(count / data.total_employees) * 100}%`,
                    height: '100%',
                    background: 'var(--accent)',
                    borderRadius: 3,
                    transition: 'width 0.5s ease',
                  }} />
                </div>
                <div style={{ fontSize: 12, color: 'var(--text-3)', fontFamily: 'var(--mono)', width: 18, textAlign: 'right' }}>{count}</div>
              </div>
            ))}
            {Object.keys(depts).length === 0 && (
              <div style={{ color: 'var(--text-3)', fontSize: 13 }}>No employees yet</div>
            )}
          </div>
        </div>
      </div>

      {/* Today Summary */}
      <div className="card">
        <div className="card-title">Today's Summary — {fmtDate(today.date)}</div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16 }}>
          <SummaryItem label="Marked" value={today.marked} total={data.total_employees} color="var(--accent)" />
          <SummaryItem label="Present" value={today.present} total={today.marked || 1} color="var(--green)" />
          <SummaryItem label="Absent" value={today.absent} total={today.marked || 1} color="var(--red)" />
        </div>
      </div>
    </div>
  );
}

function StatCard({ icon, value, label, color, bg }) {
  return (
    <div className="stat-card" style={{ '--stat-color': color, '--stat-bg': bg }}>
      <div className="stat-icon">{icon}</div>
      <div className="stat-value">{value ?? '—'}</div>
      <div className="stat-label">{label}</div>
    </div>
  );
}

function SummaryItem({ label, value, total, color }) {
  const pct = total ? Math.round((value / total) * 100) : 0;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span style={{ fontSize: 12, color: 'var(--text-3)', fontWeight: 600 }}>{label}</span>
        <span style={{ fontSize: 18, fontWeight: 700, color }}>{value}</span>
      </div>
      <div style={{ height: 5, background: 'var(--surface-2)', borderRadius: 3, overflow: 'hidden' }}>
        <div style={{ width: `${pct}%`, height: '100%', background: color, borderRadius: 3, transition: 'width 0.5s ease' }} />
      </div>
      <div style={{ fontSize: 11, color: 'var(--text-3)' }}>{pct}%</div>
    </div>
  );
}

function fmtDate(d) {
  if (!d) return '';
  return new Date(d + 'T00:00:00').toLocaleDateString('en-US', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
}

function UsersIcon() {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" width="18" height="18"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" /><circle cx="9" cy="7" r="4" /><path d="M23 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" /></svg>;
}
function CheckIcon() {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="18" height="18"><path d="M20 6L9 17l-5-5" /></svg>;
}
function XIcon() {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" width="18" height="18"><path d="M18 6L6 18M6 6l12 12" /></svg>;
}
function ClockIcon() {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" width="18" height="18"><circle cx="12" cy="12" r="10" /><path d="M12 6v6l4 2" /></svg>;
}
