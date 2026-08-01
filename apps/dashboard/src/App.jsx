import React, { useState, useEffect } from 'react';
import Login from './Login.jsx';
import './styles.css';

function App() {
  const [user, setUser] = useState(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [overview, setOverview] = useState(null);
  const [compartments, setCompartments] = useState([]);
  const [metrics, setMetrics] = useState([]);
  const [usage, setUsage] = useState([]);
  const [dashboardError, setDashboardError] = useState('');
  const [dashboardLoading, setDashboardLoading] = useState(false);

  useEffect(() => {
    const checkAuth = async () => {
      try {
        const response = await fetch('/api/auth/status', {
          credentials: 'include',
        });
        if (!response.ok) {
          setUser(null);
          return;
        }
        const data = await response.json();
        setUser(data.user || null);
      } catch (error) {
        console.error('Auth status error:', error);
        setUser(null);
      } finally {
        setAuthLoading(false);
      }
    };

    checkAuth();
  }, []);

  useEffect(() => {
    if (user) {
      loadDashboard();
    }
  }, [user]);

  const loadDashboard = async () => {
    setDashboardLoading(true);
    setDashboardError('');

    try {
      const [overviewRes, metricsRes, usageRes] = await Promise.all([
        fetch('/api/overview', { credentials: 'include' }),
        fetch('/api/metrics', { credentials: 'include' }),
        fetch('/api/usage', { credentials: 'include' }),
      ]);

      if (!overviewRes.ok || !metricsRes.ok || !usageRes.ok) {
        throw new Error('Failed to load dashboard data.');
      }

      const overviewData = await overviewRes.json();
      const metricsData = await metricsRes.json();
      const usageData = await usageRes.json();

      setOverview(overviewData);
      setCompartments(overviewData.compartments || []);
      setMetrics(metricsData.metrics || []);
      setUsage(usageData.usage || []);
    } catch (error) {
      console.error('Dashboard loading error:', error);
      setDashboardError('Unable to load executive dashboard data.');
    } finally {
      setDashboardLoading(false);
    }
  };

  const handleLogin = async (credentials) => {
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(credentials),
      });
      const data = await response.json();
      if (!response.ok) {
        return data.error || 'Unable to sign in.';
      }
      setUser(data.user);
      return null;
    } catch (error) {
      console.error('Login failure:', error);
      return 'Unable to sign in. Please try again.';
    }
  };

  const handleLogout = async () => {
    try {
      await fetch('/api/auth/logout', {
        method: 'POST',
        credentials: 'include',
      });
    } catch (error) {
      console.error('Logout failed:', error);
    }
    setUser(null);
    setOverview(null);
    setCompartments([]);
    setMetrics([]);
    setUsage([]);
  };

  if (authLoading) {
    return <div className="loading-screen">Checking authentication...</div>;
  }

  if (!user) {
    return <Login onLogin={handleLogin} />;
  }

  const totalCost = overview?.monthlyCost || (Array.isArray(usage) ? usage.reduce((sum, item) => sum + Number(item.cost || 0), 0) : 0);
  const metricCount = Array.isArray(metrics) ? metrics.length : 0;

  return (
    <div className="app-shell">
      <header className="dashboard-header">
        <div>
          <p className="eyebrow">Executive Hub</p>
          <h1>Welcome back, {user.name}</h1>
          <p className="dashboard-note">Secure executive dashboard access. Authenticated via local login or LinkedIn sign-in.</p>
        </div>
        <div>
          <button className="button outline logout-button" onClick={handleLogout}>Sign out</button>
        </div>
      </header>

      <section className="metrics-grid">
        <div className="metric-card">
          <h3>Verified User</h3>
          <p className="metric-value">{user.provider === 'linkedin' ? 'LinkedIn' : 'Local'}</p>
          <p className="metric-description">Authentication provider for this session.</p>
        </div>

        <div className="metric-card">
          <h3>Compartments</h3>
          <p className="metric-value">{compartments.length}</p>
          <p className="metric-description">Active OCI compartments in the current tenancy.</p>
        </div>

        <div className="metric-card">
          <h3>Performance Views</h3>
          <p className="metric-value">{metricCount}</p>
          <p className="metric-description">Live metric streams connected to OCI Monitoring.</p>
        </div>

        <div className="metric-card">
          <h3>Monthly Cost</h3>
          <p className="metric-value">{typeof totalCost === 'number' ? `$${totalCost.toLocaleString()}` : totalCost}</p>
          <p className="metric-description">Estimated spend for the current reporting window.</p>
        </div>
      </section>

      {dashboardLoading && <div className="dashboard-note">Loading data...</div>}
      {dashboardError && <div className="dashboard-note">{dashboardError}</div>}

      <section className="section">
        <h2>Infrastructure Operations</h2>
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Compartment</th>
                <th>CPU Utilization</th>
                <th>Memory Usage</th>
              </tr>
            </thead>
            <tbody>
              {compartments.map((compartment) => (
                <tr key={compartment.id}>
                  <td>{compartment.name}</td>
                  <td>{compartment.cpuUtilization || 'N/A'}</td>
                  <td>{compartment.memoryUsage || 'N/A'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

export default App;
