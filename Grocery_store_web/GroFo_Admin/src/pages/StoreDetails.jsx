import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { Card, Button, Input } from '../components/UI';
import { Store, MapPin, Phone, Mail, Clock, ShieldCheck, Edit2, Save, X, Camera, Loader2, Globe, Building2, Smartphone } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const StoreDetails = () => {
  const [store, setStore] = useState(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);
  const [formData, setFormData] = useState({});
  const [uploading, setUploading] = useState(false);
  const fileInputRef = React.useRef(null);

  const fetchStore = async () => {
    try {
      const response = await api.get('/api/stores/me/store');
      if (response.success) {
        setStore(response.store);
        setFormData(response.store);
      }
    } catch (error) {
      console.error('Failed to fetch store', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStore();
  }, []);

  const handleUpdate = async (e) => {
    e.preventDefault();
    try {
      const response = await api.patch('/api/stores/me/store', formData);
      if (response.success) {
        setStore(response.store);
        setEditing(false);
      }
    } catch (error) {
      console.error('Failed to update store', error);
    }
  };

  const handleLogoUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const uploadData = new FormData();
    uploadData.append('image', file);

    setUploading(true);
    try {
      const uploadRes = await api.post('/api/stores/owner/upload-logo', uploadData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      if (uploadRes.success) {
        const updateRes = await api.patch('/api/stores/me/store', { logo: uploadRes.imageUrl });
        if (updateRes.success) {
          setStore(updateRes.store);
          setFormData(prev => ({ ...prev, logo: updateRes.store.logo }));
        }
      }
    } catch (error) {
      console.error('Logo upload failed', error);
    } finally {
      setUploading(false);
    }
  };

  if (loading) return (
    <div className="flex items-center justify-center min-h-[60vh]">
        <div className="w-12 h-12 border-4 border-primary-500/20 border-t-primary-500 rounded-full animate-spin" />
    </div>
  );
  
  if (!store) return (
    <div className="flex flex-col items-center justify-center min-h-[60vh]">
        <Store className="w-20 h-20 text-slate-200 mb-6" />
        <p className="text-slate-400 font-black text-xl">Operational Store Not Found</p>
    </div>
  );

  return (
    <div className="max-w-6xl mx-auto space-y-12">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-8">
        <div>
          <h1 className="text-4xl font-black text-slate-900 tracking-tight mb-2">Corporate Profile</h1>
          <p className="text-slate-500 font-medium text-lg">Manage your digital identity and operational data.</p>
        </div>
        <AnimatePresence mode="wait">
            {!editing ? (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
                <Button onClick={() => setEditing(true)} className="gap-3 shadow-strong px-8 h-14">
                    <Edit2 className="w-5 h-5" />
                    Modify Profile
                </Button>
            </motion.div>
            ) : (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex gap-4">
                <Button variant="ghost" onClick={() => { setEditing(false); setFormData(store); }} className="gap-3 px-8 text-slate-400 font-black uppercase tracking-widest">
                    <X className="w-5 h-5" />
                    Abort
                </Button>
                <Button onClick={handleUpdate} className="gap-3 shadow-strong px-10 h-14 bg-emerald-500 hover:bg-emerald-600">
                    <Save className="w-5 h-5" />
                    Commit Changes
                </Button>
            </motion.div>
            )}
        </AnimatePresence>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-12 pt-4">
        <div className="lg:col-span-1 space-y-8">
          <Card className="text-center p-12 border-slate-50 shadow-soft overflow-visible">
             <div 
               className="group relative w-40 h-40 bg-slate-50 rounded-[2.5rem] mx-auto mb-8 flex items-center justify-center border-4 border-dashed border-slate-100 overflow-hidden cursor-pointer shadow-sm hover:border-primary-200 hover:bg-primary-50/20 transition-all duration-500"
               onClick={() => !uploading && fileInputRef.current?.click()}
             >
                {store.logo ? (
                  <img src={store.logo} alt={store.name} className={`w-full h-full object-cover transition-opacity duration-500 ${uploading ? 'opacity-20' : 'group-hover:opacity-40'}`} />
                ) : (
                  <Store className={`w-16 h-16 text-slate-200 transition-opacity duration-500 ${uploading ? 'opacity-20' : 'group-hover:opacity-40'}`} />
                )}
                
                <div className={`absolute inset-0 flex items-center justify-center transition-all duration-500 ${uploading ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}>
                  {uploading ? (
                    <Loader2 className="w-10 h-10 text-primary-500 animate-spin" />
                  ) : (
                    <div className="flex flex-col items-center gap-2">
                      <Camera className="w-10 h-10 text-primary-500" />
                      <span className="text-[10px] font-black text-slate-500 uppercase tracking-[0.2em] bg-white/80 px-3 py-1 rounded-full">Redefine</span>
                    </div>
                  )}
                </div>
                
                <input 
                  type="file" 
                  ref={fileInputRef} 
                  className="hidden" 
                  accept="image/*"
                  onChange={handleLogoUpload}
                />
             </div>
             <h2 className="text-3xl font-black text-slate-900 tracking-tight mb-3">{store.name}</h2>
             <div className="flex justify-center">
               <span className={`px-5 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest border border-slate-100 shadow-sm ${
                 store.isApproved 
                   ? 'bg-emerald-50 text-emerald-600' 
                   : 'bg-amber-50 text-amber-600'
               }`}>
                 {store.isApproved ? 'Verified Merchant' : 'Protocol Review'}
               </span>
             </div>
          </Card>

          <Card className="p-8 space-y-6 border-slate-50 shadow-soft">
            <h3 className="text-[11px] font-black text-slate-400 uppercase tracking-[0.2em] mb-2 px-1">Network Channels</h3>
            <div className="space-y-6">
              <div className="flex items-center gap-4 p-4 bg-slate-50 rounded-2xl group cursor-default">
                <div className="p-2.5 bg-white rounded-xl shadow-sm text-primary-500 group-hover:scale-110 transition-transform">
                    <Smartphone className="w-4 h-4" />
                </div>
                <div className="flex flex-col">
                    <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Mobile Support</span>
                    <span className="text-sm font-bold text-slate-700">{store.phone}</span>
                </div>
              </div>
              <div className="flex items-center gap-4 p-4 bg-slate-50 rounded-2xl group cursor-default">
                <div className="p-2.5 bg-white rounded-xl shadow-sm text-primary-500 group-hover:scale-110 transition-transform">
                    <Mail className="w-4 h-4" />
                </div>
                <div className="flex flex-col">
                    <span className="text-[10px] font-black uppercase tracking-widest text-slate-400">Enterprise Mail</span>
                    <span className="text-sm font-bold text-slate-700 truncate max-w-[180px]">{store.email || "support@grofo.net"}</span>
                </div>
              </div>
            </div>
          </Card>
        </div>

        <div className="lg:col-span-2 space-y-8">
          <Card className="p-10 border-slate-50 shadow-soft">
            <div className="flex items-center gap-4 mb-12 border-b border-slate-50 pb-8">
                <div className="p-3 bg-primary-50 text-primary-500 rounded-2xl">
                    <Building2 className="w-6 h-6" />
                </div>
                <div>
                    <h3 className="text-2xl font-black text-slate-900 tracking-tight">Technical Specifications</h3>
                    <p className="text-slate-400 text-sm font-medium mt-1">Operational and categorical parameters.</p>
                </div>
            </div>

            <div className="space-y-6">
              {!editing ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                    <div className="md:col-span-2 p-8 bg-slate-50 rounded-[2.5rem] border border-slate-100">
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">Market Narrative</p>
                      <p className="text-slate-600 font-medium leading-relaxed italic">"{store.description || 'Welcome to our premium grocery store. We provide high-quality essentials for your daily needs.'}"</p>
                    </div>
                    
                    <div className="space-y-8 px-4">
                        <div className="flex items-start gap-5">
                            <div className="p-3 bg-indigo-50 text-indigo-500 rounded-2xl">
                                <Globe className="w-5 h-5" />
                            </div>
                            <div>
                                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Commercial Segment</p>
                                <p className="font-bold text-slate-800">{store.storeCategory}</p>
                            </div>
                        </div>

                        <div className="flex items-start gap-5">
                            <div className="p-3 bg-emerald-50 text-emerald-500 rounded-2xl">
                                <MapPin className="w-5 h-5" />
                            </div>
                            <div>
                                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Operational Zone</p>
                                <p className="font-bold text-slate-800 leading-relaxed">{store.address},<br/>{store.city}, {store.state} - {store.pincode}</p>
                            </div>
                        </div>
                    </div>

                    <div className="space-y-8 px-4">
                        <div className="flex items-start gap-5">
                            <div className="p-3 bg-amber-50 text-amber-500 rounded-2xl">
                                <Clock className="w-5 h-5" />
                            </div>
                            <div>
                                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Time Protocol</p>
                                <p className="font-bold text-slate-800 tracking-tight">{store.openTime} — {store.closeTime}</p>
                                <p className="text-[10px] font-black text-emerald-500 uppercase mt-2">Active</p>
                            </div>
                        </div>

                        <div className="flex items-start gap-5">
                            <div className="p-3 bg-rose-50 text-rose-500 rounded-2xl">
                                <ShieldCheck className="w-5 h-5" />
                            </div>
                            <div>
                                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">GST Certification</p>
                                <p className="font-bold text-slate-800">{store.gstin || 'Not Disclosed'}</p>
                            </div>
                        </div>
                    </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                   <Input label="Business Label" value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })} />
                   <Input label="Category Protocol" value={formData.storeCategory} onChange={e => setFormData({ ...formData, storeCategory: e.target.value })} />
                   <div className="md:col-span-2">
                     <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] ml-1 mb-4 block">Corporate Narrative</label>
                     <textarea
                       className="w-full bg-slate-50 border-2 border-transparent focus:border-primary-500/10 focus:bg-white rounded-3xl px-6 py-4 text-slate-900 font-bold placeholder-slate-300 focus:outline-none transition-all h-32 resize-none"
                       value={formData.description}
                       onChange={e => setFormData({ ...formData, description: e.target.value })}
                     />
                   </div>
                   <Input label="Primary Protocol Line" value={formData.phone} onChange={e => setFormData({ ...formData, phone: e.target.value })} />
                   <Input label="Official Mail Node" value={formData.email} onChange={e => setFormData({ ...formData, email: e.target.value })} />
                   
                   <div className="md:col-span-2 pt-8 border-t border-slate-50">
                        <p className="text-xs font-black text-slate-400 uppercase tracking-widest mb-8 text-center italic">Advanced Geographic Parameters</p>
                        <div className="space-y-10">
                            <Input label="Static Address" value={formData.address} onChange={e => setFormData({ ...formData, address: e.target.value })} />
                            <div className="grid grid-cols-2 gap-8">
                                <Input label="City" value={formData.city} onChange={e => setFormData({ ...formData, city: e.target.value })} />
                                <Input label="State Identifier" value={formData.state} onChange={e => setFormData({ ...formData, state: e.target.value })} />
                            </div>
                            <div className="grid grid-cols-2 gap-8">
                                <Input label="Zip Code" value={formData.pincode} onChange={e => setFormData({ ...formData, pincode: e.target.value })} />
                                <Input label="GSTIN Authority" value={formData.gstin} onChange={e => setFormData({ ...formData, gstin: e.target.value })} />
                            </div>
                        </div>
                   </div>
                </div>
              )}
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default StoreDetails;

