import { useState } from 'react';
import { api } from '../api/client.js';

const FIXTURES = [
  { service: 'payments', title: 'High latency', severity: 'high' },
  { service: 'payments', title: 'Checkout errors', severity: 'critical' },
  { service: 'search', title: 'Index lag', severity: 'medium' },
  { service: 'auth', title: 'Login failures spiking', severity: 'critical' },
  { service: 'email', title: 'Queue backlog', severity: 'low' },
];

export default function SimulateAlertButton({ onSent }) {
  const [sending, setSending] = useState(false);
  const [error, setError] = useState(null);

  async function simulate() {
    const alert = FIXTURES[Math.floor(Math.random() * FIXTURES.length)];
    setSending(true);
    setError(null);
    try {
      await api.post('/api/alerts', { ...alert, source: 'simulator' });
      onSent();
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  }

  return (
    <span>
      <button onClick={simulate} disabled={sending}>
        {sending ? 'Sending…' : 'Simulate alert'}
      </button>
      {error && <span className="inline-error"> {error}</span>}
    </span>
  );
}
