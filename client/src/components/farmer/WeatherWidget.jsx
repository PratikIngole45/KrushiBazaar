import { useState, useEffect } from 'react';
import axios from 'axios';

export default function WeatherWidget() {
  const [weather, setWeather] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchWeather = async (lat, lon) => {
      try {
        // Use Open-Meteo API (Free, no API key required)
        const { data } = await axios.get(
          `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,rain,showers,snowfall,weather_code,cloud_cover,pressure_msl,surface_pressure,wind_speed_10m,wind_direction_10m,wind_gusts_10m&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum&timezone=auto`
        );
        setWeather(data);
      } catch (err) {
        setError('Failed to load weather data');
        console.error(err);
      } finally {
        setLoading(false);
      }
    };

    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          fetchWeather(position.coords.latitude, position.coords.longitude);
        },
        () => {
          // Fallback to Akola, Maharashtra coordinates if permission denied
          fetchWeather(20.7003, 77.0080);
        }
      );
    } else {
      fetchWeather(20.7003, 77.0080);
    }
  }, []);

  if (loading) {
    return (
      <div className="card" style={{ display: 'flex', justifyContent: 'center', padding: 'var(--space-6)' }}>
        <div className="spinner"></div>
      </div>
    );
  }

  if (error || !weather) {
    return (
      <div className="card" style={{ padding: 'var(--space-4)', background: '#fff3e0', borderLeft: '4px solid #ff9800' }}>
        <p style={{ margin: 0 }}>⚠️ Unable to load weather. Using default location.</p>
      </div>
    );
  }

  const current = weather.current;
  const todayMax = weather.daily?.temperature_2m_max?.[0];
  const todayMin = weather.daily?.temperature_2m_min?.[0];
  const precipitation = weather.daily?.precipitation_sum?.[0];

  // Map WMO weather codes to simple descriptions and icons
  // 0: Clear, 1-3: Partly Cloudy, 45-48: Fog, 51-55: Drizzle, 61-65: Rain, 71-75: Snow, 95-99: Thunderstorm
  let icon = '☀️';
  let desc = 'Clear Sky';
  const code = current.weather_code;
  if (code >= 1 && code <= 3) { icon = '⛅'; desc = 'Partly Cloudy'; }
  else if (code >= 45 && code <= 48) { icon = '🌫️'; desc = 'Foggy'; }
  else if (code >= 51 && code <= 67) { icon = '🌧️'; desc = 'Rain'; }
  else if (code >= 71 && code <= 77) { icon = '❄️'; desc = 'Snow'; }
  else if (code >= 95 && code <= 99) { icon = '⛈️'; desc = 'Thunderstorm'; }

  // Simple Agricultural Alert logic
  let alertMsg = null;
  if (precipitation > 10) alertMsg = "🌧️ Heavy rain expected today. Ensure proper drainage.";
  else if (todayMax > 38) alertMsg = "🔥 High temperature warning. Increase irrigation frequency.";
  else if (current.wind_speed_10m > 30) alertMsg = "💨 Strong winds detected. Secure tall crops.";

  return (
    <div className="card" style={{ background: 'linear-gradient(to right bottom, #e3f2fd, #bbdefb)', border: 'none' }}>
      <h3 style={{ margin: '0 0 var(--space-3) 0', display: 'flex', alignItems: 'center', gap: '8px' }}>
        🌤️ Local Weather
      </h3>
      
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-4)' }}>
          <div style={{ fontSize: '3rem', lineHeight: 1 }}>{icon}</div>
          <div>
            <div style={{ fontSize: '2rem', fontWeight: 700, color: '#1565c0' }}>
              {current.temperature_2m}°C
            </div>
            <div style={{ fontSize: '0.9rem', color: '#1976d2', fontWeight: 500 }}>
              {desc} • Feels like {current.apparent_temperature}°C
            </div>
          </div>
        </div>
        
        <div style={{ textAlign: 'right', fontSize: '0.9rem', color: '#1565c0' }}>
          <div>H: <strong>{todayMax}°C</strong> L: <strong>{todayMin}°C</strong></div>
          <div>Humidity: <strong>{current.relative_humidity_2m}%</strong></div>
          <div>Wind: <strong>{current.wind_speed_10m} km/h</strong></div>
        </div>
      </div>

      {alertMsg && (
        <div style={{ marginTop: 'var(--space-3)', padding: 'var(--space-2) var(--space-3)', background: 'rgba(255,255,255,0.7)', borderRadius: 'var(--radius-sm)', fontSize: '0.9rem', fontWeight: 500, color: '#d32f2f' }}>
          {alertMsg}
        </div>
      )}
    </div>
  );
}
