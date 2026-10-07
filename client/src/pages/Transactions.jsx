import { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { Link } from 'react-router-dom';
import './Transactions.css';

export default function Transactions() {
  const { user } = useAuth();
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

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

              <div className="txn-footer">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{marginRight: '2px'}}><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>
                {new Date(txn.dealDate).toLocaleDateString('en-IN')} at {new Date(txn.dealDate).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
              </div>

            </div>
          ))}
        </div>
      )}
    </div>
  );
}
