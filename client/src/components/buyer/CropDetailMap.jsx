import { useEffect, useRef, useState } from 'react';

export default function CropDetailMap({ pickupCoordinates }) {
  const mapRef = useRef(null);
  const mapInstanceRef = useRef(null);
  const routeLayerRef = useRef(null);
  
  const [buyerLocation, setBuyerLocation] = useState(null);
  const [routeInfo, setRouteInfo] = useState({ distanceKm: null, durationMins: null });
  const [error, setError] = useState(null);

  // Destructure pickup coordinates
  const farmerLat = pickupCoordinates[1];
  const farmerLng = pickupCoordinates[0];

  useEffect(() => {
    // Request user location
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          setBuyerLocation({
            lat: position.coords.latitude,
            lng: position.coords.longitude
          });
        },
        (err) => {
          console.warn("Geolocation denied or failed:", err);
          setError("Could not get your location for routing.");
        }
      );
    } else {
      setError("Geolocation is not supported by your browser.");
    }
  }, []);

  useEffect(() => {
    if (!mapInstanceRef.current && window.L && mapRef.current) {
      mapInstanceRef.current = window.L.map(mapRef.current).setView([farmerLat, farmerLng], 12);

      // Use standard Google Maps Roadmap
      window.L.tileLayer('https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}', {
        maxZoom: 22,
        attribution: '&copy; Google Maps'
      }).addTo(mapInstanceRef.current);

      // Add Farmer Marker
      const farmerIcon = window.L.divIcon({
        className: 'custom-map-marker',
        html: `<div style="background: white; border: 2px solid #2e7d32; border-radius: 50%; width: 30px; height: 30px; display: flex; align-items: center; justify-content: center; font-size: 1rem; box-shadow: 0 2px 5px rgba(0,0,0,0.3);">📍</div>`,
        iconSize: [30, 30],
        iconAnchor: [15, 15]
      });

      window.L.marker([farmerLat, farmerLng], { icon: farmerIcon })
        .addTo(mapInstanceRef.current)
        .bindPopup("<b>Pickup Location</b>").openPopup();
    }

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, [farmerLat, farmerLng]);

  useEffect(() => {
    if (!buyerLocation || !mapInstanceRef.current || !window.L) return;

    // Add Buyer Marker
    const buyerIcon = window.L.divIcon({
      className: 'custom-map-marker',
      html: `<div style="background: #1e88e5; border: 2px solid white; border-radius: 50%; width: 24px; height: 24px; box-shadow: 0 2px 5px rgba(0,0,0,0.3);"></div>`,
      iconSize: [24, 24],
      iconAnchor: [12, 12]
    });

    window.L.marker([buyerLocation.lat, buyerLocation.lng], { icon: buyerIcon })
      .addTo(mapInstanceRef.current)
      .bindPopup("<b>Your Location</b>");

    // Fetch Route from OSRM
    const fetchRoute = async () => {
      try {
        const url = `https://router.project-osrm.org/route/v1/driving/${buyerLocation.lng},${buyerLocation.lat};${farmerLng},${farmerLat}?overview=full&geometries=geojson`;
        const response = await fetch(url);
        const data = await response.json();

        if (data.code === 'Ok' && data.routes.length > 0) {
          const route = data.routes[0];
          
          setRouteInfo({
            distanceKm: (route.distance / 1000).toFixed(1),
            durationMins: Math.ceil(route.duration / 60)
          });

          if (routeLayerRef.current) {
            mapInstanceRef.current.removeLayer(routeLayerRef.current);
          }

          // Draw the route
          routeLayerRef.current = window.L.geoJSON(route.geometry, {
            style: {
              color: '#1e88e5',
              weight: 4,
              opacity: 0.7,
              dashArray: '10, 5'
            }
          }).addTo(mapInstanceRef.current);

          // Fit bounds to show both markers
          const bounds = window.L.latLngBounds([
            [farmerLat, farmerLng],
            [buyerLocation.lat, buyerLocation.lng]
          ]);
          mapInstanceRef.current.fitBounds(bounds, { padding: [50, 50] });
        }
      } catch (err) {
        console.error("Error fetching route:", err);
      }
    };

    fetchRoute();
  }, [buyerLocation, farmerLat, farmerLng]);

  return (
    <div className="crop-detail-map-container" style={{ position: 'relative' }}>
      <div ref={mapRef} style={{ height: '300px', width: '100%', borderRadius: 'var(--radius-md)', zIndex: 1 }}></div>
      
      {routeInfo.distanceKm && (
        <div className="route-stats-overlay card-glass" style={{
          position: 'absolute', top: '10px', left: '10px', zIndex: 2, padding: '10px 15px', borderRadius: '8px'
        }}>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Driving Distance</div>
          <div style={{ fontSize: '1.2rem', fontWeight: 700, color: 'var(--green-800)' }}>{routeInfo.distanceKm} km</div>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>~{routeInfo.durationMins} mins</div>
        </div>
      )}

      {error && !routeInfo.distanceKm && (
        <div style={{ position: 'absolute', bottom: '10px', left: '10px', zIndex: 2, background: 'rgba(255,255,255,0.9)', padding: '5px 10px', borderRadius: '4px', fontSize: '0.8rem', color: 'var(--error)' }}>
          {error}
        </div>
      )}
      
      <div style={{ marginTop: '10px', display: 'flex', gap: '10px' }}>
        <a 
          href={`https://www.google.com/maps/dir/?api=1&origin=${buyerLocation ? `${buyerLocation.lat},${buyerLocation.lng}` : ''}&destination=${farmerLat},${farmerLng}&travelmode=driving`} 
          target="_blank" 
          rel="noreferrer" 
          className="btn btn-outline btn-sm"
          style={{ width: '100%' }}
        >
          🧭 Open in Google Maps
        </a>
      </div>
    </div>
  );
}
