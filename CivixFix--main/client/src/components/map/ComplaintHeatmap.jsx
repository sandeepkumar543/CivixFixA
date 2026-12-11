import React, { useEffect } from 'react';
import { MapContainer, TileLayer, CircleMarker, Popup, useMap } from 'react-leaflet';

const DEFAULT_CENTER = [12.9716, 77.5946];

function FitHeatmapBounds({ points }) {
  const map = useMap();
  useEffect(() => {
    if (points && points.length > 0) {
      const coords = points.map((p) => [p[0], p[1]]);
      if (coords.length === 1) {
        map.setView(coords[0], 13);
      } else if (coords.length > 1) {
        map.fitBounds(coords, { padding: [40, 40], maxZoom: 15 });
      }
    }
  }, [points, map]);
  return null;
}

export const ComplaintHeatmap = ({ points = [], height = '500px' }) => {
  const center = points.length > 0 ? [points[0][0], points[0][1]] : DEFAULT_CENTER;

  const getHeatColor = (weight) => {
    if (weight >= 0.9) return '#EF4444'; // critical red
    if (weight >= 0.7) return '#F97316'; // high orange
    if (weight >= 0.4) return '#EAB308'; // medium yellow
    return '#10B981'; // low green
  };

  return (
    <div style={{ height, width: '100%' }} className="relative rounded-xl overflow-hidden shadow-sm border border-gray-200 z-0">
      <MapContainer center={center} zoom={12} scrollWheelZoom={true} style={{ height: '100%', width: '100%' }}>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <FitHeatmapBounds points={points} />

        {points.map((pt, idx) => {
          const lat = pt[0];
          const lng = pt[1];
          const weight = pt[2] || 0.5;
          const color = getHeatColor(weight);
          const radius = Math.max(12, Math.min(30, weight * 28));

          return (
            <React.Fragment key={idx}>
              {/* Outer glow aura */}
              <CircleMarker
                center={[lat, lng]}
                radius={radius * 1.6}
                pathOptions={{
                  fillColor: color,
                  fillOpacity: 0.2,
                  stroke: false
                }}
              />
              {/* Core density marker */}
              <CircleMarker
                center={[lat, lng]}
                radius={radius}
                pathOptions={{
                  fillColor: color,
                  fillOpacity: 0.6,
                  color: '#FFFFFF',
                  weight: 2
                }}
              >
                <Popup>
                  <div className="text-xs font-medium text-gray-800 p-1">
                    <p className="font-bold">Complaint Location</p>
                    <p className="text-[11px] text-gray-600">Density Weight: {(weight * 100).toFixed(0)}%</p>
                    <p className="font-mono text-[10px] text-gray-400">{lat.toFixed(5)}, {lng.toFixed(5)}</p>
                  </div>
                </Popup>
              </CircleMarker>
            </React.Fragment>
          );
        })}
      </MapContainer>

      {/* Heatmap intensity bar legend */}
      <div className="absolute bottom-3 right-3 z-[400] bg-white/95 backdrop-blur px-3 py-2 rounded-lg shadow-sm border border-gray-200 text-[11px] space-y-1.5">
        <div className="font-bold text-gray-700">Heatmap Intensity</div>
        <div className="w-32 h-2.5 rounded-full bg-gradient-to-r from-emerald-400 via-yellow-400 via-orange-500 to-rose-600"></div>
        <div className="flex justify-between text-[9px] text-gray-500">
          <span>Low</span>
          <span>Moderate</span>
          <span>Critical</span>
        </div>
      </div>
    </div>
  );
};
