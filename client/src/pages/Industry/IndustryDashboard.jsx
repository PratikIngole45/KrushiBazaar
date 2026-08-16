import React, { useState, useEffect } from 'react';
import { useAuth } from '../../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

export default function IndustryDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [marketplace, setMarketplace] = useState([]);
  const [loading, setLoading] = useState(true);
  const [orderModal, setOrderModal] = useState(null);
  const [orderQty, setOrderQty] = useState('');
  const [myOrders, setMyOrders] = useState([]);

  useEffect(() => {
    fetchMarketplace();
  }, []);

  const fetchMarketplace = async () => {
    try {
      const res = await axios.get(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/listings`);
      setMarketplace(res.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleStartChat = async (targetUserId, listingId) => {
    try {
      const token = user?.token;
      const { data } = await axios.post(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/chat`, {
        otherUserId: targetUserId,
        listingId: listingId
      }, {
        headers: { Authorization: `Bearer ${token}` }
      });
      navigate(`/industry/messages?chatId=${data._id}`, { state: { directChat: true } });
    } catch (error) {
      console.error('Failed to start chat', error);
      alert('Failed to start chat');
    }
  };

  const handlePlaceOrder = () => {
    if (!orderQty || Number(orderQty) <= 0) {
      alert('Please enter a valid quantity');
      return;
    }

    const newOrder = {
      id: Date.now(),
      cropName: orderModal.cropName,
      quantity: orderQty,
      unit: orderModal.unit,
      pricePerUnit: orderModal.expectedPrice,
      totalPrice: Number(orderQty) * orderModal.expectedPrice,
      status: 'Pending',
      date: new Date().toLocaleDateString(),
      grade: orderModal.qualityGrade
    };

    setMyOrders(prev => [newOrder, ...prev]);
    setOrderModal(null);
    setOrderQty('');
    alert('Bulk Order placed successfully! The Society will process your request.');
  };

  return (
    <div className="industry-dashboard animate-fade-in" style={{ padding: '2rem', maxWidth: '1200px', margin: '0 auto' }}>
      <h1 style={{ color: '#004D40' }}>🏭 Industry Dashboard</h1>
      <p style={{ fontSize: '1.1rem', color: '#666' }}>Welcome back, {user?.name}!</p>
      
      <div className="dashboard-metrics" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '1.5rem', marginTop: '2rem' }}>
        <div style={{ padding: '1.5rem', background: '#fff', borderRadius: '12px', boxShadow: '0 4px 6px rgba(0,0,0,0.05)', border: '1px solid #e0e0e0' }}>
          <h3 style={{ margin: 0, color: '#333' }}>Available Crops</h3>
          <p style={{ fontSize: '2rem', margin: '10px 0 0', color: '#004D40', fontWeight: 'bold' }}>{marketplace.length}</p>
          <small style={{ color: '#388E3C' }}>Verified & Graded</small>
        </div>
        <div style={{ padding: '1.5rem', background: '#fff', borderRadius: '12px', boxShadow: '0 4px 6px rgba(0,0,0,0.05)', border: '1px solid #e0e0e0' }}>
          <h3 style={{ margin: 0, color: '#333' }}>My Bulk Orders</h3>
          <p style={{ fontSize: '2rem', margin: '10px 0 0', color: '#004D40', fontWeight: 'bold' }}>{myOrders.length}</p>
          <small style={{ color: '#F57C00' }}>Orders Placed</small>
        </div>
        <div style={{ padding: '1.5rem', background: '#fff', borderRadius: '12px', boxShadow: '0 4px 6px rgba(0,0,0,0.05)', border: '1px solid #e0e0e0' }}>
          <h3 style={{ margin: 0, color: '#333' }}>Total Value</h3>
          <p style={{ fontSize: '2rem', margin: '10px 0 0', color: '#004D40', fontWeight: 'bold' }}>₹{myOrders.reduce((sum, o) => sum + o.totalPrice, 0).toLocaleString()}</p>
          <small style={{ color: '#1976D2' }}>All Orders</small>
        </div>
      </div>

      {/* VERIFIED MARKETPLACE */}
      <div style={{ marginTop: '3rem' }}>
        <h2 style={{ color: '#004D40', borderBottom: '2px solid #004D40', paddingBottom: '10px', display: 'inline-block' }}>🛒 Verified Marketplace (Society Graded)</h2>
        {loading ? <p>Loading...</p> : marketplace.length === 0 ? (
          <div style={{ padding: '2rem', background: '#e0f2f1', borderRadius: '12px', textAlign: 'center', marginTop: '1rem' }}>
            <p style={{ color: '#00695C', fontSize: '1.1rem' }}>No verified crops available at the moment.</p>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '1.5rem', marginTop: '1.5rem' }}>
            {marketplace.map(crop => (
              <div key={crop._id} style={{ background: '#fff', padding: '1.5rem', borderRadius: '12px', boxShadow: '0 4px 8px rgba(0,0,0,0.08)', border: '1px solid #e0e0e0' }}>
                {crop.images?.[0] && <img src={crop.images[0]} alt={crop.cropName} style={{ width: '100%', height: '160px', objectFit: 'cover', borderRadius: '8px', marginBottom: '10px' }} />}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <h3 style={{ margin: 0, color: '#004D40' }}>{crop.cropName}</h3>
                  <span style={{ padding: '3px 8px', background: '#E8F5E9', color: '#388E3C', borderRadius: '4px', fontSize: '0.8rem', fontWeight: 'bold' }}>Grade {crop.qualityGrade}</span>
                </div>
                <p style={{ margin: '8px 0 3px', color: '#555' }}><strong>Available:</strong> {crop.quantity} {crop.unit}</p>
                <p style={{ margin: '3px 0', color: '#555' }}><strong>Price:</strong> ₹{crop.expectedPrice}/{crop.unit}</p>
                <p style={{ margin: '3px 0', color: '#777', fontSize: '0.85rem' }}>📍 {crop.pickupLocation?.district}, {crop.pickupLocation?.state}</p>
                <div style={{ display: 'flex', gap: '10px', marginTop: '1rem' }}>
                  <button onClick={() => setOrderModal(crop)} style={{ flex: 1, padding: '10px', background: '#004D40', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold' }}>📦 Order</button>
                  {crop.societyId && (
                    <button 
                      onClick={() => handleStartChat(crop.societyId, crop._id)} 
                      style={{ flex: 1, padding: '10px', background: '#fff', color: '#004D40', border: '1px solid #004D40', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold' }}
                    >
                      💬 Chat
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* MY ORDERS */}
      {myOrders.length > 0 && (
        <div style={{ marginTop: '3rem' }}>
          <h2 style={{ color: '#004D40', borderBottom: '2px solid #004D40', paddingBottom: '10px', display: 'inline-block' }}>📋 My Bulk Orders</h2>
          <table style={{ width: '100%', borderCollapse: 'collapse', marginTop: '1rem', background: '#fff', borderRadius: '8px', overflow: 'hidden', boxShadow: '0 2px 4px rgba(0,0,0,0.05)' }}>
            <thead>
              <tr style={{ background: '#004D40', color: 'white' }}>
                <th style={{ padding: '12px', textAlign: 'left' }}>Crop</th>
                <th style={{ padding: '12px', textAlign: 'left' }}>Grade</th>
                <th style={{ padding: '12px', textAlign: 'left' }}>Qty</th>
                <th style={{ padding: '12px', textAlign: 'left' }}>Price/Unit</th>
                <th style={{ padding: '12px', textAlign: 'left' }}>Total</th>
                <th style={{ padding: '12px', textAlign: 'left' }}>Status</th>
                <th style={{ padding: '12px', textAlign: 'left' }}>Date</th>
              </tr>
            </thead>
            <tbody>
              {myOrders.map(order => (
                <tr key={order.id} style={{ borderBottom: '1px solid #eee' }}>
                  <td style={{ padding: '12px' }}>{order.cropName}</td>
                  <td style={{ padding: '12px' }}>{order.grade}</td>
                  <td style={{ padding: '12px' }}>{order.quantity} {order.unit}</td>
                  <td style={{ padding: '12px' }}>₹{order.pricePerUnit}</td>
                  <td style={{ padding: '12px', fontWeight: 'bold' }}>₹{order.totalPrice.toLocaleString()}</td>
                  <td style={{ padding: '12px' }}><span style={{ padding: '3px 8px', background: '#FFF3E0', color: '#F57C00', borderRadius: '4px', fontSize: '0.8rem' }}>{order.status}</span></td>
                  <td style={{ padding: '12px' }}>{order.date}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* ORDER MODAL */}
      {orderModal && (
        <div style={{ position: 'fixed', top: 0, left: 0, width: '100%', height: '100%', background: 'rgba(0,0,0,0.5)', display: 'flex', justifyContent: 'center', alignItems: 'center', zIndex: 1000 }}>
          <div style={{ background: '#fff', padding: '2rem', borderRadius: '12px', width: '450px', maxWidth: '90%' }}>
            <h2 style={{ color: '#004D40' }}>📦 Bulk Order: {orderModal.cropName}</h2>
            <p style={{ color: '#555' }}>Grade {orderModal.qualityGrade} | ₹{orderModal.expectedPrice}/{orderModal.unit}</p>
            <p style={{ color: '#777', fontSize: '0.9rem' }}>Available: {orderModal.quantity} {orderModal.unit}</p>
            <div style={{ marginTop: '1rem' }}>
              <label style={{ fontWeight: 'bold' }}>Order Quantity ({orderModal.unit})</label>
              <input type="number" value={orderQty} onChange={e => setOrderQty(e.target.value)} max={orderModal.quantity} placeholder={`Max: ${orderModal.quantity}`} style={{ width: '100%', padding: '10px', marginTop: '5px', borderRadius: '4px', border: '1px solid #ccc', fontSize: '1rem' }} />
              {orderQty > 0 && (
                <p style={{ marginTop: '10px', fontSize: '1.2rem', fontWeight: 'bold', color: '#004D40' }}>
                  Total: ₹{(Number(orderQty) * orderModal.expectedPrice).toLocaleString()}
                </p>
              )}
            </div>
            <div style={{ display: 'flex', gap: '10px', marginTop: '1.5rem' }}>
              <button onClick={handlePlaceOrder} style={{ flex: 1, padding: '12px', background: '#004D40', color: 'white', border: 'none', borderRadius: '8px', cursor: 'pointer', fontWeight: 'bold', fontSize: '1rem' }}>Confirm Order</button>
              <button onClick={() => { setOrderModal(null); setOrderQty(''); }} style={{ flex: 1, padding: '12px', background: '#ccc', color: '#333', border: 'none', borderRadius: '8px', cursor: 'pointer' }}>Cancel</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
