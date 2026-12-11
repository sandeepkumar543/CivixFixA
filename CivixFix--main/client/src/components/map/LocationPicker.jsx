import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, useMapEvents, useMap } from 'react-leaflet';
import { MapPin, Navigation, X, AlertCircle } from 'lucide-react';
import '../../utils/leafletConfig';

const DEFAULT_CENTER = [12.9716, 77.5946];

function MapClickHandler({ onLocationSelect }) {
  useMapEvents({
    click(e) {
      onLocationSelect(e.latlng.lat, e.latlng.lng);
    }
  });
  return null;
}

function ChangeView({ center }) {
  const map = useMap();
  useEffect(() => {
    if (center) {
      map.setView(center, 15);
    }
  }, [center, map]);
  return null;
}

export const LocationPicker = ({ value, onChange, address, onAddressChange }) => {
  const [position, setPosition] = useState(
    value?.latitude && value?.longitude && (value.latitude !== 0 || value.longitude !== 0)
      ? [value.latitude, value.longitude]
      : null
  );
  const [mapCenter, setMapCenter] = useState(position || DEFAULT_CENTER);
  const [geoLoading, setGeoLoading] = useState(false);
  const [geoError, setGeoError] = useState('');

  useEffect(() => {
    if (value?.latitude && value?.longitude && (value.latitude !== 0 || value.longitude !== 0)) {
      const pos = [value.latitude, value.longitude];
      setPosition(pos);
      setMapCenter(pos);
    }
  }, [value?.latitude, value?.longitude]);

  const handleSelect = (lat, lng) => {
    const newPos = [lat, lng];
    setPosition(newPos);
    setMapCenter(newPos);
    setGeoError('');
    if (onChange) {
      onChange({ latitude: lat, longitude: lng, address: address || '' });
    }
  };

  const handleGetCurrentLocation = () => {
    if (!navigator.geolocation) {
      setGeoError('Geolocation is not supported by your browser.');
      return;
    }

    setGeoLoading(true);
    setGeoError('');

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGeoLoading(false);
        const lat = pos.coords.latitude;
        const lng = pos.coords.longitude;
        handleSelect(lat, lng);
      },
      (err) => {
        setGeoLoading(false);
        if (err.code === 1) {
          setGeoError('Location permission denied. Please click on the map to set location manually.');
        } else if (err.code === 2) {
          setGeoError('Location unavailable. Please select location manually on map.');
        } else {
          setGeoError('Failed to retrieve location. Please select on map.');
        }
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 0 }
    );
  };

  const handleClearLocation = () => {
    setPosition(null);
    setGeoError('');
    if (onChange) {
      onChange({ latitude: 0, longitude: 0, address: '' });
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="block text-sm font-semibold text-gray-700">
          Complaint Location <span className="text-rose-500">*</span>
        </label>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleGetCurrentLocation}
            disabled={geoLoading}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-brand-700 bg-brand-50 hover:bg-brand-100 rounded-lg transition-colors border border-brand-200 disabled:opacity-50"
          >
            <Navigation className={`w-3.5 h-3.5 ${geoLoading ? 'animate-spin' : ''}`} />
            {geoLoading ? 'Detecting GPS...' : '📍 Use My Current Location'}
          </button>
          {position && (
            <button
              type="button"
              onClick={handleClearLocation}
              className="inline-flex items-center gap-1 text-xs font-medium text-gray-600 hover:text-rose-600 bg-gray-100 px-2.5 py-1.5 rounded-lg transition-colors"
            >
              <X className="w-3.5 h-3.5" />
              Clear
            </button>
          )}
        </div>
      </div>

      {geoError && (
        <div className="flex items-center gap-2 p-3 text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg">
          <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
          <span>{geoError}</span>
        </div>
      )}

      {/* Interactive Leaflet Map Container */}
      <div className="relative w-full h-64 sm:h-72 rounded-xl overflow-hidden border border-gray-200 shadow-inner z-0">
        <MapContainer
          center={mapCenter}
          zoom={13}
          scrollWheelZoom={true}
          style={{ height: '100%', width: '100%' }}
        >
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <ChangeView center={mapCenter} />
          <MapClickHandler onLocationSelect={handleSelect} />
          {position && <Marker position={position} />}
        </MapContainer>
        <div className="absolute bottom-2 left-2 z-[400] bg-white/90 backdrop-blur text-[11px] px-2.5 py-1 rounded-md shadow border border-gray-200 text-gray-600">
          💡 Click on the map to place/move location pin
        </div>
      </div>

      {/* Selected Coordinates & Address Field */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
        <div className="p-2.5 bg-gray-50 rounded-lg border border-gray-200 flex items-center justify-between">
          <span className="text-gray-500 font-medium">Latitude:</span>
          <span className="font-mono text-gray-800 font-bold">
            {position ? position[0].toFixed(6) : 'Not selected'}
          </span>
        </div>
        <div className="p-2.5 bg-gray-50 rounded-lg border border-gray-200 flex items-center justify-between">
          <span className="text-gray-500 font-medium">Longitude:</span>
          <span className="font-mono text-gray-800 font-bold">
            {position ? position[1].toFixed(6) : 'Not selected'}
          </span>
        </div>
      </div>

      {onAddressChange && (
        <div>
          <label className="block text-xs font-semibold text-gray-600 mb-1">
            Street Address / Landmark <span className="text-rose-500">*</span>
          </label>
          <input
            type="text"
            value={address || ''}
            onChange={(e) => {
              onAddressChange(e.target.value);
              if (onChange && position) {
                onChange({ latitude: position[0], longitude: position[1], address: e.target.value });
              }
            }}
            placeholder="e.g., 5th Cross Rd, near City Bus Stop"
            className="w-full px-3 py-2 text-sm rounded-lg border border-gray-300 bg-white text-gray-900 focus:ring-2 focus:ring-brand-500 focus:outline-none"
          />
        </div>
      )}
    </div>
  );
};
