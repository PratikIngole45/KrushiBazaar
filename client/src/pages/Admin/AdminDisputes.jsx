import { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../../context/AuthContext';
import './AdminDashboard.css';

export default function AdminDisputes() {
  const { user } = useAuth();
  const [disputes, setDisputes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('active'); // 'active' or 'resolved'
  const [notesModal, setNotesModal] = useState({ open: false, disputeId: null, notes: '', action: '' });

  useEffect(() => {
    fetchDisputes();
  }, []);

  const fetchDisputes = async () => {
    try {
      const token = JSON.parse(localStorage.getItem('krushibazaar_user'))?.token;
      const res = await axios.get(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/admin/disputes`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setDisputes(res.data);
    } catch (error) {
      console.error('Failed to fetch disputes', error);
    } finally {
      setLoading(false);
    }
  };

  const handleResolve = async () => {
    try {
      const token = JSON.parse(localStorage.getItem('krushibazaar_user'))?.token;
      await axios.put(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/admin/disputes/${notesModal.disputeId}/resolve`,
        { status: notesModal.action, adminNotes: notesModal.notes },
        { headers: { Authorization: `Bearer ${token}` } });

      setNotesModal({ open: false, disputeId: null, notes: '', action: '' });
      fetchDisputes();
    } catch (error) {
      console.error('Failed to resolve dispute', error);
      alert('Failed to resolve dispute');
    }
  };

  const activeDisputes = disputes.filter(d => ['pending', 'investigating'].includes(d.status));
  const resolvedDisputes = disputes.filter(d => !['pending', 'investigating'].includes(d.status));

  const displayDisputes = activeTab === 'active' ? activeDisputes : resolvedDisputes;

  return (
    <div className="admin-dashboard animate-fade-in">
      <div className="page-header" style={{ marginBottom: 'var(--space-6)' }}>
        <h1 className="page-title">⚖️ Transaction Disputes</h1>
        <p className="page-subtitle">Resolve conflicts between buyers and farmers over payments and delivery.</p>
      </div>

      <div style={{ display: 'flex', backgroundColor: 'var(--gray-100)', padding: '6px', borderRadius: '10px', marginBottom: 'var(--space-6)', maxWidth: '400px' }}>
        <button
          style={{
            flex: 1, padding: '10px 16px', borderRadius: '6px', border: 'none', cursor: 'pointer', fontWeight: 600, fontSize: '0.95rem', transition: 'all 0.2s',
            ...(activeTab === 'active' ? { backgroundColor: 'white', color: 'var(--text-primary)', boxShadow: '0 2px 4px rgba(0,0,0,0.05)' } : { backgroundColor: 'transparent', color: 'var(--text-secondary)' })
          }}
          onClick={() => setActiveTab('active')}
        >
          Active Disputes <span className="badge badge-red" style={{ marginLeft: '6px', padding: '2px 6px', fontSize: '0.75rem' }}>{activeDisputes.length}</span>
        </button>
        <button
          style={{
            flex: 1, padding: '10px 16px', borderRadius: '6px', border: 'none', cursor: 'pointer', fontWeight: 600, fontSize: '0.95rem', transition: 'all 0.2s',
            ...(activeTab === 'resolved' ? { backgroundColor: 'white', color: 'var(--text-primary)', boxShadow: '0 2px 4px rgba(0,0,0,0.05)' } : { backgroundColor: 'transparent', color: 'var(--text-secondary)' })
          }}
          onClick={() => setActiveTab('resolved')}
        >
          Resolved
        </button>
      </div>

      <div className="premium-table-card">
        {displayDisputes.length > 0 ? (
          <div style={{ overflowX: 'auto' }}>
            <table className="premium-table">
              <thead>
                <tr>
                  <th>Transaction ID</th>
                  <th>Raised By</th>
                  <th>Against</th>
                  <th>Reason</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {displayDisputes.map(dispute => (
                  <tr key={dispute._id}>
                    <td>
                      <div style={{ fontWeight: 600, fontFamily: 'monospace' }}>
                        {dispute.transaction?._id?.substring(0, 8).toUpperCase() || 'N/A'}
                      </div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                        {new Date(dispute.createdAt).toLocaleDateString()}
                      </div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 500 }}>{dispute.raisedBy?.name || 'Unknown'}</div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{dispute.raisedBy?.role.toUpperCase()}</div>
                    </td>
                    <td>
                      <div style={{ fontWeight: 500 }}>{dispute.against?.name || 'Unknown'}</div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{dispute.against?.role.toUpperCase()}</div>
                    </td>
                    <td style={{ maxWidth: '250px' }}>
                      <div style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {dispute.reason}
                      </div>
                      {dispute.adminNotes && (
                        <div style={{ fontSize: '0.8rem', color: 'var(--blue-600)', marginTop: '4px' }}>
                          <span style={{ fontWeight: 600 }}>Note:</span> {dispute.adminNotes}
                        </div>
                      )}
                    </td>
                    <td>
                      {dispute.status === 'pending' && <span className="badge badge-yellow">Pending</span>}
                      {dispute.status === 'investigating' && <span className="badge badge-blue">Investigating</span>}
                      {dispute.status === 'resolved_refunded' && <span className="badge badge-red">Refunded</span>}
                      {dispute.status === 'resolved_released' && <span className="badge badge-premium-green">Funds Released</span>}
                      {dispute.status === 'dismissed' && <span className="badge badge-gray">Dismissed</span>}
                    </td>
                    <td>
                      {activeTab === 'active' ? (
                        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                          <button
                            className="btn btn-sm btn-primary"
                            onClick={() => setNotesModal({ open: true, disputeId: dispute._id, notes: '', action: 'resolved_released' })}
                          >
                            Release Funds
                          </button>
                          <button
                            className="btn btn-sm"
                            style={{ background: '#fef2f2', color: '#ef4444', border: '1px solid #fecaca' }}
                            onClick={() => setNotesModal({ open: true, disputeId: dispute._id, notes: '', action: 'resolved_refunded' })}
                          >
                            Refund Buyer
                          </button>
                        </div>
                      ) : (
                        <button className="btn btn-sm btn-outline" disabled>Closed</button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="empty-state">
            <div className="empty-icon">⚖️</div>
            <h3>No disputes found</h3>
            <p>Everything is peaceful in the marketplace.</p>
          </div>
        )}
      </div>

      {/* Resolution Modal */}
      {notesModal.open && (
        <div className="modal-overlay" style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}>
          <div className="card" style={{ padding: 'var(--space-6)', width: '90%', maxWidth: '500px', backgroundColor: 'white' }}>
            <h3 style={{ marginBottom: 'var(--space-4)' }}>
              {notesModal.action === 'resolved_refunded' ? 'Refund Buyer' : 'Release Funds to Farmer'}
            </h3>
            <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginBottom: 'var(--space-4)' }}>
              Please provide closing notes for this resolution. Both parties will be notified of your decision.
            </p>
            <textarea
              className="input-field"
              rows="4"
              placeholder="Investigation findings..."
              value={notesModal.notes}
              onChange={e => setNotesModal({ ...notesModal, notes: e.target.value })}
              style={{ width: '100%', marginBottom: 'var(--space-5)' }}
            />
            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 'var(--space-3)' }}>
              <button className="btn btn-outline" onClick={() => setNotesModal({ open: false })}>Cancel</button>
              <button
                className="btn btn-primary"
                style={notesModal.action === 'resolved_refunded' ? { backgroundColor: '#ef4444' } : {}}
                onClick={handleResolve}
              >
                Confirm Resolution
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
