import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { Card, Button, Input } from '../components/UI';
import { useNavigate } from 'react-router-dom';
import { Store, MapPin, Phone, Mail, Clock, ShieldCheck, ArrowRight, Camera, Loader2, ChevronLeft, Globe, BadgeCheck } from 'lucide-react';

const StoreRegistration = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const fileInputRef = React.useRef(null);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    phone: '',
    email: '',
    address: '',
    city: '',
    state: '',
    pincode: '',
    storeCategory: user?.role === 'FARMER' ? 'FARM' : 'GROCERY',
    gstin: '',
    openTime: '06:00', // Farmers usually start earlier
    closeTime: '18:00',
    logo: ''
  });

  useEffect(() => {
    const checkExistingStore = async () => {
      try {
        const res = await api.get('/api/stores/me/store');
        if (res.success && res.store) {
          if (user?.role === 'FARMER' && !user.isVerified) {
            navigate('/farmer/pending');
            return;
          }
          const s = res.store;
          setFormData({
            name: s.name || '',
            description: s.description || '',
            phone: s.phone || '',
            email: s.email || '',
            address: s.address || '',
            city: s.city || '',
            state: s.state || '',
            pincode: s.pincode || '',
            storeCategory: s.storeCategory || (user?.role === 'FARMER' ? 'FARM' : 'GROCERY'),
            gstin: s.gstin || '',
            openTime: s.openTime || '09:00',
            closeTime: s.closeTime || '21:00',
            logo: s.logo || ''
          });
          setIsEditing(true);
        }
      } catch (err) {
        console.log('No existing store found, staying in registration mode.');
      }
    };
    checkExistingStore();
  }, [user]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const endpoint = isEditing ? '/api/stores/me/store' : '/api/stores/register';
      const method = isEditing ? 'patch' : 'post';
      
      const response = await api[method](endpoint, formData);
      if (response.success) {
        if (user?.role === 'FARMER' && !user.isVerified) {
          navigate('/farmer/pending');
        } else {
          navigate(user?.role === 'FARMER' ? '/farmer' : '/owner');
        }
      }
    } catch (error) {
      setError(error.message || 'Failed to register store.');
    } finally {
      setLoading(false);
    }
  };

  const handleLogoUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const uploadData = new FormData();
    uploadData.append('image', file);

    setUploading(true);
    setError('');
    try {
      const uploadRes = await api.post('/api/stores/owner/upload-logo', uploadData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      if (uploadRes.success) {
        setFormData(prev => ({ ...prev, logo: uploadRes.imageUrl }));
      }
    } catch (error) {
      console.error('Logo upload failed', error);
      setError(error.message || 'Logo upload failed');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto py-12 px-6">
      <motion.div 
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-16"
      >
        {(user?.isVerified || user?.role !== 'FARMER') && (
          <button 
            onClick={() => navigate(-1)}
            className="flex items-center gap-2 text-slate-400 hover:text-primary-500 font-bold text-sm mb-8 transition-colors group"
          >
              <ChevronLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
              Back to Dashboard
          </button>
        )}
        <div className="flex items-end gap-6 mb-4">
            <div className="w-16 h-16 bg-primary-500 rounded-[1.5rem] flex items-center justify-center shadow-strong shadow-primary-500/20">
                <Store className="w-8 h-8 text-white" />
            </div>
            <div>
                <h1 className="text-4xl font-black text-slate-900 tracking-tight">
                    {isEditing 
                      ? (user?.role === 'FARMER' ? 'Manage Your Farm Profile' : 'Manage Store Settings')
                      : (user?.role === 'FARMER' ? 'Onboard Your Farm' : 'Onboard Your Store')
                    }
                </h1>
                <p className="text-slate-500 font-medium text-lg mt-1">
                    {isEditing
                      ? 'Refine your commercial presence and operational details.'
                      : (user?.role === 'FARMER' ? 'Initialize your harvest presence on GroFo.' : 'Initialize your digital storefront on GroFo.')
                    }
                </p>
            </div>
        </div>
      </motion.div>

      <form onSubmit={handleSubmit} className="space-y-12">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
            <Card className="border-slate-50 shadow-soft overflow-visible">
              <div className="flex items-center gap-4 mb-10 pb-6 border-b border-slate-50">
                <div className="p-2 bg-primary-50 text-primary-500 rounded-xl">
                    <BadgeCheck className="w-5 h-5" />
                </div>
                <h2 className="text-2xl font-black text-slate-900 tracking-tight">Identity & Branding</h2>
              </div>

              <div className="flex flex-col items-center mb-12">
                <div 
                  className="group relative w-40 h-40 bg-slate-50 rounded-[2.5rem] flex items-center justify-center border-4 border-dashed border-slate-100 hover:border-primary-200 hover:bg-primary-50/30 transition-all cursor-pointer overflow-hidden mb-4 shadow-sm"
                  onClick={() => !uploading && fileInputRef.current?.click()}
                >
                  {formData.logo ? (
                    <img src={formData.logo} alt="Store Logo" className="w-full h-full object-cover transition-transform group-hover:scale-110 duration-500" />
                  ) : (
                    <div className="flex flex-col items-center gap-3 text-slate-300">
                      {uploading ? (
                        <Loader2 className="w-10 h-10 animate-spin text-primary-500" />
                      ) : (
                        <>
                          <div className="p-4 bg-white rounded-2xl shadow-sm">
                            <Camera className="w-8 h-8 text-slate-400 group-hover:text-primary-500 transition-colors" />
                          </div>
                          <span className="text-[10px] font-black uppercase tracking-widest">Brand Asset</span>
                        </>
                      )}
                    </div>
                  )}
                  {formData.logo && !uploading && (
                    <div className="absolute inset-0 bg-slate-900/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center backdrop-blur-[2px]">
                       <Camera className="w-8 h-8 text-white" />
                    </div>
                  )}
                </div>
                <p className="text-xs text-slate-400 font-bold uppercase tracking-widest">
                  {user?.role === 'FARMER' ? 'Farm Profile Image' : 'Store Profile Image'}
                </p>
                <input 
                  type="file" 
                  ref={fileInputRef} 
                  className="hidden" 
                  accept="image/*"
                  onChange={handleLogoUpload}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                <Input
                  label="Business Nomenclature"
                  placeholder="e.g. Gourmet Express"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  required
                />
                <Input
                  label={user?.role === 'FARMER' ? "Agricultural Segment" : "Commercial Segment"}
                  placeholder={user?.role === 'FARMER' ? "FARM" : "GROCERY / PANTRY / DAIRY"}
                  value={formData.storeCategory}
                  onChange={(e) => setFormData({ ...formData, storeCategory: e.target.value.toUpperCase() })}
                  required
                  disabled={user?.role === 'FARMER'}
                />
                <div className="md:col-span-2">
                  <label className="text-xs font-black text-slate-400 uppercase tracking-widest ml-1 mb-3 block">Corporate Narrative</label>
                  <textarea
                    className="w-full bg-slate-50 border-2 border-transparent focus:border-primary-500/10 focus:bg-white rounded-3xl px-6 py-4 text-slate-900 font-bold placeholder-slate-300 focus:outline-none transition-all h-32 resize-none"
                    placeholder={user?.role === 'FARMER' 
                      ? "Describe your farm, crops, and harvesting practices..." 
                      : "Provide a brief executive summary of your store's offerings..."
                    }
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  />
                </div>
                <Input
                  label="Official Email"
                  type="email"
                  placeholder="merchant@grofo.com"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                />
                <Input
                  label="Support Primary Line"
                  placeholder="+91 XXXXX XXXXX"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  required
                />
              </div>
            </Card>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
            <Card className="border-slate-50 shadow-soft">
              <div className="flex items-center gap-4 mb-10 pb-6 border-b border-slate-50">
                <div className="p-2 bg-emerald-50 text-emerald-500 rounded-xl">
                    <MapPin className="w-5 h-5" />
                </div>
                <h2 className="text-2xl font-black text-slate-900 tracking-tight">Geographic Hub</h2>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                <div className="md:col-span-2">
                  <Input
                    label="Stationary Address"
                    placeholder="Unit No, Building Name, Landmark..."
                    value={formData.address}
                    onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                    required
                  />
                </div>
                <Input
                  label="Operational City"
                  placeholder="e.g. Bangalore"
                  value={formData.city}
                  onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                  required
                />
                <div className="grid grid-cols-2 gap-6">
                    <Input
                    label="State"
                    placeholder="KA"
                    value={formData.state}
                    onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                    required
                    />
                    <Input
                    label="Zip Code"
                    placeholder="560001"
                    value={formData.pincode}
                    onChange={(e) => setFormData({ ...formData, pincode: e.target.value })}
                    required
                    />
                </div>
                <div className="md:col-span-2">
                    <Input
                    label="GSTIN Recognition (Optional)"
                    placeholder="22AAAAA0000A1Z5"
                    value={formData.gstin}
                    onChange={(e) => setFormData({ ...formData, gstin: e.target.value })}
                    />
                </div>
              </div>
            </Card>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
            <Card className="border-slate-50 shadow-soft">
              <div className="flex items-center gap-4 mb-10 pb-6 border-b border-slate-50">
                <div className="p-2 bg-amber-50 text-amber-500 rounded-xl">
                    <Clock className="w-5 h-5" />
                </div>
                <h2 className="text-2xl font-black text-slate-900 tracking-tight">Operational Hours</h2>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                <Input
                  label="Commencement Time"
                  type="time"
                  value={formData.openTime}
                  onChange={(e) => setFormData({ ...formData, openTime: e.target.value })}
                  required
                />
                <Input
                  label="Cessation Time"
                  type="time"
                  value={formData.closeTime}
                  onChange={(e) => setFormData({ ...formData, closeTime: e.target.value })}
                  required
                />
              </div>
            </Card>
        </motion.div>

        {error && (
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="p-6 bg-red-50 border-2 border-red-100 rounded-3xl text-red-600 font-bold text-center flex items-center justify-center gap-4"
          >
            <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
            {error}
          </motion.div>
        )}

        <div className="flex flex-col sm:flex-row gap-6 pt-8">
          <Button variant="ghost" type="button" onClick={() => navigate(-1)} className="flex-1 py-5 text-slate-400 font-black uppercase tracking-widest hover:bg-slate-100">
            Discard Profile
          </Button>
          <Button type="submit" className="flex-[2] py-5 shadow-strong lg:text-lg" disabled={loading}>
            {loading ? (
                <div className="flex items-center justify-center gap-3">
                    <Loader2 className="w-5 h-5 animate-spin" />
                    {isEditing ? 'Updating...' : 'Registering...'}
                </div>
            ) : (
              <div className="flex items-center justify-center gap-3">
                {isEditing ? 'Save Changes' : (user?.role === 'FARMER' ? 'Establish Farm Presence' : 'Establish Store Presence')}
                <ArrowRight className="w-5 h-5" />
              </div>
            )}
          </Button>
        </div>
      </form>
    </div>
  );
};

export default StoreRegistration;

