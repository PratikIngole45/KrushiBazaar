import { useState, useEffect } from 'react';
import axios from 'axios';
import './WeatherWidget.css';

export default function WeatherWidget() {
  const [weather, setWeather] = useState(null);
  const [locationName, setLocationName] = useState('Local');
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

        // Fetch Location Name
        try {
          const locRes = await axios.get(`https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=en`);
          if (locRes.data && locRes.data.city) {
            setLocationName(locRes.data.city);
          } else if (locRes.data && locRes.data.locality) {
            setLocationName(locRes.data.locality);
          }
        } catch (locErr) {
          console.error("Reverse geocoding failed", locErr);
        }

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
      <div className="weather-loading">
        <div className="spinner"></div>
      </div>
    );
  }

  if (error || !weather) {
    return (
      <div className="weather-error">
        <p style={{ margin: 0, color: '#f59e0b', fontWeight: 600 }}>⚠️ Unable to load weather.</p>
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
  if (precipitation > 10) alertMsg = "Heavy rain expected today. Ensure proper drainage.";
  else if (todayMax > 38) alertMsg = "High temperature warning. Increase irrigation frequency.";
  else if (current.wind_speed_10m > 30) alertMsg = "Strong winds detected. Secure tall crops.";

  return (
    <div className="weather-widget">
      <div className="weather-header">
        <svg fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.243-4.243a8 8 0 1111.314 0z"></path>
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"></path>
        </svg>
        {locationName} Weather
      </div>
      
      <div className="weather-body">
        <div className="weather-main">
          <div className="weather-icon">{icon}</div>
          <div>
            <div className="weather-temp">
              {Math.round(current.temperature_2m)}°
            </div>
            <div className="weather-desc">
              {desc} • Feels like {Math.round(current.apparent_temperature)}°
            </div>
          </div>
        </div>
        
        <div className="weather-details">
          <div className="weather-details-row">
            <div>H: <span>{Math.round(todayMax)}°</span></div>
            <div>L: <span>{Math.round(todayMin)}°</span></div>
          </div>
          <div>Humidity: <span>{current.relative_humidity_2m}%</span></div>
          <div>Wind: <span>{Math.round(current.wind_speed_10m)} km/h</span></div>
        </div>
      </div>

      {alertMsg && (
        <div className="weather-alert">
          <div className="weather-alert-icon">⚠️</div>
          <div>{alertMsg}</div>
        </div>
      )}
    </div>
  );
}
