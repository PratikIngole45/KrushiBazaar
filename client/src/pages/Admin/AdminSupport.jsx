import { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../../context/AuthContext';
import './AdminDashboard.css';

export default function AdminSupport() {
  const { user } = useAuth();
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchTickets = async () => {
      try {
        const token = JSON.parse(localStorage.getItem('krushibazaar_user'))?.token;
        const res = await axios.get(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/support`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setTickets(res.data);
      } catch (error) {
        console.error('Failed to fetch support tickets', error);
      } finally {
        setLoading(false);
      }
    };
    fetchTickets();
  }, []);

  const handleResolveTicket = async (ticketId) => {
    try {
      const token = JSON.parse(localStorage.getItem('krushibazaar_user'))?.token;
      const res = await axios.put(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/support/${ticketId}/resolve`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setTickets(tickets.map(t => t._id === ticketId ? res.data : t));
    } catch (error) {
      console.error('Failed to resolve ticket', error);
      alert('Failed to resolve ticket');
    }
  };

  if (loading) return <div className="spinner" style={{ margin: '40px auto' }}></div>;

  return (
    <div className="admin-dashboard animate-fade-in">
      <div className="page-header" style={{ marginBottom: 'var(--space-6)' }}>
        <h1 className="page-title">🎫 Support Tickets</h1>
        <p className="page-subtitle">Manage and resolve user help requests</p>
      </div>

      <div className="premium-table-card">
        {tickets.length > 0 ? (
          <div style={{ overflowX: 'auto' }}>
            <table className="premium-table">
              <thead>
                <tr>
                  <th>User Details</th>
                  <th>Subject</th>
                  <th>Message</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {tickets.map(ticket => (
                  <tr key={ticket._id} style={{ opacity: ticket.status === 'Resolved' ? 0.6 : 1 }}>
                    <td>
                      <div style={{ fontWeight: 600 }}>{ticket.user?.name || 'Unknown User'}</div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>ID: {ticket.user?.krushiId || 'N/A'}</div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Role: {ticket.user?.role || 'N/A'}</div>
                    </td>
                    <td style={{ fontWeight: 600 }}>{ticket.subject}</td>
                    <td style={{ maxWidth: '300px', whiteSpace: 'normal', lineHeight: '1.4' }}>
                      {ticket.message}
                    </td>
                    <td>
                      <span className={`status-badge ${ticket.status === 'Resolved' ? 'status-healthy' : 'status-pending'}`}>
                        {ticket.status}
                      </span>
                    </td>
                    <td>
                      {ticket.status !== 'Resolved' && (
                        <button
                          className="btn btn-sm btn-primary"
                          onClick={() => handleResolveTicket(ticket._id)}
                        >
                          Mark Resolved
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p style={{ color: 'var(--text-secondary)', padding: 'var(--space-4)' }}>No support tickets have been submitted yet.</p>
        )}
      </div>
    </div>
  );
}
