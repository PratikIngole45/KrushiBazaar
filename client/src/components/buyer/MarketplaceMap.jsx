import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { cropCategories } from '../../data/mockData';

export default function MarketplaceMap({ listings, userLocation }) {
  const mapRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const markersRef = useRef([]);
  const navigate = useNavigate();

  useEffect(() => {
    // Initialize map
    if (!mapInstanceRef.current && window.L && mapRef.current) {
      // Default to Akola, MH if no location
      const defaultCenter = [20.7003, 77.0080];
      const center = userLocation ? [userLocation.lat, userLocation.lng] : defaultCenter;
      
      mapInstanceRef.current = window.L.map(mapRef.current).setView(center, userLocation ? 10 : 7);

      window.L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
      }).addTo(mapInstanceRef.current);

      if (userLocation) {
        // Add user location marker
        window.L.circleMarker([userLocation.lat, userLocation.lng], {
          radius: 8,
          fillColor: "#1e88e5",
          color: "#fff",
          weight: 2,
          opacity: 1,
          fillOpacity: 0.8
        }).addTo(mapInstanceRef.current).bindPopup("<b>You are here</b>");
      }
    }

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, [userLocation]);

  useEffect(() => {
    if (!mapInstanceRef.current || !window.L) return;

    // Clear existing markers
    markersRef.current.forEach(marker => marker.remove());
    markersRef.current = [];

    // Add new markers for listings
    const bounds = window.L.latLngBounds();
    let hasValidPoints = false;

    listings.forEach(listing => {
      const coords = listing.pickupLocation?.coordinates?.coordinates;
      if (coords && coords.length === 2) {
        const lat = coords[1];
        const lng = coords[0];
        const categoryIcon = cropCategories.find(c => listing.cropCategory.toLowerCase().includes(c.name.toLowerCase().split(' ')[0]))?.icon || '🌱';
        
        // Custom HTML marker
        const icon = window.L.divIcon({
          className: 'custom-map-marker',
          html: `<div style="background: white; border: 2px solid #2e7d32; border-radius: 50%; width: 36px; height: 36px; display: flex; align-items: center; justify-content: center; font-size: 1.2rem; box-shadow: 0 2px 5px rgba(0,0,0,0.3);">${categoryIcon}</div>`,
          iconSize: [36, 36],
          iconAnchor: [18, 18],
          popupAnchor: [0, -18]
        });

        const marker = window.L.marker([lat, lng], { icon })
          .addTo(mapInstanceRef.current);
          
        // Create popup content
        const popupContent = document.createElement('div');
        popupContent.className = 'map-popup-card';
        popupContent.innerHTML = `
          <h4 style="margin: 0 0 5px; color: #2e7d32;">${listing.cropName}</h4>
          <p style="margin: 0 0 5px; font-size: 0.9rem;">₹${listing.expectedPrice}/${listing.unit} &bull; ${listing.quantity} ${listing.unit}</p>
          <p style="margin: 0 0 10px; font-size: 0.8rem; color: #666;">${listing.farmerId?.fullName || 'Farmer'}</p>
          <button class="btn btn-sm btn-primary" style="width: 100%; padding: 4px; font-size: 0.8rem;">View Details</button>
        `;

        // Handle button click inside popup
        popupContent.querySelector('button').addEventListener('click', () => {
          navigate(`/buyer/crop/${listing._id}`);
        });

        marker.bindPopup(popupContent);
        markersRef.current.push(marker);
        
        bounds.extend([lat, lng]);
        hasValidPoints = true;
      }
    });

    if (hasValidPoints && !userLocation) {
      mapInstanceRef.current.fitBounds(bounds, { padding: [50, 50], maxZoom: 12 });
    }
  }, [listings, navigate, userLocation]);

  return <div ref={mapRef} style={{ height: '600px', width: '100%', borderRadius: '12px', zIndex: 1 }}></div>;
}
