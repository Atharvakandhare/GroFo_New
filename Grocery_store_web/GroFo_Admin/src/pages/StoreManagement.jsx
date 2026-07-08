import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { Card, Button } from '../components/UI';
import { Store, CheckCircle, XCircle, ExternalLink, MapPin, Phone, Mail, Clock, ShieldCheck, Filter } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const StoreManagement = () => {
  const [stores, setStores] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('ALL');

  const fetchStores = async () => {
    setLoading(true);
    try {
      const response = await api.get('/api/stores/admin/list');
      if (response.success) {
        setStores(response.stores);
      }
    } catch (error) {
      console.error('Failed to fetch stores', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStores();
  }, []);

  const handleToggleApproval = async (id) => {
    try {
      const response = await api.patch(`/api/stores/${id}/approval`);
      if (response.success) {
        setStores(stores.map(s => s.id === id ? { ...s, isApproved: response.store.isApproved } : s));
      }
    } catch (error) {
      console.error('Failed to toggle approval', error);
    }
  };

  const filteredStores = stores.filter(s => {
    if (filter === 'PENDING') return !s.isApproved;
    if (filter === 'APPROVED') return s.isApproved;
    return true;
  });

  return (
    <div className="space-y-12">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-8">
        <div>
          <h1 className="text-4xl font-black text-slate-900 tracking-tight mb-2">Merchant Control</h1>
          <p className="text-slate-500 font-medium text-lg">Validate and manage business entities on the platform.</p>
        </div>
        <div className="flex items-center gap-2 p-1.5 bg-white border border-slate-100 rounded-[1.5rem] shadow-sm">
          {['ALL', 'PENDING', 'APPROVED'].map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-6 py-2.5 rounded-[1.15rem] text-xs font-black uppercase tracking-widest transition-all duration-300 ${
                filter === f 
                  ? 'bg-primary-500 text-white shadow-strong shadow-primary-500/20' 
                  : 'text-slate-400 hover:text-slate-600 hover:bg-slate-50'
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-8">
        <AnimatePresence mode="popLayout">
          {filteredStores.map((store, index) => (
            <motion.div
              key={store.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }}
              transition={{ delay: index * 0.05 }}
              layout
            >
              <Card className="p-0 overflow-hidden border-slate-50 shadow-soft group hover:shadow-strong transition-all duration-500">
                <div className="p-8 flex flex-col md:flex-row gap-8 items-start relative">
                  <div className="absolute top-0 right-0 w-32 h-32 bg-primary-500/5 rounded-full blur-3xl -mr-16 -mt-16 group-hover:bg-primary-500/10 transition-colors" />
                  
                  <div className="w-28 h-28 bg-slate-50 rounded-[2rem] flex items-center justify-center border-2 border-slate-100 flex-shrink-0 relative group-hover:scale-105 transition-transform duration-500">
                    {store.logo ? (
                      <img src={store.logo} alt={store.name} className="w-full h-full object-cover rounded-[1.85rem]" />
                    ) : (
                      <Store className="w-12 h-12 text-slate-300" />
                    )}
                    <div className={`absolute -bottom-1 -right-1 w-9 h-9 rounded-2xl border-4 border-white flex items-center justify-center shadow-sm ${
                      store.isApproved ? 'bg-emerald-500' : 'bg-amber-500'
                    }`}>
                      {store.isApproved ? <ShieldCheck className="w-5 h-5 text-white" /> : <Clock className="w-5 h-5 text-white animate-spin-slow" />}
                    </div>
                  </div>

                  <div className="flex-1 space-y-6 w-full relative z-10">
                    <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
                      <div>
                        <div className="flex items-center gap-3 mb-2">
                            <h3 className="text-2xl font-black text-slate-900 tracking-tight">{store.name}</h3>
                            <span className={`px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-tighter ${
                                store.isApproved ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600'
                            }`}>
                                {store.isApproved ? 'Verified' : 'Pending Verification'}
                            </span>
                        </div>
                        <p className="text-slate-500 font-medium text-sm max-w-2xl leading-relaxed">
                            {store.description || 'Professional grocery and pantry essentials provider.'}
                        </p>
                      </div>
                      <div className="flex flex-col gap-3 min-w-[200px]">
                        <Button
                          variant={store.isApproved ? 'secondary' : 'primary'}
                          onClick={() => handleToggleApproval(store.id)}
                          className="w-full py-4 rounded-2xl"
                        >
                          {store.isApproved ? (
                            <div className="flex items-center gap-3">
                              <XCircle className="w-5 h-5" />
                              <span className="font-black text-xs uppercase tracking-widest">Revoke Access</span>
                            </div>
                          ) : (
                            <div className="flex items-center gap-3">
                              <CheckCircle className="w-5 h-5" />
                              <span className="font-black text-xs uppercase tracking-widest">Validate Merchant</span>
                            </div>
                          )}
                        </Button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 pt-8 border-t border-slate-50">
                      <div className="flex items-center gap-4 group/item">
                        <div className="p-2.5 bg-slate-50 rounded-xl group-hover/item:bg-primary-50 transition-colors">
                            <MapPin className="w-4 h-4 text-slate-400 group-hover/item:text-primary-500" />
                        </div>
                        <div className="flex flex-col">
                            <span className="text-[10px] font-black uppercase tracking-[0.05em] text-slate-400">Location</span>
                            <span className="text-sm font-bold text-slate-700 tracking-tight line-clamp-1">{store.city}, {store.state}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-4 group/item">
                        <div className="p-2.5 bg-slate-50 rounded-xl group-hover/item:bg-primary-50 transition-colors">
                            <Phone className="w-4 h-4 text-slate-400 group-hover/item:text-primary-500" />
                        </div>
                        <div className="flex flex-col">
                            <span className="text-[10px] font-black uppercase tracking-[0.05em] text-slate-400">Contact</span>
                            <span className="text-sm font-bold text-slate-700 tracking-tight">{store.phone}</span>
                        </div>
                      </div>
                      <div className="flex items-center gap-4 group/item">
                        <div className="p-2.5 bg-slate-50 rounded-xl group-hover/item:bg-primary-50 transition-colors">
                            <Mail className="w-4 h-4 text-slate-400 group-hover/item:text-primary-500" />
                        </div>
                        <div className="flex flex-col">
                            <span className="text-[10px] font-black uppercase tracking-[0.05em] text-slate-400">Official Channel</span>
                            <span className="text-sm font-bold text-slate-700 tracking-tight truncate">{store.email || 'support@grofo.com'}</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </Card>
            </motion.div>
          ))}
        </AnimatePresence>

        {!loading && filteredStores.length === 0 && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            <Card className="p-24 text-center border-2 border-dashed border-slate-100 bg-slate-50/30">
                <div className="w-24 h-24 bg-white rounded-full shadow-sm flex items-center justify-center mx-auto mb-8">
                    <Filter className="w-10 h-10 text-slate-200" />
                </div>
                <h3 className="text-2xl font-black text-slate-900 mb-2">No Matches Found</h3>
                <p className="text-slate-400 font-medium max-w-sm mx-auto">Try adjusting your filters or search criteria to find what you're looking for.</p>
            </Card>
          </motion.div>
        )}
      </div>
    </div>
  );
};


export default StoreManagement;

