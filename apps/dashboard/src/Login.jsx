import React, { useState } from 'react';
import './styles.css';

function Login({ onLogin }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!email || !password) {
      setError('Enter email and password to continue.');
      return;
    }
    setError('');
    onLogin({ email, name: 'Executive User' });
  };

  return (
    <div className="login-shell">
      <div className="login-card">
        <div className="login-brand">Executive Hub</div>
        <p className="login-copy">Secure access for verified leadership and administrative users.</p>

        <form onSubmit={handleSubmit} className="login-form">
          <label htmlFor="email">Email</label>
          <input
            id="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@company.com"
          />

          <label htmlFor="password">Password</label>
          <input
            id="password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter your password"
          />

          {error && <div className="login-error">{error}</div>}

          <button type="submit" className="button primary">Sign in</button>
        </form>

        <div className="login-divider">OR</div>

        <button className="button outline" type="button" onClick={() => window.location.href = '/api/auth/linkedin'}>
          Sign in with LinkedIn
        </button>
      </div>
    </div>
  );
}

export default Login;
