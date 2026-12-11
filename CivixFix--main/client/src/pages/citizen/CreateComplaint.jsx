import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, MapPin, CheckCircle2, AlertCircle } from 'lucide-react';
import { complaintService } from '../../services/api';
import { LocationPicker } from '../../components/map/LocationPicker';
import ComplaintImagePreview from '../../components/complaints/ComplaintImagePreview';
import { ASSETS } from '../../config/assets';

export const CreateComplaint = () => {
  const navigate = useNavigate();

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('road');
  const [priority, setPriority] = useState('medium');
  const [address, setAddress] = useState('');
  const [latitude, setLatitude] = useState(25.123);
  const [longitude, setLongitude] = useState(82.456);
  const [selectedFile, setSelectedFile] = useState(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!title.trim() || !description.trim() || !address.trim()) {
      setError('Please fill in all required fields (title, description, and location address)');
      return;
    }

    setLoading(true);

    try {
      let payload;

      if (selectedFile instanceof File) {
        // Use Multipart FormData for image file upload
        const formData = new FormData();
        formData.append('title', title.trim());
        formData.append('description', description.trim());
        formData.append('category', category);
        formData.append('priority', priority);
        formData.append('image', selectedFile);
        formData.append(
          'location',
          JSON.stringify({
            address: address.trim(),
            latitude: parseFloat(latitude) || 0,
            longitude: parseFloat(longitude) || 0
          })
        );
        payload = formData;
      } else {
        // Standard JSON payload
        payload = {
          title: title.trim(),
          description: description.trim(),
          category,
          priority,
          location: {
            address: address.trim(),
            latitude: parseFloat(latitude) || 0,
            longitude: parseFloat(longitude) || 0
          }
        };
      }

      const res = await complaintService.createComplaint(payload);
      setSuccess('Complaint created successfully!');
      setTimeout(() => {
        const createdId = res.data?.complaint?._id || res.complaint?._id;
        if (createdId) {
          navigate(`/citizen/complaints/${createdId}`);
        } else {
          navigate('/citizen/complaints');
        }
      }, 1000);
    } catch (err) {
      setError(err.message || 'Failed to create complaint');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6 pb-12 pt-4">
      <div className="p-6 rounded-xl bg-white border border-gray-200 shadow-sm space-y-2">
        <h1 className="text-2xl font-bold text-gray-900">Create New Complaint</h1>
        <p className="text-sm text-gray-500">
          Submit details regarding a public infrastructure issue in your locality.
        </p>
      </div>

      {error && (
        <div className="p-4 rounded-md bg-red-50 border border-red-200 text-sm font-medium text-red-700 flex items-center gap-2">
          <AlertCircle className="w-5 h-5 text-red-500 shrink-0" />
          {error}
        </div>
      )}

      {success && (
        <div className="p-4 rounded-md bg-green-50 border border-green-200 text-sm font-medium text-green-700 flex items-center gap-2">
          <CheckCircle2 className="w-5 h-5 text-green-500 shrink-0" />
          {success}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="p-6 rounded-xl bg-white border border-gray-200 shadow-sm space-y-5">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Complaint Title <span className="text-red-500">*</span></label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Broken street light near Main Crossway"
              className="w-full px-4 py-2.5 rounded-md bg-white border border-gray-300 focus:border-brand-500 focus:ring-1 focus:ring-brand-500 text-sm text-gray-900 placeholder-gray-400 outline-none transition-shadow"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1.5">Detailed Description <span className="text-red-500">*</span></label>
            <textarea
              rows={4}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Provide specific details about the issue..."
              className="w-full px-4 py-2.5 rounded-md bg-white border border-gray-300 focus:border-brand-500 focus:ring-1 focus:ring-brand-500 text-sm text-gray-900 placeholder-gray-400 outline-none transition-shadow resize-y"
            />
          </div>

          <div className="grid md:grid-cols-2 gap-5">
            <div className="space-y-5">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Category <span className="text-red-500">*</span></label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-md bg-white border border-gray-300 focus:border-brand-500 focus:ring-1 focus:ring-brand-500 text-sm text-gray-900 outline-none transition-shadow"
                >
                  <option value="road">Road Damage / Potholes</option>
                  <option value="streetlight">Street Light Outage</option>
                  <option value="garbage">Garbage & Sanitation</option>
                  <option value="water">Water Supply / Pipe Burst</option>
                  <option value="drainage">Drainage & Sewage</option>
                  <option value="electricity">Electricity Lines</option>
                  <option value="public_safety">Public Safety Hazard</option>
                  <option value="other">Other Civic Issue</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1.5">Priority Level</label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-md bg-white border border-gray-300 focus:border-brand-500 focus:ring-1 focus:ring-brand-500 text-sm text-gray-900 outline-none transition-shadow"
                >
                  <option value="low">Low</option>
                  <option value="medium">Medium</option>
                  <option value="high">High</option>
                  <option value="critical">Critical</option>
                </select>
              </div>
            </div>

            {/* Category Visual Preview */}
            <div className="hidden md:flex flex-col justify-end">
              <label className="block text-sm font-medium text-gray-700 mb-1.5">Category Reference Preview</label>
              <div className="flex-1 rounded-xl overflow-hidden border border-gray-200 bg-gray-50 relative min-h-[140px]">
                <img 
                  src={
                    category === 'road' ? ASSETS.images.categories.roads :
                    category === 'streetlight' ? ASSETS.images.categories.streetlights :
                    category === 'garbage' ? ASSETS.images.categories.sanitation :
                    category === 'water' ? ASSETS.images.categories.water :
                    category === 'drainage' ? ASSETS.images.categories.drainage :
                    category === 'electricity' ? ASSETS.images.categories.infrastructure :
                    category === 'public_safety' ? ASSETS.images.categories.parks :
                    ASSETS.images.categories.other
                  } 
                  alt="Category preview"
                  className="absolute inset-0 w-full h-full object-cover transition-opacity duration-300"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-gray-900/60 to-transparent"></div>
                <div className="absolute bottom-2 left-3">
                  <span className="text-xs font-semibold text-white tracking-wide uppercase">{category.replace('_', ' ')}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Complaint Image Upload Preview */}
          <ComplaintImagePreview
            selectedFile={selectedFile}
            onFileSelect={(file) => setSelectedFile(file)}
          />
        </div>

        {/* Location Section */}
        <div className="p-6 rounded-xl bg-white border border-gray-200 shadow-sm space-y-4">
          <LocationPicker
            value={{ latitude: parseFloat(latitude) || 0, longitude: parseFloat(longitude) || 0 }}
            address={address}
            onAddressChange={(newAddr) => setAddress(newAddr)}
            onChange={(loc) => {
              if (loc.latitude) setLatitude(loc.latitude);
              if (loc.longitude) setLongitude(loc.longitude);
              if (loc.address) setAddress(loc.address);
            }}
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="w-full py-3.5 rounded-md bg-brand-600 hover:bg-brand-700 text-white font-semibold text-sm shadow-sm transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {loading ? 'Submitting Complaint...' : 'Submit Complaint'} <ArrowRight className="w-5 h-5" />
        </button>
      </form>
    </div>
  );
};
