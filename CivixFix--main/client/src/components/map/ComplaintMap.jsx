import React, { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap } from 'react-leaflet';
import { Link } from 'react-router-dom';
import { getPriorityIcon } from '../../utils/leafletConfig';
import { getSocket } from '../../services/socket';
import { MapPin, Calendar, User, Tag, ChevronRight } from 'lucide-react';

const DEFAULT_CENTER = [12.9716, 77.5946];

function FitBounds({ complaints }) {
  const map = useMap();
  useEffect(() => {
    if (complaints && complaints.length > 0) {
      const validPoints = complaints
        .filter((c) => c.location && typeof c.location.latitude === 'number' && typeof c.location.longitude === 'number' && (c.location.latitude !== 0 || c.location.longitude !== 0))
        .map((c) => [c.location.latitude, c.location.longitude]);

      if (validPoints.length === 1) {
        map.setView(validPoints[0], 14);
      } else if (validPoints.length > 1) {
        map.fitBounds(validPoints, { padding: [40, 40], maxZoom: 15 });
      }
    }
  }, [complaints, map]);
  return null;
}

export const ComplaintMap = ({ complaints = [], height = '500px', singleComplaint = false }) => {
  const [complaintList, setComplaintList] = useState(complaints);

  useEffect(() => {
    setComplaintList(complaints);
  }, [complaints]);

  // Real-time Socket listener for map updates
  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;

    const handleComplaintUpdated = (data) => {
      if (!data) return;
      setComplaintList((prev) =>
        prev.map((c) => {
          if (c._id === data._id || c.id === data._id || c._id === data.complaintId) {
            return { ...c, ...data };
          }
          return c;
        })
      );
    };

    socket.on('complaint:updated', handleComplaintUpdated);
    return () => {
      socket.off('complaint:updated', handleComplaintUpdated);
    };
  }, []);

  const validComplaints = complaintList.filter(
    (c) =>
      c.location &&
      typeof c.location.latitude === 'number' &&
      typeof c.location.longitude === 'number' &&
      (c.location.latitude !== 0 || c.location.longitude !== 0)
  );

  const center =
    validComplaints.length > 0
      ? [validComplaints[0].location.latitude, validComplaints[0].location.longitude]
      : DEFAULT_CENTER;

  const getStatusBadgeClass = (status) => {
    const s = String(status).toLowerCase();
    if (s === 'resolved' || s === 'closed') return 'bg-emerald-100 text-emerald-800 border-emerald-300';
    if (s === 'in_progress') return 'bg-blue-100 text-blue-800 border-blue-300';
    if (s === 'assigned') return 'bg-purple-100 text-purple-800 border-purple-300';
    return 'bg-amber-100 text-amber-800 border-amber-300';
  };

  return (
    <div style={{ height, width: '100%' }} className="relative rounded-xl overflow-hidden shadow-sm border border-gray-200 z-0">
      <MapContainer center={center} zoom={13} scrollWheelZoom={true} style={{ height: '100%', width: '100%' }}>
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <FitBounds complaints={validComplaints} />

        {validComplaints.map((complaint) => {
          const lat = complaint.location.latitude;
          const lng = complaint.location.longitude;
          const icon = getPriorityIcon(complaint.priority);

          return (
            <Marker key={complaint._id || complaint.id} position={[lat, lng]} icon={icon}>
              <Popup className="civicfix-map-popup">
                <div className="p-1 max-w-xs space-y-2 text-slate-800">
                  <div className="flex items-center justify-between gap-2 border-b pb-1.5 border-slate-200">
                    <span className="text-[10px] font-mono font-bold text-slate-500">
                      {complaint.ticketId || `CF-${complaint._id?.substring(18)}`}
                    </span>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border uppercase ${getStatusBadgeClass(complaint.status)}`}>
                      {String(complaint.status || '').replace('_', ' ')}
                    </span>
                  </div>

                  <h4 className="text-xs font-bold text-slate-900 line-clamp-1 leading-snug">
                    {complaint.title}
                  </h4>

                  <p className="text-[11px] text-slate-600 line-clamp-2">
                    {complaint.description}
                  </p>

                  <div className="space-y-1 text-[11px] text-slate-600 bg-slate-50 p-2 rounded border border-slate-100">
                    <div className="flex items-center gap-1.5">
                      <Tag className="w-3 h-3 text-slate-400 shrink-0" />
                      <span className="capitalize">{complaint.category} &bull; <strong className="capitalize">{complaint.priority} Priority</strong></span>
                    </div>
                    {complaint.location?.address && (
                      <div className="flex items-start gap-1.5">
                        <MapPin className="w-3 h-3 text-slate-400 shrink-0 mt-0.5" />
                        <span className="line-clamp-1">{complaint.location.address}</span>
                      </div>
                    )}
                    {complaint.assignedTo && (
                      <div className="flex items-center gap-1.5">
                        <User className="w-3 h-3 text-slate-400 shrink-0" />
                        <span>Worker: <strong>{complaint.assignedTo.name || 'Assigned'}</strong></span>
                      </div>
                    )}
                  </div>

                  <Link
                    to={
                      singleComplaint
                        ? '#'
                        : complaint._id
                        ? `/citizen/complaints/${complaint._id}`
                        : `/complaint/${complaint.id}`
                    }
                    className="inline-flex items-center justify-between w-full text-xs font-semibold text-brand-700 bg-brand-50 hover:bg-brand-100 p-1.5 rounded transition-colors"
                  >
                    <span>View Complaint Details</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>

      {/* Map Legend overlay */}
      <div className="absolute bottom-3 right-3 z-[400] bg-white/95 backdrop-blur px-3 py-2 rounded-lg shadow-sm border border-gray-200 text-[11px] space-y-1">
        <div className="font-bold text-gray-700 mb-1">Priority Legend</div>
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-rose-500"></span>
          <span className="text-gray-600">Critical</span>
          <span className="w-2.5 h-2.5 rounded-full bg-orange-500 ml-2"></span>
          <span className="text-gray-600">High</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-2.5 h-2.5 rounded-full bg-yellow-500"></span>
          <span className="text-gray-600">Medium</span>
          <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 ml-2"></span>
          <span className="text-gray-600">Low</span>
        </div>
      </div>
    </div>
  );
};
