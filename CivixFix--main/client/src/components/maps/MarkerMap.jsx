import React from 'react';
import { MapContainer, TileLayer, Marker, Popup } from 'react-leaflet';
import L from 'leaflet';
import { Link } from 'react-router-dom';
import { StatusBadge, PriorityBadge } from '../common/Badge';

const createCustomIcon = (status) => {
  let color = '#3b82f6'; // default blue
  if (status === 'SUBMITTED') color = '#f59e0b';
  if (status === 'IN_PROGRESS') color = '#2563eb';
  if (status === 'RESOLVED_PENDING_VERIFICATION') color = '#10b981';
  if (status === 'CLOSED') color = '#64748b';

  return L.divIcon({
    className: 'custom-map-pin',
    html: `<div style="background-color: ${color}; width: 18px; height: 18px; border-radius: 50%; border: 3px solid white; box-shadow: 0 0 10px ${color};"></div>`,
    iconSize: [20, 20],
    iconAnchor: [10, 10]
  });
};

export const MarkerMap = ({ complaints = [], center = [40.748817, -73.98513], zoom = 12 }) => {
  return (
    <div className="h-full w-full rounded-2xl overflow-hidden border border-gray-200 shadow-lg min-h-[350px] relative z-0">
      <MapContainer center={center} zoom={zoom} scrollWheelZoom={false} style={{ height: '100%', width: '100%' }}>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        {complaints.map((c) => {
          const coords = c.location?.coordinates;
          if (!coords || coords.length < 2) return null;
          // Leaflet takes [latitude, longitude], MongoDB stores [longitude, latitude]
          const lat = coords[1];
          const lng = coords[0];

          return (
            <Marker key={c._id} position={[lat, lng]} icon={createCustomIcon(c.status)}>
              <Popup>
                <div className="p-1 space-y-2 min-w-[200px]">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-mono text-brand-600 font-bold">#{c.ticketId}</span>
                    <PriorityBadge priority={c.priority} />
                  </div>
                  <h4 className="text-xs font-bold text-gray-900 line-clamp-1">{c.title}</h4>
                  <p className="text-[11px] text-gray-600 line-clamp-2">{c.location?.address}</p>
                  <div className="pt-2 flex items-center justify-between border-t border-gray-100">
                    <StatusBadge status={c.status} />
                  </div>
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>
    </div>
  );
};
