import { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../../context/AuthContext';
import './AdminDashboard.css';

export default function SupportTickets() {
  const { user } = useAuth();
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('active');

  useEffect(() => {
    const fetchTickets = async () => {
      try {
        const token = JSON.parse(localStorage.getItem('krushibazaar_user'))?.token;
        const res = await axios.get(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/support`, {
          headers: { Authorization: `Bearer ${token}` }
        });
        setTickets(res.data);
      } catch (error) {
        console.error('Failed to fetch tickets', error);
      } finally {
        setLoading(false);
      }
    };
    fetchTickets();
  }, []);

  const handleResolveTicket = async (ticketId) => {
    try {
      const token = JSON.parse(localStorage.getItem('krushibazaar_user'))?.token;
      await axios.put(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/support/${ticketId}/resolve`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setTickets(tickets.map(t => t._id === ticketId ? { ...t, status: 'Resolved' } : t));
    } catch (error) {
      console.error('Failed to resolve ticket', error);
      alert('Failed to resolve ticket');
    }
  };

  if (loading) return <div className="spinner" style={{ margin: '40px auto' }}></div>;

  const openTickets = tickets.filter(t => t.status === 'Open');
  
  // Only show resolved tickets from the last 24 hours
  const oneDayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const resolvedTickets = tickets.filter(t => 
    t.status === 'Resolved' && new Date(t.updatedAt) > oneDayAgo
  );

  return (
    <div className="admin-dashboard animate-fade-in">
      <div className="page-header" style={{ marginBottom: 'var(--space-6)' }}>
        <h1 className="page-title">🎫 Support Tickets</h1>
        <p className="page-subtitle">Manage and resolve user issues and inquiries.</p>
      </div>

      <div className="tabs" style={{ marginBottom: 'var(--space-6)' }}>
        <button
          className={`tab ${activeTab === 'active' ? 'active' : ''}`}
          onClick={() => setActiveTab('active')}
        >
          Active Tickets ({openTickets.length})
        </button>
        <button
          className={`tab ${activeTab === 'resolved' ? 'active' : ''}`}
          onClick={() => setActiveTab('resolved')}
        >
          Recently Resolved ({resolvedTickets.length})
        </button>
      </div>

      {activeTab === 'active' && (
        <>
          {openTickets.length > 0 ? (
            <div className="premium-table-card">
              <div style={{ overflowX: 'auto' }}>
                <table className="premium-table">
                  <thead>
                    <tr>
                      <th>User / ID</th>
                      <th>Subject</th>
                      <th>Message</th>
                      <th>Date</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {openTickets.map(ticket => (
                      <tr key={ticket._id}>
                        <td style={{ fontWeight: 600 }}>
                          {ticket.user ? ticket.user.name || ticket.user.krushiId : 'Unknown User'}
                          <br/>
                          <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                            {ticket.user?.mobileNumber || ''}
                          </span>
                        </td>
                        <td style={{ fontWeight: 500 }}>{ticket.subject}</td>
                        <td style={{ maxWidth: '300px', whiteSpace: 'normal', lineHeight: '1.4' }}>
                          "{ticket.message}"
                        </td>
                        <td style={{ color: 'var(--text-secondary)' }}>
                          {new Date(ticket.createdAt).toLocaleDateString()}
                        </td>
                        <td>
                          <button
                            className="btn btn-sm btn-primary"
                            onClick={() => handleResolveTicket(ticket._id)}
                          >
                            Resolve
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div className="empty-state">
              <div className="empty-icon">✅</div>
              <h3>All caught up!</h3>
              <p>There are no open support tickets at this time.</p>
            </div>
          )}
        </>
      )}

      {activeTab === 'resolved' && (
        <>
          {resolvedTickets.length > 0 ? (
            <div className="premium-table-card">
              <div style={{ overflowX: 'auto', opacity: 0.8 }}>
                <table className="premium-table">
                  <thead>
                    <tr>
                      <th>User</th>
                      <th>Subject</th>
                      <th>Date Resolved</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {resolvedTickets.map(ticket => (
                      <tr key={ticket._id}>
                        <td style={{ fontWeight: 600 }}>
                          {ticket.user ? ticket.user.name || ticket.user.krushiId : 'Unknown User'}
                        </td>
                        <td style={{ fontWeight: 500 }}>{ticket.subject}</td>
                        <td style={{ color: 'var(--text-secondary)' }}>
                          {new Date(ticket.updatedAt).toLocaleDateString()}
                        </td>
                        <td>
                          <span className="badge badge-premium-green">Resolved</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div className="empty-state">
              <div className="empty-icon">🕒</div>
              <h3>No recent history</h3>
              <p>There are no recently resolved tickets from the last 24 hours.</p>
            </div>
          )}
        </>
      )}
    </div>
  );
}
