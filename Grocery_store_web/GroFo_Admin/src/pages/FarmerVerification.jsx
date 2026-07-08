import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { Card, Button, Input } from '../components/UI';
import { 
  Search, 
  Filter, 
  Loader2, 
  UserCheck, 
  UserPlus, 
  UserX, 
  Mail, 
  Phone, 
  Calendar,
  ShieldCheck,
  Tractor
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const FarmerVerification = () => {
  const [farmers, setFarmers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [verifyingId, setVerifyingId] = useState(null);

  useEffect(() => {
    fetchPendingFarmers();
  }, []);

  const fetchPendingFarmers = async () => {
    try {
      const res = await api.get('/api/verify/farmers/pending');
      setFarmers(res.farmers || []);
    } catch (error) {
      console.error('Failed to fetch unverified farmers', error);
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async (farmerId) => {
    setVerifyingId(farmerId);
    try {
      await api.patch(`/api/verify/farmers/${farmerId}`, { isVerified: true });
      setFarmers(farmers.filter(f => f.id !== farmerId));
    } catch (error) {
      console.error('Farmer verification failed', error);
    } finally {
      setVerifyingId(null);
    }
  };

  const filteredFarmers = farmers.filter(f => 
    f.name.toLowerCase().includes(search.toLowerCase()) || 
    f.email?.toLowerCase().includes(search.toLowerCase()) ||
    f.phone?.includes(search)
  );

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-4xl font-black text-slate-900 tracking-tight mb-2">Farmer Onboarding</h1>
          <p className="text-slate-500 font-medium text-lg">Approve new farmer registrations to grant them marketplace access.</p>
        </div>
        <div className="flex items-center gap-3">
            <div className="bg-primary-50 text-secondary-600 px-6 py-3 rounded-2xl border border-primary-100 flex items-center gap-3">
                <Tractor className="w-5 h-5 text-secondary-500" />
                <span className="font-bold font-secondary">{farmers.length} Pending Approvals</span>
            </div>
        </div>
      </div>

      <div className="flex flex-col md:flex-row gap-4">
        <div className="relative flex-1 group">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5 transition-colors group-focus-within:text-primary-500" />
          <Input 
            placeholder="Search by name, email or phone..." 
            className="pl-12 py-4 bg-white border-slate-100 shadow-sm focus:ring-primary-500"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-40">
          <Loader2 className="w-12 h-12 text-primary-500 animate-spin" />
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
          {filteredFarmers.length > 0 ? filteredFarmers.map((farmer) => (
            <Card key={farmer.id} className="p-8 border-slate-50 hover:shadow-strong transition-all duration-300 group">
              <div className="flex items-start justify-between mb-8">
                <div className="flex items-center gap-5">
                   <div className="w-16 h-16 bg-slate-50 rounded-[1.5rem] flex items-center justify-center text-primary-500 font-black text-2xl border border-slate-100 group-hover:scale-105 transition-transform">
                      {farmer.name[0].toUpperCase()}
                   </div>
                   <div>
                      <h3 className="text-2xl font-black text-slate-900 tracking-tight">{farmer.name}</h3>
                      <div className="flex items-center gap-2 text-slate-400 font-bold text-xs uppercase tracking-widest mt-1">
                         <Calendar className="w-3.5 h-3.5" />
                         Registered: {new Date(farmer.createdAt).toLocaleDateString()}
                      </div>
                   </div>
                </div>
                <div className="bg-amber-50 text-amber-600 px-4 py-2 rounded-xl text-[10px] font-black tracking-widest border border-amber-100 uppercase">
                   Pending Review
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
                <div className="flex items-center gap-4 bg-slate-50/50 p-4 rounded-2xl border border-slate-50">
                   <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center text-slate-400 shadow-sm">
                      <Mail className="w-5 h-5" />
                   </div>
                   <div className="overflow-hidden">
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Email Address</p>
                      <p className="text-sm font-bold text-slate-900 truncate">{farmer.email || 'N/A'}</p>
                   </div>
                </div>
                <div className="flex items-center gap-4 bg-slate-50/50 p-4 rounded-2xl border border-slate-50">
                   <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center text-slate-400 shadow-sm">
                      <Phone className="w-5 h-5" />
                   </div>
                   <div>
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Phone Number</p>
                      <p className="text-sm font-bold text-slate-900 truncate">{farmer.phone || 'N/A'}</p>
                   </div>
                </div>
              </div>

              <div className="flex items-center gap-4">
                <Button 
                    onClick={() => handleVerify(farmer.id)}
                    disabled={verifyingId === farmer.id}
                    className="flex-1 bg-primary-500 hover:bg-primary-600 shadow-strong shadow-primary-500/20 py-4 rounded-2xl font-black text-sm"
                >
                    {verifyingId === farmer.id ? <Loader2 className="w-5 h-5 animate-spin" /> : (
                        <>
                            <UserCheck className="w-5 h-5 mr-2" />
                            Verify & Approve Access
                        </>
                    )}
                </Button>
                <Button 
                    variant="ghost" 
                    className="p-4 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-2xl font-bold"
                >
                    <UserX className="w-5 h-5 mr-2" />
                    Reject
                </Button>
              </div>
            </Card>
          )) : (
            <div className="col-span-full border-2 border-dashed border-slate-100 rounded-[3rem] py-40 flex flex-col items-center justify-center text-center px-10">
              <div className="w-24 h-24 bg-primary-50 rounded-full flex items-center justify-center mb-8">
                <UserCheck className="w-12 h-12 text-primary-500 opacity-30" />
              </div>
              <h2 className="text-3xl font-black text-slate-900 tracking-tight mb-3">All Caught Up!</h2>
              <p className="text-slate-400 font-medium max-w-sm">No new farmer registrations are pending approval. You're all set!</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default FarmerVerification;
