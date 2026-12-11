import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, useMapEvents } from 'react-leaflet';
import L from 'leaflet';
import { MapPin, Navigation } from 'lucide-react';

// Custom Leaflet marker icon fix
const defaultIcon = L.icon({
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png',
  iconSize: [25, 41],
  iconAnchor: [12, 41]
});

function MapClickHandler({ onLocationSelect }) {
  useMapEvents({
    click(e) {
      onLocationSelect(e.latlng.lat, e.latlng.lng);
    }
  });
  return null;
}

export const LocationPickerMap = ({ initialLat = 40.748817, initialLng = -73.98513, onLocationChange }) => {
  const [position, setPosition] = useState([initialLat, initialLng]);
  const [address, setAddress] = useState('');
  const [geocoding, setGeocoding] = useState(false);

  const fetchAddress = async (lat, lng) => {
    setGeocoding(true);
    try {
      const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}`);
      const data = await res.json();
      const addr = data.display_name || `${lat.toFixed(5)}, ${lng.toFixed(5)}`;
      setAddress(addr);
      onLocationChange({ lat, lng, address: addr });
    } catch (err) {
      const fallback = `Coordinates: ${lat.toFixed(5)}, ${lng.toFixed(5)}`;
      setAddress(fallback);
      onLocationChange({ lat, lng, address: fallback });
    } finally {
      setGeocoding(false);
    }
  };

  useEffect(() => {
    fetchAddress(initialLat, initialLng);
  }, []);

  const handleSelect = (lat, lng) => {
    setPosition([lat, lng]);
    fetchAddress(lat, lng);
  };

  const handleUseGPS = () => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition((pos) => {
        handleSelect(pos.coords.latitude, pos.coords.longitude);
      });
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between text-xs text-slate-300">
        <span className="flex items-center gap-1.5 font-medium text-slate-300">
          <MapPin className="w-4 h-4 text-blue-400" /> Click on the map to pin issue location:
        </span>
        <button
          type="button"
          onClick={handleUseGPS}
          className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-blue-600/20 hover:bg-blue-600/30 text-blue-400 border border-blue-500/30 font-semibold transition-colors"
        >
          <Navigation className="w-3.5 h-3.5" /> Use Current GPS
        </button>
      </div>

      <div className="h-64 w-full rounded-2xl overflow-hidden border border-slate-700 shadow-inner relative">
        <MapContainer center={position} zoom={14} scrollWheelZoom={false} style={{ height: '100%', width: '100%' }}>
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <Marker position={position} icon={defaultIcon} />
          <MapClickHandler onLocationSelect={handleSelect} />
        </MapContainer>
      </div>

      {address && (
        <div className="p-3 rounded-xl bg-slate-800/80 border border-slate-700 text-xs">
          <span className="font-bold text-blue-400">Selected Address: </span>
          <span className="text-slate-200">{geocoding ? 'Detecting address...' : address}</span>
        </div>
      )}
    </div>
  );
};
