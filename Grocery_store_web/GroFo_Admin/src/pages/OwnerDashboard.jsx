import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { Card, Button } from '../components/UI';
import { Package, TrendingUp, ShoppingBag, Clock, AlertTriangle, Plus, LayoutGrid, Store, ArrowRight, Wallet, CheckCircle2, ShoppingBasket } from 'lucide-react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';

const OwnerDashboard = () => {
  const [store, setStore] = useState(null);
  const [stats, setStats] = useState({ products: 0, orders: 0, lowStock: 0, revenue: 0 });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const storeRes = await api.get('/api/stores/me/store');
        if (storeRes.success) {
          setStore(storeRes.store);
          
          const productsRes = await api.get('/api/products/owner/mine');
          const lowStockRes = await api.get('/api/products/owner/low-stock');
          
          setStats({
            products: productsRes.total || 0,
            orders: 14, // Mock for visual polish
            lowStock: lowStockRes.total || 0,
            revenue: 1250.50, // Mock for visual polish
          });
        }
      } catch (error) {
        console.error('Failed to fetch dashboard data', error);
      } finally {
        setLoading(false);
      }
    };
    fetchDashboardData();
  }, []);

  if (loading) return (
    <div className="flex items-center justify-center min-h-[60vh]">
        <div className="w-12 h-12 border-4 border-primary-500/20 border-t-primary-500 rounded-full animate-spin" />
    </div>
  );

  if (!store) {
    return (
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="max-w-3xl mx-auto mt-12"
      >
        <Card className="p-16 text-center border-slate-100 shadow-strong">
            <div className="w-24 h-24 bg-primary-50 rounded-[2.5rem] flex items-center justify-center mx-auto mb-10 shadow-sm">
                <Store className="w-12 h-12 text-primary-500" />
            </div>
            <h1 className="text-4xl font-black text-slate-900 mb-4 tracking-tight">Setup Your Store</h1>
            <p className="text-slate-500 font-medium text-lg mb-12 max-w-sm mx-auto leading-relaxed">
            Your journey as a GroFo merchant starts here. Register your store to begin listing products and taking orders.
            </p>
            <Link to="/owner/register-store">
            <Button className="px-12 py-4 text-lg shadow-strong">Create My Store Portfolio</Button>
            </Link>
        </Card>
      </motion.div>
    );
  }

  const StatCard = ({ icon: Icon, label, value, color, description, delay }) => (
    <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay }}
    >
        <Card className="flex flex-col gap-6 p-7 border-slate-50 hover:shadow-strong transition-all group">
            <div className="flex items-center justify-between">
                <div className={`w-14 h-14 rounded-2xl flex items-center justify-center transition-transform group-hover:scale-110 duration-300 ${color}`}>
                    <Icon className="w-7 h-7" />
                </div>
                <div className="flex items-center gap-1.5 px-2 py-1 bg-emerald-50 rounded-full">
                    <TrendingUp className="w-3.5 h-3.5 text-emerald-500" />
                    <span className="text-[10px] font-black text-emerald-600 uppercase">+15%</span>
                </div>
            </div>
            <div>
                <p className="text-slate-400 text-xs font-black uppercase tracking-[0.1em] mb-1">{label}</p>
                <p className="text-3xl font-black text-slate-900 tracking-tight">{value}</p>
                <p className="text-xs font-bold text-slate-400 mt-2 flex items-center gap-1.5">
                    <CheckCircle2 className="w-3 h-3 text-emerald-500" />
                    {description}
                </p>
            </div>
        </Card>
    </motion.div>
  );

  return (
    <div className="space-y-12">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-8">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <h1 className="text-4xl font-black text-slate-900 tracking-tight">Bonjour, {store?.name?.split(' ')[0] || 'Partner'}!</h1>
            <div className="w-3 h-3 bg-emerald-500 rounded-full animate-pulse border-4 border-emerald-50"></div>
          </div>
          <p className="text-slate-500 font-medium text-lg">Your store's pulse at a glance.</p>
        </div>
        <div className="flex items-center gap-4">
            {store.isApproved ? (
            <Link to="/owner/products">
                <Button className="shadow-strong px-8 flex items-center gap-3">
                    <Plus className="w-5 h-5" />
                    List New Product
                </Button>
            </Link>
            ) : (
            <div className="flex items-center gap-4 px-6 py-4 bg-amber-50 border-2 border-amber-100 rounded-[1.5rem] text-amber-600 shadow-sm">
                <Clock className="w-5 h-5 animate-spin-slow" />
                <div className="flex flex-col">
                    <span className="font-black text-xs uppercase tracking-widest">Pending Access</span>
                    <span className="text-[11px] font-bold opacity-80">Admin review in progress</span>
                </div>
            </div>
            )}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
        <StatCard 
          icon={ShoppingBag} 
          label="Live Orders" 
          value={stats.orders} 
          color="bg-primary-50 text-primary-500 shadow-sm ring-1 ring-primary-100"
          description="Ready for dispatch"
          delay={0.1}
        />
        <StatCard 
          icon={Package} 
          label="Inventory Items" 
          value={stats.products} 
          color="bg-indigo-50 text-indigo-500 shadow-sm ring-1 ring-indigo-100"
          description="Managed listings"
          delay={0.2}
        />
        <StatCard 
          icon={AlertTriangle} 
          label="Refill Alerts" 
          value={stats.lowStock} 
          color="bg-rose-50 text-rose-500 shadow-sm ring-1 ring-rose-100"
          description="Low stock priority"
          delay={0.3}
        />
        <StatCard 
          icon={Wallet} 
          label="Daily Revenue" 
          value={`₹${stats.revenue}`} 
          color="bg-emerald-50 text-emerald-500 shadow-sm ring-1 ring-emerald-100"
          description="Today's earnings"
          delay={0.4}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
        <Card className="lg:col-span-2 border-slate-50 shadow-soft">
          <div className="flex items-center justify-between mb-10 border-b border-slate-50 pb-6">
            <div>
                <h2 className="text-2xl font-black text-slate-900 tracking-tight">Recent Activity</h2>
                <p className="text-slate-400 text-sm font-medium mt-1">Transaction log</p>
            </div>
            <Button variant="ghost" className="text-slate-400 hover:text-primary-500 font-bold">
                History
                <ArrowRight className="w-4 h-4" />
            </Button>
          </div>
          <div className="bg-slate-50/50 rounded-[2.5rem] border-2 border-dashed border-slate-100 flex flex-col items-center justify-center py-24 text-center">
            <div className="w-20 h-20 bg-white rounded-full shadow-sm flex items-center justify-center mb-6">
                <ShoppingBag className="w-10 h-10 text-slate-200" />
            </div>
            <p className="text-slate-900 font-black text-xl mb-2">Awaiting Orders</p>
            <p className="text-slate-400 font-medium max-w-xs">Once customers start purchasing from your store, their orders will appear right here.</p>
          </div>
        </Card>

        <Card className="border-slate-50 shadow-soft">
          <h2 className="text-2xl font-black text-slate-900 tracking-tight mb-10">Store Insights</h2>
          <div className="space-y-6">
            <div className="p-6 bg-slate-50 rounded-[2rem] border border-slate-100 group cursor-pointer hover:bg-white hover:shadow-strong transition-all">
                <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">Leaderboard</p>
                <div className="flex items-center justify-center py-10 flex-col gap-4">
                    <TrendingUp className="w-12 h-12 text-slate-200" />
                    <p className="text-slate-400 font-bold text-sm">No sales data yet</p>
                </div>
            </div>

            <div className="p-8 bg-slate-900 rounded-[2.5rem] text-white relative overflow-hidden group shadow-strong shadow-slate-900/10">
                <div className="absolute top-[-20%] left-[-10%] w-32 h-32 bg-primary-500/20 rounded-full blur-2xl group-hover:scale-125 transition-transform" />
                <ShoppingBasket className="w-8 h-8 text-primary-500 mb-6" />
                <h3 className="text-xl font-black mb-3">Expand Inventory?</h3>
                <p className="text-slate-400 text-sm leading-relaxed mb-6">Diversifying your product categories can increase store visibility by up to 40%.</p>
                <Button variant="outline" className="w-full border-slate-700 text-white hover:bg-white hover:text-slate-900 py-4">Explore Trends</Button>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
};

export default OwnerDashboard;

