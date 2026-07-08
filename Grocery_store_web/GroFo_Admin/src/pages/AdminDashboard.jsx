import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { Card, Button, Input } from '../components/UI';
import { LayoutGrid, Store, Package, Users, ChevronRight, CheckCircle, Clock, PlusCircle, Settings, TrendingUp, ArrowRight } from 'lucide-react';
import { motion } from 'framer-motion';

const AdminDashboard = () => {
  const [stats, setStats] = useState({ stores: 0, pending: 0, products: 0, users: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const storesRes = await api.get('/api/stores/admin/list');
        setStats({
          stores: storesRes.total || 0,
          pending: storesRes.stores?.filter(s => !s.isApproved).length || 0,
          products: 124, // Mock for visual polish
          users: 85,     // Mock for visual polish
        });
      } catch (error) {
        console.error('Failed to fetch stats', error);
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, []);

  const StatCard = ({ icon: Icon, label, value, color, delay }) => (
    <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay }}
    >
        <Card className="flex items-center gap-6 p-7 hover:shadow-strong transition-all cursor-default group border-slate-50">
            <div className={`w-16 h-16 rounded-[1.5rem] flex items-center justify-center transition-transform group-hover:scale-110 duration-300 ${color}`}>
                <Icon className="w-8 h-8" />
            </div>
            <div>
                <p className="text-slate-400 text-xs font-black uppercase tracking-widest mb-1">{label}</p>
                <div className="flex items-baseline gap-2">
                    <p className="text-3xl font-black text-slate-900 tracking-tight">{value}</p>
                    <span className="text-[10px] font-bold text-emerald-500 bg-emerald-50 px-2 py-0.5 rounded-full flex items-center gap-1">
                        <TrendingUp className="w-3 h-3" />
                        +12%
                    </span>
                </div>
            </div>
        </Card>
    </motion.div>
  );

  return (
    <div className="space-y-12">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-4xl font-black text-slate-900 tracking-tight mb-2">Platform Overview</h1>
          <p className="text-slate-500 font-medium text-lg">Real-time performance metrics and marketplace health.</p>
        </div>
        <div className="flex items-center gap-3">
            <Button variant="outline" className="shadow-sm border-slate-200">
                <Settings className="w-4 h-4" />
                Config
            </Button>
            <Button className="shadow-strong">
                <PlusCircle className="w-4 h-4" />
                Add Merchant
            </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
        <StatCard 
          icon={Store} 
          label="Active Stores" 
          value={stats.stores} 
          color="bg-primary-50 text-primary-500 shadow-sm ring-1 ring-primary-100" 
          delay={0.1}
        />
        <StatCard 
          icon={Clock} 
          label="Onboarding" 
          value={stats.pending} 
          color="bg-amber-50 text-amber-500 shadow-sm ring-1 ring-amber-100" 
          delay={0.2}
        />
        <StatCard 
          icon={Package} 
          label="Inventory Items" 
          value={stats.products} 
          color="bg-indigo-50 text-indigo-500 shadow-sm ring-1 ring-indigo-100" 
          delay={0.3}
        />
        <StatCard 
          icon={Users} 
          label="End Customers" 
          value={stats.users} 
          color="bg-rose-50 text-rose-500 shadow-sm ring-1 ring-rose-100" 
          delay={0.4}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
        <Card className="lg:col-span-2 border-slate-50 shadow-soft">
          <div className="flex items-center justify-between mb-10 border-b border-slate-50 pb-6">
            <div>
                <h2 className="text-2xl font-black text-slate-900 tracking-tight">Recent Registrations</h2>
                <p className="text-slate-400 text-sm font-medium mt-1">Pending approval from admin</p>
            </div>
            <Button variant="ghost" className="text-slate-400 hover:text-primary-500 font-bold">
                See All
                <ArrowRight className="w-4 h-4" />
            </Button>
          </div>
          <div className="space-y-6">
            <div className="bg-slate-50/50 rounded-[2rem] border-2 border-dashed border-slate-100 flex flex-col items-center justify-center py-20 px-10 text-center">
                <div className="w-20 h-20 bg-white rounded-full shadow-sm flex items-center justify-center mb-6">
                    <Store className="w-10 h-10 text-slate-200" />
                </div>
                <p className="text-slate-900 font-black text-xl mb-2">No New Stores</p>
                <p className="text-slate-400 font-medium max-w-xs">New store applications will appear here for your review and approval.</p>
            </div>
          </div>
        </Card>

        <Card className="border-slate-50 shadow-soft">
          <h2 className="text-2xl font-black text-slate-900 tracking-tight mb-10">System Control</h2>
          <div className="space-y-4">
            <Button variant="outline" className="w-full justify-between py-5 border-slate-100 hover:border-primary-500/30 group">
              <span className="flex items-center gap-4">
                <div className="p-2 bg-emerald-50 text-emerald-500 rounded-xl group-hover:bg-emerald-500 group-hover:text-white transition-colors">
                    <CheckCircle className="w-5 h-5" />
                </div>
                <span className="font-bold text-slate-700">Approve Entities</span>
              </span>
              <ChevronRight className="w-4 h-4 text-slate-300" />
            </Button>
            
            <Button variant="outline" className="w-full justify-between py-5 border-slate-100 hover:border-primary-500/30 group">
              <span className="flex items-center gap-4">
                <div className="p-2 bg-indigo-50 text-indigo-500 rounded-xl group-hover:bg-indigo-500 group-hover:text-white transition-colors">
                    <LayoutGrid className="w-5 h-5" />
                </div>
                <span className="font-bold text-slate-700">Category Logic</span>
              </span>
              <ChevronRight className="w-4 h-4 text-slate-300" />
            </Button>

            <Button variant="outline" className="w-full justify-between py-5 border-slate-100 hover:border-primary-500/30 group">
              <span className="flex items-center gap-4">
                <div className="p-2 bg-slate-50 text-slate-500 rounded-xl group-hover:bg-slate-900 group-hover:text-white transition-colors">
                    <Settings className="w-5 h-5" />
                </div>
                <span className="font-bold text-slate-700">Service Nodes</span>
              </span>
              <ChevronRight className="w-4 h-4 text-slate-300" />
            </Button>

            <div className="mt-10 p-6 bg-primary-500 rounded-[2rem] text-white relative overflow-hidden group cursor-pointer shadow-strong shadow-primary-500/20">
                <div className="absolute top-[-20%] right-[-10%] w-32 h-32 bg-white/10 rounded-full blur-2xl group-hover:scale-110 transition-transform" />
                <p className="text-xs font-black uppercase tracking-widest opacity-80 mb-2">Quick Tip</p>
                <p className="font-bold text-sm leading-relaxed">Regularly audit pending stores to ensure high marketplace quality.</p>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
};

export default AdminDashboard;

