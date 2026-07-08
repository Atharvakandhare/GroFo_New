import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { useNavigate } from 'react-router-dom';
import { Card, Button } from '../components/UI';
import { LayoutGrid, Package, ClipboardList, TrendingUp, Carrot, Wheat, Sprout, ShieldAlert, ArrowRight } from 'lucide-react';
import { motion } from 'framer-motion';

const FarmerDashboard = () => {
  const [stats, setStats] = useState({ products: 0, orders: 0, revenue: 0 });
  const [loading, setLoading] = useState(true);
  const [hasStore, setHasStore] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const prodRes = await api.get('/api/farmers/products/mine');
        const orderRes = await api.get('/api/farmers/orders/mine');
        
        setStats({
          products: prodRes.total || 0,
          orders: orderRes.total || 0,
          revenue: orderRes.orders?.reduce((acc, curr) => acc + parseFloat(curr.total || 0), 0) || 0
        });
        setHasStore(prodRes.hasStore !== false);
      } catch (error) {
        console.error('Failed to fetch harvest stats', error);
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, []);

  const StatCard = ({ icon: Icon, label, value, color, delay, suffix = "" }) => (
    <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay }}
    >
        <Card className="flex items-center gap-6 p-7 hover:shadow-strong transition-all cursor-default group border-emerald-50 bg-white/80 backdrop-blur-sm">
            <div className={`w-16 h-16 rounded-[1.5rem] flex items-center justify-center transition-transform group-hover:scale-110 duration-300 ${color}`}>
                <Icon className="w-8 h-8" />
            </div>
            <div>
                <p className="text-slate-400 text-xs font-black uppercase tracking-widest mb-1">{label}</p>
                <div className="flex items-baseline gap-2">
                    <p className="text-3xl font-black text-slate-900 tracking-tight">{suffix}{value}</p>
                </div>
            </div>
        </Card>
    </motion.div>
  );

  return (
    <div className="space-y-12">
      {!loading && !hasStore && (
        <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="p-8 bg-amber-50 border-2 border-amber-100 rounded-[2.5rem] flex flex-col md:flex-row items-center justify-between gap-8 shadow-sm">
           <div className="flex items-center gap-6">
              <div className="w-14 h-14 bg-amber-500 rounded-2xl flex items-center justify-center text-white shadow-lg shadow-amber-500/20">
                 <ShieldAlert className="w-8 h-8" />
              </div>
              <div>
                 <h2 className="text-2xl font-black text-slate-900 tracking-tight">Complete Farmer Setup</h2>
                 <p className="text-slate-500 font-medium">Register your official farm profile to start listing crops and accepting orders.</p>
              </div>
           </div>
           <Button onClick={() => navigate('/farmer/setup')} className="bg-slate-900 hover:bg-slate-800 text-white px-8 py-4 rounded-2xl font-black shadow-strong">
              Start Now
              <ArrowRight className="w-5 h-5 ml-2" />
           </Button>
        </motion.div>
      )}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-4xl font-black text-slate-900 tracking-tight mb-2">Harvest Dashboard</h1>
          <p className="text-slate-500 font-medium text-lg">Manage your farm products and track direct-to-customer sales.</p>
        </div>
        <div className="flex items-center gap-3">
            <Button onClick={() => navigate('/farmer/products')} className="shadow-strong bg-emerald-600 hover:bg-emerald-700">
                <Sprout className="w-4 h-4 mr-2" />
                Add New Crop
            </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
        <StatCard 
          icon={Wheat} 
          label="Total Crops" 
          value={stats.products} 
          color="bg-emerald-50 text-emerald-600 shadow-sm ring-1 ring-emerald-100" 
          delay={0.1}
        />
        <StatCard 
          icon={ClipboardList} 
          label="Farm Orders" 
          value={stats.orders} 
          color="bg-amber-50 text-amber-600 shadow-sm ring-1 ring-amber-100" 
          delay={0.2}
        />
        <StatCard 
          icon={TrendingUp} 
          label="Harvest Revenue" 
          value={stats.revenue.toFixed(2)} 
          suffix="₹"
          color="bg-blue-50 text-blue-600 shadow-sm ring-1 ring-blue-100" 
          delay={0.3}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-10">
        <Card className="border-emerald-50 shadow-soft">
          <div className="flex items-center justify-between mb-8">
            <h2 className="text-2xl font-black text-slate-900 tracking-tight">Recent Harvest Orders</h2>
            <Carrot className="text-emerald-500 w-6 h-6" />
          </div>
          <div className="bg-slate-50/50 rounded-[2rem] border-2 border-dashed border-emerald-100 flex flex-col items-center justify-center py-20 px-10 text-center">
                <div className="w-20 h-20 bg-white rounded-full shadow-sm flex items-center justify-center mb-6">
                    <ClipboardList className="w-10 h-10 text-slate-200" />
                </div>
                <p className="text-slate-900 font-black text-xl mb-2">No Recent Orders</p>
                <p className="text-slate-400 font-medium">Your farm products are visible to customers. Orders will appear here.</p>
          </div>
        </Card>

        <Card className="border-emerald-50 shadow-soft bg-emerald-900 text-white relative overflow-hidden">
            <div className="absolute top-[-20%] right-[-10%] w-64 h-64 bg-emerald-800 rounded-full blur-3xl opacity-50" />
            <div className="relative z-10">
                <Sprout className="w-12 h-12 text-emerald-400 mb-6" />
                <h2 className="text-3xl font-black mb-4">Farmer Support</h2>
                <p className="text-emerald-100 font-medium text-lg leading-relaxed mb-8">
                    Your products are pending "100% Verified" status by the GroFo team. Verified products receive 3x more orders!
                </p>
                <div className="bg-emerald-800/50 p-6 rounded-2xl border border-emerald-700">
                    <p className="text-xs font-black uppercase tracking-[0.2em] mb-2 opacity-60">Verification Tip</p>
                    <p className="font-bold text-sm">Upload high-quality photos of your actual field crops to speed up the process.</p>
                </div>
            </div>
        </Card>
      </div>
    </div>
  );
};

export default FarmerDashboard;
