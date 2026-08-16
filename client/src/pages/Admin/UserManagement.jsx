import { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../../context/AuthContext';
import './AdminDashboard.css';

export default function UserManagement() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState(''); // '', 'farmer', 'buyer'

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const token = JSON.parse(localStorage.getItem('krushibazaar_user'))?.token;
      const url = filter ? `${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/admin/users?role=${filter}` : `${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/admin/users`;
      const { data } = await axios.get(url, {
        headers: { Authorization: `Bearer ${token}` }
      });
      setUsers(data);
    } catch (error) {
      console.error('Failed to fetch users', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, [filter]);

  const toggleStatus = async (userId) => {
    try {
      const token = JSON.parse(localStorage.getItem('krushibazaar_user'))?.token;
      const { data } = await axios.put(`${import.meta.env.VITE_API_URL || 'http://localhost:5000/api'}/admin/users/${userId}/status`, {}, {
        headers: { Authorization: `Bearer ${token}` }
      });

      // Update local state
      setUsers(prev => prev.map(u => u._id === userId ? { ...u, isActive: data.isActive } : u));
    } catch (error) {
      console.error('Failed to toggle user status', error);
      alert(error.response?.data?.message || 'Failed to update user status');
    }
  };

  return (
    <div className="admin-users-page animate-fade-in">
      <div className="page-header" style={{ marginBottom: 'var(--space-6)' }}>
        <h1 className="page-title">👥 User Management</h1>
        <p className="page-subtitle">View and moderate all registered platform users</p>
      </div>

      <div className="premium-table-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 'var(--space-4)' }}>
          <select className="form-select" style={{ width: '200px' }} value={filter} onChange={e => setFilter(e.target.value)}>
            <option value="">All Users</option>
            <option value="farmer">Farmers</option>
            <option value="buyer">Buyers</option>
            <option value="society">Societies</option>
            <option value="industry">Industries</option>
          </select>
        </div>

        {loading ? (
          <div className="spinner" style={{ margin: '40px auto' }}></div>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table className="premium-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Role</th>
                  <th>Mobile</th>
                  <th>Joined</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.length > 0 ? users.map(u => (
                  <tr key={u._id}>
                    <td style={{ fontWeight: 600 }}>{u.name || 'Unnamed User'}</td>
                    <td>
                      <span className={`badge ${u.role === 'farmer' ? 'badge-premium-green' : u.role === 'buyer' ? 'badge-premium-blue' : u.role === 'society' ? 'badge-premium-purple' : 'badge-premium-orange'}`}>
                        {u.role.toUpperCase()}
                      </span>
                    </td>
                    <td>{u.mobileNumber}</td>
                    <td>{new Date(u.createdAt).toLocaleDateString()}</td>
                    <td>
                      {u.isActive ? (
                        <span style={{ color: 'var(--green-600)', fontWeight: 600 }}>Active</span>
                      ) : (
                        <span style={{ color: 'var(--error)', fontWeight: 600 }}>Suspended</span>
                      )}
                    </td>
                    <td>
                      <button
                        className={`btn btn-sm ${u.isActive ? 'btn-outline' : 'btn-accent'}`}
                        onClick={() => toggleStatus(u._id)}
                        disabled={u._id === currentUser?._id}
                      >
                        {u.isActive ? 'Suspend' : 'Activate'}
                      </button>
                    </td>
                  </tr>
                )) : (
                  <tr>
                    <td colSpan="6" style={{ padding: '20px', textAlign: 'center', color: 'var(--text-secondary)' }}>
                      No users found.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
