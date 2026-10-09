import { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { Link } from 'react-router-dom';
import { QRCodeCanvas } from 'qrcode.react';
import './Transactions.css';

export default function Transactions() {
  const { user } = useAuth();
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [receiptModal, setReceiptModal] = useState(null);

  useEffect(() => {
    fetchTransactions();
  }, []);

  const fetchTransactions = async () => {
    try {
      const { data } = await axios.get(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/offers/transactions`, {
        headers: { Authorization: `Bearer ${user.token}` }
      });
      setTransactions(data);
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.message || err.message || 'Failed to load transactions');
    } finally {
      setLoading(false);
    }
  };

  if (loading) return <div style={{ padding: '20px' }}>Loading transactions...</div>;
  if (error) return <div className="alert alert-error">{error}</div>;

  return (
    <div className="transactions-page animate-fade-in">
      <div className="transactions-header">
        <h1>Transaction History</h1>
      </div>

      {transactions.length === 0 ? (
        <div className="txn-empty">
          <div className="txn-empty-icon">💳</div>
          <h3>No transactions yet</h3>
          <p>Completed deals will appear here once an offer is accepted.</p>
        </div>
      ) : (
        <div className="transactions-list">
          {transactions.map(txn => (
            <div key={txn._id} className="txn-card">
              
              <div className="txn-header">
                <div className="txn-title-section">
                  <h3>{txn.listingId?.cropName}</h3>
                  {user.role === 'farmer' ? (
                    <p className="txn-counterparty">Sold to: <strong>{txn.buyerId?.fullName} {txn.buyerId?.companyName ? `(${txn.buyerId.companyName})` : ''}</strong></p>
                  ) : (
                    <p className="txn-counterparty">Bought from: <strong>{txn.farmerId?.fullName}</strong></p>
                  )}
                </div>
                <div className="txn-status-badge">
                  COMPLETED
                </div>
              </div>

              <div className="txn-body">
                <div className="txn-data-group">
                  <span className="txn-label">Final Deal Price</span>
                  <span className="txn-value highlight">₹{txn.finalPrice}/{txn.listingId?.unit}</span>
                </div>
                
                <div className="txn-data-group">
                  <span className="txn-label">Quantity</span>
                  <span className="txn-value">{txn.quantity} {txn.listingId?.unit}</span>
                </div>

                <div className="txn-data-group">
                  <span className="txn-label">Total Value</span>
                  <span className="txn-value total">₹{txn.totalAmount ? txn.totalAmount.toLocaleString('en-IN') : 0}</span>
                </div>
              </div>

              <div className="txn-footer" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center' }}>
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{marginRight: '6px'}}><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>
                  {new Date(txn.dealDate).toLocaleDateString('en-IN')} at {new Date(txn.dealDate).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                </div>
                <button 
                  className="btn btn-outline btn-sm" 
                  onClick={() => setReceiptModal(txn)}
                  style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.85rem' }}
                >
                  🧾 View Receipt
                </button>
              </div>

            </div>
          ))}
        </div>
      )}

      {/* Invoice Modal */}
      {receiptModal && (
        <div className="modal-overlay" onClick={() => setReceiptModal(null)} style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.5)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <div className="modal-content animate-fade-in-up" onClick={e => e.stopPropagation()} style={{ background: '#fff', padding: '0', borderRadius: '12px', width: '90%', maxWidth: '500px', boxShadow: '0 20px 40px rgba(0,0,0,0.2)', overflow: 'hidden' }}>
            
            {/* Invoice Header */}
            <div style={{ background: 'var(--primary)', color: 'white', padding: '24px', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <h2 style={{ margin: '0 0 8px 0', fontSize: '1.5rem', fontWeight: 'bold' }}>KrushiBazaar</h2>
                <div style={{ fontSize: '0.9rem', opacity: 0.9 }}>Official Digital Receipt</div>
              </div>
              <button onClick={() => setReceiptModal(null)} style={{ background: 'transparent', border: 'none', color: 'white', fontSize: '1.5rem', cursor: 'pointer', padding: 0 }}>&times;</button>
            </div>

            <div style={{ padding: '24px' }}>
              {/* Meta Info & QR Code */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', paddingBottom: '16px', borderBottom: '1px dashed #e2e8f0' }}>
                <div>
                  <div style={{ color: '#64748b', fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Transaction ID</div>
                  <strong style={{ color: '#334155', fontFamily: 'monospace', fontSize: '1.1rem', display: 'block', marginBottom: '8px' }}>
                    TXN-{receiptModal._id.substring(receiptModal._id.length - 8).toUpperCase()}
                  </strong>
                  <div style={{ color: '#64748b', fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Date & Time</div>
                  <strong style={{ color: '#334155' }}>
                    {new Date(receiptModal.dealDate).toLocaleDateString('en-IN')}
                  </strong>
                </div>
                <div style={{ textAlign: 'right', padding: '4px', background: 'white', border: '1px solid #e2e8f0', borderRadius: '8px' }}>
                  <QRCodeCanvas 
                    value={`${window.location.origin}/traceability/${receiptModal._id}`} 
                    size={80} 
                    level={"H"} 
                    includeMargin={true}
                  />
                  <div style={{ fontSize: '0.7rem', color: '#64748b', marginTop: '2px', textAlign: 'center' }}>Scan to Verify</div>
                </div>
              </div>

              {/* Counterparty Info */}
              <div style={{ marginBottom: '24px', background: '#f8fafc', padding: '16px', borderRadius: '8px' }}>
                <div style={{ color: '#64748b', fontSize: '0.85rem', marginBottom: '4px' }}>
                  {user.role === 'farmer' ? 'Billed To (Buyer):' : 'Paid To (Seller):'}
                </div>
                <strong style={{ fontSize: '1.1rem', color: '#1e293b' }}>
                  {user.role === 'farmer' ? (receiptModal.buyerId?.fullName || 'Buyer') : (receiptModal.farmerId?.fullName || 'Seller')}
                </strong>
              </div>

              {/* Line Items */}
              <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: '24px' }}>
                <thead>
                  <tr style={{ borderBottom: '2px solid #e2e8f0' }}>
                    <th style={{ textAlign: 'left', padding: '8px 0', color: '#64748b', fontSize: '0.9rem' }}>Description</th>
                    <th style={{ textAlign: 'right', padding: '8px 0', color: '#64748b', fontSize: '0.9rem' }}>Amount</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td style={{ padding: '16px 0', borderBottom: '1px solid #f1f5f9' }}>
                      <strong style={{ display: 'block', color: '#334155' }}>{receiptModal.listingId?.cropName}</strong>
                      <span style={{ color: '#64748b', fontSize: '0.9rem' }}>
                        {receiptModal.quantity} {receiptModal.listingId?.unit} @ ₹{receiptModal.finalPrice}/{receiptModal.listingId?.unit}
                      </span>
                    </td>
                    <td style={{ padding: '16px 0', textAlign: 'right', borderBottom: '1px solid #f1f5f9', fontWeight: '500', color: '#334155' }}>
                      ₹{receiptModal.totalAmount?.toLocaleString('en-IN')}
                    </td>
                  </tr>
                  <tr>
                    <td style={{ padding: '16px 0', color: '#64748b' }}>Platform Fee / Taxes</td>
                    <td style={{ padding: '16px 0', textAlign: 'right', color: '#64748b' }}>₹0</td>
                  </tr>
                </tbody>
              </table>

              {/* Total */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: '#f0fdf4', padding: '20px', borderRadius: '8px', border: '1px solid #bbf7d0' }}>
                <div style={{ color: '#166534', fontWeight: 'bold', fontSize: '1.1rem' }}>Total Paid</div>
                <div style={{ color: '#166534', fontWeight: '900', fontSize: '1.5rem' }}>
                  ₹{receiptModal.totalAmount?.toLocaleString('en-IN')}
                </div>
              </div>

              {/* Actions */}
              <div style={{ marginTop: '24px', display: 'flex', gap: '12px', justifyContent: 'center' }}>
                <button className="btn btn-primary" onClick={() => window.print()} style={{ flex: 1, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '8px' }}>
                  📥 Download PDF
                </button>
                <button className="btn btn-outline" onClick={() => setReceiptModal(null)} style={{ flex: 1 }}>
                  Close
                </button>
              </div>

            </div>
          </div>
        </div>
      )}

    </div>
  );
}
