import L from 'leaflet';
import 'leaflet/dist/leaflet.css';

// Fix Vite default marker icon URLs
delete L.Icon.Default.prototype._getIconUrl;

L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png',
  iconUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png',
  shadowUrl: 'https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png'
});

// Custom Priority Markers
export const getPriorityIcon = (priority = 'medium') => {
  const normPriority = String(priority).toLowerCase();
  let color = '#3B82F6'; // medium blue

  if (normPriority === 'critical') color = '#EF4444'; // red
  else if (normPriority === 'high') color = '#F97316'; // orange
  else if (normPriority === 'medium') color = '#EAB308'; // yellow
  else if (normPriority === 'low') color = '#10B981'; // green

  const svgHtml = `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 36" width="28" height="42">
      <path d="M12 0C5.37 0 0 5.37 0 12c0 9 12 24 12 24s12-15 12-24c0-6.63-5.37-12-12-12z" fill="${color}" stroke="#FFFFFF" stroke-width="2"/>
      <circle cx="12" cy="12" r="5" fill="#FFFFFF"/>
    </svg>
  `;

  return L.divIcon({
    className: 'custom-leaflet-marker',
    html: svgHtml,
    iconSize: [28, 42],
    iconAnchor: [14, 42],
    popupAnchor: [0, -36]
  });
};
