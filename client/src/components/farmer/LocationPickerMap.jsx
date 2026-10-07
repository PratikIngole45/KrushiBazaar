import { useEffect, useRef, useState } from 'react';
import axios from 'axios';

export default function LocationPickerMap({ initialCoords, onLocationChange }) {
  const mapRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markerRef = useRef(null);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchError, setSearchError] = useState('');

  // Initialize map
  useEffect(() => {
    if (!mapInstanceRef.current && window.L && mapRef.current) {
      // Default center (can be user's rough location or default to India)
      const center = initialCoords ? [initialCoords.lat, initialCoords.lon] : [20.5937, 78.9629];
      const zoom = initialCoords ? 15 : 5;
      
      mapInstanceRef.current = window.L.map(mapRef.current).setView(center, zoom);

      // Use standard Google Maps Roadmap (like the default mobile app view)
      window.L.tileLayer('https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}', {
        maxZoom: 22,
        attribution: '&copy; Google Maps'
      }).addTo(mapInstanceRef.current);

      // Create a custom draggable marker
      const customIcon = window.L.divIcon({
        className: 'custom-map-marker',
        html: `<div style="background: white; border: 3px solid #ef4444; border-radius: 50%; width: 24px; height: 24px; display: flex; align-items: center; justify-content: center; box-shadow: 0 4px 10px rgba(0,0,0,0.3); font-size: 14px;">📍</div>`,
        iconSize: [24, 24],
        iconAnchor: [12, 12]
      });

      markerRef.current = window.L.marker(center, { 
        icon: customIcon,
        draggable: true 
      }).addTo(mapInstanceRef.current);

      // Handle map click
      mapInstanceRef.current.on('click', (e) => {
        const { lat, lng } = e.latlng;
        updateMarkerAndFetchAddress(lat, lng);
      });

      // Handle marker drag
      markerRef.current.on('dragend', (e) => {
        const marker = e.target;
        const position = marker.getLatLng();
        updateMarkerAndFetchAddress(position.lat, position.lng);
      });
    }

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  // Update map center if initialCoords change (e.g. user clicked "Use My Location" from parent)
  useEffect(() => {
    if (mapInstanceRef.current && markerRef.current && initialCoords) {
      const { lat, lon } = initialCoords;
      const currentPos = markerRef.current.getLatLng();
      if (currentPos.lat !== lat || currentPos.lng !== lon) {
        const newLatLng = window.L.latLng(lat, lon);
        markerRef.current.setLatLng(newLatLng);
        mapInstanceRef.current.setView(newLatLng, 15);
      }
    }
  }, [initialCoords]);

  const updateMarkerAndFetchAddress = async (lat, lng) => {
    if (markerRef.current) {
      markerRef.current.setLatLng([lat, lng]);
    }
    
    setLoading(true);
    try {
      const { data } = await axios.get(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&accept-language=en`);
      const addr = data.address || {};
      
      const locationData = {
        lat,
        lon: lng,
        address: data.display_name || '',
        state: addr.state || '',
        district: addr.state_district?.replace(' District', '') || addr.county?.replace(' District', '') || '',
        taluka: addr.county || '',
        village: addr.village || addr.suburb || addr.town || addr.city || ''
      };
      
      onLocationChange(locationData);
    } catch (err) {
      console.error('Failed to fetch address from coordinates', err);
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    
    setLoading(true);
    try {
      const { data } = await axios.get(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(searchQuery)}&limit=1&accept-language=en`);
      if (data && data.length > 0) {
        const result = data[0];
        const newLat = parseFloat(result.lat);
        const newLon = parseFloat(result.lon);
        
        if (mapInstanceRef.current && markerRef.current) {
          const newLatLng = window.L.latLng(newLat, newLon);
          markerRef.current.setLatLng(newLatLng);
          mapInstanceRef.current.setView(newLatLng, 14);
          updateMarkerAndFetchAddress(newLat, newLon);
          setSearchError('');
        }
      } else {
        setSearchError('Location not found. Try a different search term.');
      }
    } catch (err) {
      console.error('Search failed', err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ position: 'relative', marginTop: '12px' }}>
      
      <form onSubmit={handleSearch} style={{ display: 'flex', gap: '8px', marginBottom: '12px' }}>
        <input 
          type="text" 
          className="form-input" 
          placeholder="🔍 Search for your village, city, or pincode..." 
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          style={{ flex: 1, padding: '10px 16px', borderRadius: '8px', border: '1px solid #d1d5db' }}
        />
        <button type="submit" className="btn btn-primary" style={{ padding: '0 20px', borderRadius: '8px', backgroundColor: '#10b981', color: 'white', border: 'none', cursor: 'pointer' }} disabled={loading}>
          {loading ? 'Searching...' : 'Search'}
        </button>
      </form>
      
      {searchError && (
        <div style={{ padding: '8px 12px', backgroundColor: '#fee2e2', color: '#b91c1c', borderRadius: '6px', fontSize: '0.85rem', marginBottom: '12px' }}>
          {searchError}
        </div>
      )}

      <div ref={mapRef} style={{ height: '350px', width: '100%', borderRadius: '12px', overflow: 'hidden', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)' }}></div>
      
      {loading && (
        <div style={{
          position: 'absolute', top: 'calc(50% + 24px)', left: '50%', transform: 'translate(-50%, -50%)',
          background: 'white', padding: '10px 20px', borderRadius: '30px',
          boxShadow: '0 10px 25px rgba(0,0,0,0.2)', zIndex: 1000,
          fontWeight: 600, fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: '10px',
          color: '#111827'
        }}>
          <div className="spinner" style={{ width: 16, height: 16, borderWidth: 2, borderTopColor: '#10b981', borderRightColor: '#10b981', borderRadius: '50%', animation: 'spin 1s linear infinite' }}></div>
          Finding exact address...
        </div>
      )}
      
      <div style={{
        position: 'absolute', bottom: 20, left: '50%', transform: 'translateX(-50%)',
        background: 'rgba(255, 255, 255, 0.95)', padding: '12px 20px', borderRadius: '12px',
        boxShadow: '0 4px 15px rgba(0,0,0,0.15)', zIndex: 1000, width: 'max-content',
        fontSize: '0.9rem', color: '#374151', textAlign: 'center', backdropFilter: 'blur(8px)',
        border: '1px solid #f3f4f6'
      }}>
        👆 <b>Drag the pin</b> or <b>click anywhere</b> to set exact location
      </div>
    </div>
  );
}
