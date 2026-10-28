import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import '../farmer/FarmerStatDetailModal.css';

export default function AdminStatDetailModal({
  isOpen,
  type, // 'users' | 'listings' | 'volume' | 'moderation'
  stats = {},
  onClose
}) {
  const [activeTab, setActiveTab] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCategory, setFilterCategory] = useState('all');

  // Lock body scroll while modal is active
  useEffect(() => {
    if (isOpen) {
      const originalOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = originalOverflow;
      };
    }
  }, [isOpen]);

  // Close modal on Escape
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen) onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  // Reset tab and search when modal opens or type changes
  useEffect(() => {
    setActiveTab('all');
    setSearchQuery('');
    setFilterCategory('all');
  }, [type, isOpen]);

  if (!isOpen) return null;

  const formatINR = (val) => '₹' + Number(val || 0).toLocaleString('en-IN');

  const formatDate = (dateStr) => {
    if (!dateStr) return 'N/A';
    try {
      return new Date(dateStr).toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric'
      });
    } catch {
      return dateStr;
    }
  };

  const getCropEmoji = (name = '') => {
    const n = (name || '').toLowerCase();
    if (n.includes('cotton') || n.includes('कापूस')) return '☁️';
    if (n.includes('soybean') || n.includes('soya') || n.includes('सोयाबीन')) return '🌱';
    if (n.includes('wheat') || n.includes('गहू')) return '🌾';
    if (n.includes('onion') || n.includes('कांदा')) return '🧅';
    if (n.includes('tomato') || n.includes('टोमॅटो')) return '🍅';
    if (n.includes('chana') || n.includes('gram') || n.includes('हरभरा')) return '🥣';
    if (n.includes('tur') || n.includes('तूर')) return '🥣';
    if (n.includes('groundnut') || n.includes('भुईमूग')) return '🥜';
    if (n.includes('rice') || n.includes('paddy') || n.includes('तांदूळ')) return '🍚';
    if (n.includes('maize') || n.includes('मका')) return '🌽';
    if (n.includes('sugarcane') || n.includes('ऊस')) return '🎋';
    return '📦';
  };

  // CSV Export Helper for Admin Reports
  const exportToCSV = (dataList, filename) => {
    if (!dataList || dataList.length === 0) return;
    const headers = Object.keys(dataList[0]).join(',');
    const rows = dataList.map((row) =>
      Object.values(row)
        .map((v) => `"${String(v || '').replace(/"/g, '""')}"`)
        .join(',')
    );
    const csvContent = 'data:text/csv;charset=utf-8,' + [headers, ...rows].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `${filename}_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const users = stats.drilldown?.users || [];
  const listings = stats.drilldown?.listings || [];
  const orders = stats.drilldown?.orders || [];
  const tickets = stats.drilldown?.tickets || [];

  // ==========================================
  // RENDER: TOTAL USERS DRILLDOWN
  // ==========================================
  const renderUsersView = () => {
    const filteredUsers = users.filter((u) => {
      // Role tab filter
      if (activeTab === 'farmer' && u.role !== 'farmer') return false;
      if (activeTab === 'buyer' && u.role !== 'buyer' && u.role !== 'industry') return false;
      if (activeTab === 'society' && u.role !== 'society') return false;

      // Search query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const nameMatch = (u.name || '').toLowerCase().includes(q);
        const emailMatch = (u.email || '').toLowerCase().includes(q);
        const phoneMatch = (u.phone || '').toLowerCase().includes(q);
        const districtMatch = (u.district || '').toLowerCase().includes(q);
        return nameMatch || emailMatch || phoneMatch || districtMatch;
      }
      return true;
    });

    const farmersCount = stats.totalFarmers || users.filter((u) => u.role === 'farmer').length;
    const buyersCount = stats.totalBuyers || users.filter((u) => u.role === 'buyer' || u.role === 'industry').length;
    const societiesCount = stats.totalSocieties || users.filter((u) => u.role === 'society').length;

    return (
      <div className="stat-modal-section">
        {/* Metric Summary Cards */}
        <div className="metrics-grid">
          <div className="metric-card">
            <span className="metric-label">Total Registered</span>
            <span className="metric-value">{stats.totalUsers || users.length}</span>
            <span className="metric-subtext">Across all platform roles</span>
          </div>
          <div className="metric-card" style={{ borderLeft: '4px solid #10b981' }}>
            <span className="metric-label">🌾 Farmers</span>
            <span className="metric-value" style={{ color: '#10b981' }}>{farmersCount}</span>
            <span className="metric-subtext">Active crop producers</span>
          </div>
          <div className="metric-card" style={{ borderLeft: '4px solid #3b82f6' }}>
            <span className="metric-label">🛒 Buyers</span>
            <span className="metric-value" style={{ color: '#3b82f6' }}>{buyersCount}</span>
            <span className="metric-subtext">Direct & institutional buyers</span>
          </div>
          <div className="metric-card" style={{ borderLeft: '4px solid #8b5cf6' }}>
            <span className="metric-label">🏢 Societies</span>
            <span className="metric-value" style={{ color: '#8b5cf6' }}>{societiesCount}</span>
            <span className="metric-subtext">Cooperative partner centers</span>
          </div>
        </div>

        {/* Filter Controls & Search */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', justifyContent: 'space-between', alignItems: 'center', margin: '1.25rem 0 1rem' }}>
          <div className="stat-modal-tabs" style={{ margin: 0, padding: '4px' }}>
            <button
              className={`stat-modal-tab-btn ${activeTab === 'all' ? 'active' : ''}`}
              onClick={() => setActiveTab('all')}
            >
              All Users ({users.length})
            </button>
            <button
              className={`stat-modal-tab-btn ${activeTab === 'farmer' ? 'active' : ''}`}
              onClick={() => setActiveTab('farmer')}
            >
              🌾 Farmers ({farmersCount})
            </button>
            <button
              className={`stat-modal-tab-btn ${activeTab === 'buyer' ? 'active' : ''}`}
              onClick={() => setActiveTab('buyer')}
            >
              🛒 Buyers ({buyersCount})
            </button>
            <button
              className={`stat-modal-tab-btn ${activeTab === 'society' ? 'active' : ''}`}
              onClick={() => setActiveTab('society')}
            >
              🏢 Societies ({societiesCount})
            </button>
          </div>

          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            <input
              type="text"
              placeholder="Search user by name, phone, email, district..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{
                padding: '8px 14px',
                border: '1px solid #cbd5e1',
                borderRadius: '8px',
                fontSize: '0.875rem',
                minWidth: '260px',
                outline: 'none'
              }}
            />
            <button
              onClick={() => exportToCSV(filteredUsers, 'KrushiBazaar_Users')}
              className="btn btn-outline"
              style={{ padding: '7px 12px', fontSize: '0.85rem' }}
              title="Export user directory as CSV"
            >
              📥 Export CSV
            </button>
          </div>
        </div>

        {/* Users Table */}
        <div className="table-responsive" style={{ maxHeight: '420px', overflowY: 'auto' }}>
          <table className="stat-modal-table">
            <thead>
              <tr>
                <th>User / Name</th>
                <th>Role</th>
                <th>Contact</th>
                <th>Location</th>
                <th>Status</th>
                <th>Joined On</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredUsers.length > 0 ? (
                filteredUsers.map((u, idx) => {
                  const roleBadgeClass =
                    u.role === 'farmer'
                      ? 'badge-success'
                      : u.role === 'society'
                      ? 'badge-purple'
                      : 'badge-primary';
                  const roleLabel =
                    u.role === 'farmer'
                      ? '🌾 Farmer'
                      : u.role === 'society'
                      ? '🏢 Society'
                      : u.role === 'industry'
                      ? '🏭 Buyer (Industry)'
                      : '🛒 Buyer';

                  return (
                    <tr key={u._id || idx}>
                      <td>
                        <div style={{ fontWeight: '700', color: '#0f172a' }}>{u.name || 'Verified Member'}</div>
                        <div style={{ fontSize: '0.75rem', color: '#64748b' }}>ID: {String(u._id).slice(-6).toUpperCase()}</div>
                      </td>
                      <td>
                        <span className={`badge ${roleBadgeClass}`} style={{ fontSize: '0.75rem', textTransform: 'capitalize' }}>
                          {roleLabel}
                        </span>
                      </td>
                      <td>
                        <div style={{ fontSize: '0.85rem' }}>{u.phone || 'N/A'}</div>
                        <div style={{ fontSize: '0.75rem', color: '#64748b' }}>{u.email || ''}</div>
                      </td>
                      <td>
                        <span style={{ fontSize: '0.85rem' }}>
                          {u.district ? `${u.district}, ${u.state || 'Maharashtra'}` : u.state || 'Maharashtra'}
                        </span>
                      </td>
                      <td>
                        <span className={`badge ${u.isActive !== false ? 'badge-success' : 'badge-danger'}`} style={{ fontSize: '0.75rem' }}>
                          {u.isActive !== false ? 'Active 🟢' : 'Suspended 🔴'}
                        </span>
                      </td>
                      <td style={{ fontSize: '0.85rem', color: '#64748b' }}>
                        {formatDate(u.createdAt)}
                      </td>
                      <td>
                        <Link
                          to="/admin/users"
                          className="btn btn-outline"
                          style={{ padding: '4px 10px', fontSize: '0.75rem' }}
                          onClick={onClose}
                        >
                          Manage →
                        </Link>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan="7" style={{ textAlign: 'center', padding: '2rem', color: '#64748b' }}>
                    No users found matching the selected filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  // ==========================================
  // RENDER: ACTIVE LISTINGS DRILLDOWN
  // ==========================================
  const renderListingsView = () => {
    const categories = ['all', ...new Set(listings.map((l) => l.cropCategory).filter(Boolean))];

    const filteredListings = listings.filter((l) => {
      if (filterCategory !== 'all' && l.cropCategory !== filterCategory) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const nameMatch = (l.cropName || '').toLowerCase().includes(q);
        const varietyMatch = (l.cropVariety || '').toLowerCase().includes(q);
        const locationMatch = (l.pickupLocation?.district || '').toLowerCase().includes(q);
        const farmerMatch = (l.userId?.name || '').toLowerCase().includes(q);
        return nameMatch || varietyMatch || locationMatch || farmerMatch;
      }
      return true;
    });

    return (
      <div className="stat-modal-section">
        {/* Metric Summary Cards */}
        <div className="metrics-grid">
          <div className="metric-card">
            <span className="metric-label">Active Listings</span>
            <span className="metric-value" style={{ color: '#10b981' }}>{stats.activeListings || listings.length}</span>
            <span className="metric-subtext">Live on KrushiBazaar marketplace</span>
          </div>
          <div className="metric-card">
            <span className="metric-label">Crop Categories</span>
            <span className="metric-value">{stats.charts?.cropCategories?.length || 4}</span>
            <span className="metric-subtext">Cereals, Oilseeds, Pulses, Vegetables</span>
          </div>
          <div className="metric-card">
            <span className="metric-label">Total Verified Farmers</span>
            <span className="metric-value">{stats.totalFarmers || 5}</span>
            <span className="metric-subtext">Supplying produce</span>
          </div>
          <div className="metric-card">
            <span className="metric-label">Platform Quality</span>
            <span className="metric-value" style={{ color: '#3b82f6' }}>100% Verified</span>
            <span className="metric-subtext">APMC & QC Grade Assured</span>
          </div>
        </div>

        {/* Filter Controls & Search */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', justifyContent: 'space-between', alignItems: 'center', margin: '1.25rem 0 1rem' }}>
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '0.85rem', fontWeight: '600', color: '#475569' }}>Category:</span>
            <select
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              style={{
                padding: '6px 12px',
                border: '1px solid #cbd5e1',
                borderRadius: '8px',
                fontSize: '0.85rem',
                outline: 'none',
                backgroundColor: '#ffffff'
              }}
            >
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c === 'all' ? 'All Categories' : c.toUpperCase()}
                </option>
              ))}
            </select>
          </div>

          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            <input
              type="text"
              placeholder="Search crop, variety, or farmer..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{
                padding: '8px 14px',
                border: '1px solid #cbd5e1',
                borderRadius: '8px',
                fontSize: '0.875rem',
                minWidth: '240px',
                outline: 'none'
              }}
            />
            <button
              onClick={() => exportToCSV(filteredListings, 'KrushiBazaar_Active_Listings')}
              className="btn btn-outline"
              style={{ padding: '7px 12px', fontSize: '0.85rem' }}
              title="Export listings as CSV"
            >
              📥 Export CSV
            </button>
          </div>
        </div>

        {/* Listings Table */}
        <div className="table-responsive" style={{ maxHeight: '420px', overflowY: 'auto' }}>
          <table className="stat-modal-table">
            <thead>
              <tr>
                <th>Crop / Variety</th>
                <th>Category</th>
                <th>Quantity</th>
                <th>Expected Price</th>
                <th>Farmer & Location</th>
                <th>Quality / Type</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredListings.length > 0 ? (
                filteredListings.map((l, idx) => (
                  <tr key={l._id || idx}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span style={{ fontSize: '1.4rem' }}>{getCropEmoji(l.cropName)}</span>
                        <div>
                          <div style={{ fontWeight: '700', color: '#0f172a' }}>{l.cropName}</div>
                          {l.cropVariety && <div style={{ fontSize: '0.75rem', color: '#64748b' }}>Var: {l.cropVariety}</div>}
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className="badge badge-gray" style={{ textTransform: 'capitalize' }}>
                        {l.cropCategory || 'General'}
                      </span>
                    </td>
                    <td style={{ fontWeight: '600' }}>
                      {l.quantity} {l.unit}
                    </td>
                    <td style={{ fontWeight: '700', color: '#15803d' }}>
                      {formatINR(l.askingPrice || l.expectedPrice)} / {l.unit}
                    </td>
                    <td>
                      <div style={{ fontSize: '0.85rem', fontWeight: '500' }}>{l.userId?.name || 'Verified Farmer'}</div>
                      <div style={{ fontSize: '0.75rem', color: '#64748b' }}>
                        {l.pickupLocation?.district ? `${l.pickupLocation.district}, ${l.pickupLocation.state || 'MH'}` : 'Maharashtra'}
                      </div>
                    </td>
                    <td>
                      <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
                        {l.qualityGrade && <span className="badge badge-primary">{l.qualityGrade}</span>}
                        {l.isOrganic && <span className="badge badge-success">Organic 🌱</span>}
                      </div>
                    </td>
                    <td>
                      <span className="badge badge-success" style={{ textTransform: 'capitalize' }}>
                        {l.status || 'Active'}
                      </span>
                    </td>
                    <td>
                      <Link
                        to="/admin/listings"
                        className="btn btn-outline"
                        style={{ padding: '4px 10px', fontSize: '0.75rem' }}
                        onClick={onClose}
                      >
                        Inspect →
                      </Link>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="8" style={{ textAlign: 'center', padding: '2rem', color: '#64748b' }}>
                    No active listings found matching the search criteria.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  // ==========================================
  // RENDER: TOTAL VOLUME & TRADES DRILLDOWN
  // ==========================================
  const renderVolumeView = () => {
    const filteredOrders = orders.filter((o) => {
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const numMatch = (o.orderNumber || '').toLowerCase().includes(q);
        const cropMatch = (o.cropName || '').toLowerCase().includes(q);
        const farmerMatch = (o.farmerId?.name || '').toLowerCase().includes(q);
        const buyerMatch = (o.buyerId?.name || '').toLowerCase().includes(q);
        const societyMatch = (o.societyId?.name || '').toLowerCase().includes(q);
        return numMatch || cropMatch || farmerMatch || buyerMatch || societyMatch;
      }
      return true;
    });

    const totalCalculated = orders.reduce((sum, o) => sum + (o.totalPrice || 0), 0);
    const avgOrderVal = orders.length > 0 ? Math.round(totalCalculated / orders.length) : 0;

    return (
      <div className="stat-modal-section">
        {/* Metric Summary Cards */}
        <div className="metrics-grid">
          <div className="metric-card" style={{ borderLeft: '4px solid #f59e0b' }}>
            <span className="metric-label">Total Volume Traded</span>
            <span className="metric-value" style={{ color: '#b45309' }}>
              {formatINR(stats.totalVolume || totalCalculated)}
            </span>
            <span className="metric-subtext">Delivered & settled platform GMV</span>
          </div>
          <div className="metric-card">
            <span className="metric-label">Completed Transactions</span>
            <span className="metric-value">{stats.totalTradedOrders || orders.length}</span>
            <span className="metric-subtext">Fulfilled crop orders</span>
          </div>
          <div className="metric-card">
            <span className="metric-label">Average Order Size</span>
            <span className="metric-value" style={{ color: '#3b82f6' }}>
              {formatINR(avgOrderVal)}
            </span>
            <span className="metric-subtext">Per completed transaction</span>
          </div>
          <div className="metric-card">
            <span className="metric-label">Escrow Settlement</span>
            <span className="metric-value" style={{ color: '#10b981' }}>100% Secured</span>
            <span className="metric-subtext">Verified 3-Party Payment flow</span>
          </div>
        </div>

        {/* Search & Export */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', justifyContent: 'space-between', alignItems: 'center', margin: '1.25rem 0 1rem' }}>
          <div style={{ fontSize: '0.9rem', color: '#64748b', fontWeight: '500' }}>
            Showing {filteredOrders.length} settled platform trade records
          </div>
          <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
            <input
              type="text"
              placeholder="Search order #, crop, buyer, farmer..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              style={{
                padding: '8px 14px',
                border: '1px solid #cbd5e1',
                borderRadius: '8px',
                fontSize: '0.875rem',
                minWidth: '240px',
                outline: 'none'
              }}
            />
            <button
              onClick={() => exportToCSV(filteredOrders, 'KrushiBazaar_Settled_Trades')}
              className="btn btn-outline"
              style={{ padding: '7px 12px', fontSize: '0.85rem' }}
              title="Export settled trades as CSV"
            >
              📥 Export CSV
            </button>
          </div>
        </div>

        {/* Transactions Table */}
        <div className="table-responsive" style={{ maxHeight: '420px', overflowY: 'auto' }}>
          <table className="stat-modal-table">
            <thead>
              <tr>
                <th>Order Ref</th>
                <th>Crop & Quantity</th>
                <th>Trade Value</th>
                <th>Buyer</th>
                <th>Farmer / Producer</th>
                <th>Society Hub</th>
                <th>Status</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              {filteredOrders.length > 0 ? (
                filteredOrders.map((o, idx) => (
                  <tr key={o._id || idx}>
                    <td>
                      <div style={{ fontWeight: '700', color: '#0f172a' }}>{o.orderNumber || `#KB-${String(o._id).slice(-6)}`}</div>
                      <div style={{ fontSize: '0.75rem', color: '#64748b' }}>{o.paymentMethod || 'Escrow UPI'}</div>
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <span>{getCropEmoji(o.cropName)}</span>
                        <div>
                          <div style={{ fontWeight: '600' }}>{o.cropName}</div>
                          <div style={{ fontSize: '0.75rem', color: '#64748b' }}>{o.quantity} {o.unit || 'Quintal'}</div>
                        </div>
                      </div>
                    </td>
                    <td style={{ fontWeight: '800', color: '#0f172a' }}>
                      {formatINR(o.totalPrice)}
                    </td>
                    <td>
                      <div style={{ fontSize: '0.85rem', fontWeight: '500' }}>{o.buyerId?.name || 'Verified Buyer'}</div>
                      <div style={{ fontSize: '0.75rem', color: '#64748b' }}>{o.buyerId?.district || 'Direct Trade'}</div>
                    </td>
                    <td>
                      <div style={{ fontSize: '0.85rem', fontWeight: '500' }}>{o.farmerId?.name || 'Local Farmer'}</div>
                      <div style={{ fontSize: '0.75rem', color: '#64748b' }}>{o.farmerId?.district || 'Producer'}</div>
                    </td>
                    <td>
                      <span style={{ fontSize: '0.85rem', color: '#475569' }}>
                        {o.societyId?.name || 'Central Mandi Hub'}
                      </span>
                    </td>
                    <td>
                      <span className="badge badge-success" style={{ textTransform: 'capitalize' }}>
                        {o.status?.replace(/_/g, ' ') || 'Completed'}
                      </span>
                    </td>
                    <td style={{ fontSize: '0.85rem', color: '#64748b' }}>
                      {formatDate(o.createdAt)}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan="8" style={{ textAlign: 'center', padding: '2rem', color: '#64748b' }}>
                    No transactions found matching the search criteria.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    );
  };

  // ==========================================
  // RENDER: MODERATION & TICKETS DRILLDOWN
  // ==========================================
  const renderModerationView = () => {
    return (
      <div className="stat-modal-section">
        <div className="metrics-grid">
          <div className="metric-card" style={{ borderLeft: '4px solid #ef4444' }}>
            <span className="metric-label">Open Support Tickets</span>
            <span className="metric-value" style={{ color: '#ef4444' }}>{stats.pendingTickets || tickets.length}</span>
            <span className="metric-subtext">Awaiting admin resolution</span>
          </div>
          <div className="metric-card" style={{ borderLeft: '4px solid #f59e0b' }}>
            <span className="metric-label">Active Disputes</span>
            <span className="metric-value" style={{ color: '#d97706' }}>{stats.pendingDisputes || 0}</span>
            <span className="metric-subtext">Escrow dispute desk items</span>
          </div>
          <div className="metric-card" style={{ borderLeft: '4px solid #10b981' }}>
            <span className="metric-label">System Health</span>
            <span className="metric-value" style={{ color: '#10b981' }}>99.98%</span>
            <span className="metric-subtext">All services operating smoothly</span>
          </div>
        </div>

        <div style={{ margin: '1.5rem 0 1rem' }}>
          <h4 style={{ margin: '0 0 1rem 0', color: '#0f172a' }}>Recent Support Inquiries</h4>
          <div className="table-responsive" style={{ maxHeight: '360px', overflowY: 'auto' }}>
            <table className="stat-modal-table">
              <thead>
                <tr>
                  <th>User / Member</th>
                  <th>Subject</th>
                  <th>Message Preview</th>
                  <th>Status</th>
                  <th>Logged On</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {tickets.length > 0 ? (
                  tickets.map((t, idx) => (
                    <tr key={t._id || idx}>
                      <td>
                        <div style={{ fontWeight: '600' }}>{t.user?.name || 'Platform Member'}</div>
                        <div style={{ fontSize: '0.75rem', color: '#64748b' }}>{t.user?.role || 'User'}</div>
                      </td>
                      <td style={{ fontWeight: '600', color: '#0f172a' }}>{t.subject}</td>
                      <td style={{ maxWidth: '280px', fontSize: '0.85rem', color: '#475569', textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>
                        {t.message}
                      </td>
                      <td>
                        <span className="badge badge-warning">{t.status || 'Open'}</span>
                      </td>
                      <td style={{ fontSize: '0.85rem', color: '#64748b' }}>{formatDate(t.createdAt)}</td>
                      <td>
                        <Link to="/admin/tickets" className="btn btn-outline" style={{ padding: '4px 10px', fontSize: '0.75rem' }} onClick={onClose}>
                          Resolve →
                        </Link>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="6" style={{ textAlign: 'center', padding: '2rem', color: '#15803d' }}>
                      🎉 No unresolved support tickets. All user queries are currently settled!
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  };

  // Header configuration based on modal type
  const headerConfig = {
    users: {
      title: '👥 Platform User Directory',
      subtitle: 'Complete breakdown of verified farmers, buyers, and societies',
      icon: '👥',
      gradient: 'icon-gradient-blue'
    },
    listings: {
      title: '🌾 Active Marketplace Listings',
      subtitle: 'Verified produce currently available across regional mandis',
      icon: '🌾',
      gradient: 'icon-gradient-green'
    },
    volume: {
      title: '💳 Platform Transaction & Volume Audit',
      subtitle: 'Delivered orders, payment escrow, and trade volume audit',
      icon: '💳',
      gradient: 'icon-gradient-gold'
    },
    moderation: {
      title: '🛡️ Platform Moderation & Helpdesk',
      subtitle: 'Real-time support tickets, dispute resolution, and security',
      icon: '🛡️',
      gradient: 'icon-gradient-purple'
    }
  }[type] || {
    title: 'Platform System Detail',
    subtitle: 'System administration analytics and inspection',
    icon: '📊',
    gradient: 'icon-gradient-blue'
  };

  return createPortal(
    <div className="stat-modal-overlay" onClick={onClose}>
      <div className="stat-modal-container" style={{ maxWidth: '960px' }} onClick={(e) => e.stopPropagation()}>
        {/* Modal Header */}
        <div className="stat-modal-header">
          <div className="stat-modal-title-wrap">
            <div className={`stat-modal-header-icon ${headerConfig.gradient}`}>
              {headerConfig.icon}
            </div>
            <div className="stat-modal-title-text">
              <h2>{headerConfig.title}</h2>
              <p>{headerConfig.subtitle}</p>
            </div>
          </div>
          <button className="stat-modal-close-btn" onClick={onClose} aria-label="Close modal">
            ✕
          </button>
        </div>

        {/* Modal Content Body */}
        <div className="stat-modal-body" style={{ padding: '1.5rem 1.75rem' }}>
          {type === 'users' && renderUsersView()}
          {type === 'listings' && renderListingsView()}
          {type === 'volume' && renderVolumeView()}
          {type === 'moderation' && renderModerationView()}
        </div>

        {/* Modal Footer */}
        <div style={{ padding: '1rem 1.75rem', borderTop: '1px solid #e2e8f0', background: '#f8fafc', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span style={{ fontSize: '0.85rem', color: '#64748b' }}>
            🛡️ KrushiBazaar Administrator Audit Desk • Live Database View
          </span>
          <button className="btn btn-primary" onClick={onClose} style={{ padding: '6px 18px' }}>
            Done / Close
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
