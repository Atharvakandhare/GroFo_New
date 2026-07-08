import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { Card, Button, Input } from '../components/UI';
import { Search, Filter, Loader2, ClipboardList, User, MapPin, Phone, IndianRupee, Clock, CheckCircle2, ChevronRight, Package, Sprout } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const MyFarmOrders = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  useEffect(() => {
    fetchOrders();
  }, []);

  const fetchOrders = async () => {
    try {
      const res = await api.get('/api/farmers/orders/mine');
      setOrders(res.orders || []);
    } catch (error) {
      console.error('Failed to fetch harvest orders', error);
    } finally {
      setLoading(false);
    }
  };

  const StatusBadge = ({ status }) => {
    const styles = {
      'PENDING': 'bg-amber-50 text-amber-600 ring-amber-100',
      'CONFIRMED': 'bg-blue-50 text-blue-600 ring-blue-100',
      'DELIVERED': 'bg-emerald-50 text-emerald-600 ring-emerald-100',
      'CANCELLED': 'bg-rose-50 text-rose-600 ring-rose-100',
    }[status] || 'bg-slate-50 text-slate-600 ring-slate-100';

    return (
      <span className={`px-4 py-1.5 rounded-full text-[10px] font-black uppercase tracking-widest ring-1 ${styles}`}>
        {status}
      </span>
    );
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-4xl font-black text-slate-900 tracking-tight mb-2">Farm Orders</h1>
          <p className="text-slate-500 font-medium text-lg">Direct crop orders from customers via Prakriti Harvest.</p>
        </div>
        <div className="flex items-center gap-3">
            <div className="bg-emerald-50 text-emerald-700 px-6 py-3 rounded-2xl border border-emerald-100 flex items-center gap-3">
                <Sprout className="w-5 h-5" />
                <span className="font-bold">Organic Trusted Farm</span>
            </div>
        </div>
      </div>

      <div className="flex flex-col md:flex-row gap-4">
        <div className="relative flex-1 group">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5 transition-colors group-focus-within:text-emerald-500" />
          <Input 
            placeholder="Search order ID or crop name..." 
            className="pl-12 py-4 bg-white border-slate-100 shadow-sm focus:ring-emerald-500"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <Button variant="outline" className="px-6 py-4 border-slate-100 bg-white">
          <Filter className="w-5 h-5 mr-2" />
          Filter By Status
        </Button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-40">
          <Loader2 className="w-12 h-12 text-emerald-500 animate-spin" />
        </div>
      ) : (
        <div className="space-y-6">
          {orders.length > 0 ? orders.map((order) => (
            <Card key={order.id} className="p-0 overflow-hidden border-slate-50 hover:shadow-strong transition-all duration-300">
              <div className="flex flex-col lg:flex-row">
                {/* Left Side: Order Info */}
                <div className="flex-1 p-8 lg:border-r border-slate-50">
                  <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
                    <div className="flex items-center gap-4">
                      <div className="w-14 h-14 bg-emerald-50 text-emerald-600 rounded-2xl flex items-center justify-center">
                        <ClipboardList className="w-7 h-7" />
                      </div>
                      <div>
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Order #</p>
                        <p className="text-xl font-black text-slate-900 tracking-tight">{order.id.split('-')[0].toUpperCase()}</p>
                      </div>
                    </div>
                    <StatusBadge status={order.status} />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <div className="space-y-6">
                      <div className="flex items-start gap-4">
                        <div className="p-2 bg-slate-50 rounded-xl">
                          <User className="w-5 h-5 text-slate-400" />
                        </div>
                        <div>
                          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Customer</p>
                          <p className="font-bold text-slate-900">{order.user?.name || 'Customer'}</p>
                        </div>
                      </div>
                      <div className="flex items-start gap-4">
                        <div className="p-2 bg-slate-50 rounded-xl">
                          <MapPin className="w-5 h-5 text-slate-400" />
                        </div>
                        <div>
                          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Delivery Location</p>
                          <p className="font-bold text-slate-900 text-sm">{order.address?.addressLine1 || 'Main St'}, {order.address?.city || 'City'}</p>
                        </div>
                      </div>
                    </div>
                    <div className="space-y-6">
                      <div className="flex items-start gap-4">
                        <div className="p-2 bg-slate-50 rounded-xl">
                          <Clock className="w-5 h-5 text-slate-400" />
                        </div>
                        <div>
                          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Order Date</p>
                          <p className="font-bold text-slate-900">{new Date(order.createdAt).toLocaleDateString()} at {new Date(order.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
                        </div>
                      </div>
                      <div className="flex items-start gap-4">
                         <div className="p-2 bg-emerald-50 rounded-xl">
                           <IndianRupee className="w-5 h-5 text-emerald-600" />
                         </div>
                         <div>
                           <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">Total Payout</p>
                           <p className="text-xl font-black text-emerald-600">₹{parseFloat(order.total).toFixed(2)}</p>
                         </div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Right Side: Items & Action */}
                <div className="w-full lg:w-[400px] bg-slate-50/30 p-8 flex flex-col">
                  <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest mb-6">Order Items</h3>
                  <div className="space-y-4 flex-1">
                    {order.items?.map((item, idx) => (
                      <div key={idx} className="flex items-center justify-between group">
                        <div className="flex items-center gap-4">
                          <div className="w-12 h-12 bg-white rounded-xl shadow-sm border border-slate-100 flex items-center justify-center text-emerald-500 font-black">
                            {item.quantity}x
                          </div>
                          <div>
                            <p className="font-bold text-slate-900 group-hover:text-emerald-600 transition-colors">{item.product?.name}</p>
                            <p className="text-[10px] font-bold text-slate-400 text-emerald-500">
                                {item.product?.isVerified ? '✓ 100% Verified Crop' : 'Pending Verification'}
                            </p>
                          </div>
                        </div>
                        <p className="font-black text-slate-700">₹{item.price}</p>
                      </div>
                    ))}
                  </div>
                  <div className="mt-8 pt-6 border-t border-slate-100 flex items-center gap-3">
                    <Button className="flex-1 bg-white text-slate-900 border border-slate-200 hover:bg-slate-50 py-4 font-bold">
                        View Details
                    </Button>
                    {order.status === 'PENDING' && (
                        <Button className="bg-emerald-600 hover:bg-emerald-700 shadow-strong shadow-emerald-500/20 py-4 font-bold flex-[1.5]">
                            Schedule Harvest Pickup
                        </Button>
                    )}
                  </div>
                </div>
              </div>
            </Card>
          )) : (
            <div className="bg-slate-50/50 rounded-[2.5rem] border-2 border-dashed border-slate-100 flex flex-col items-center justify-center py-40 px-10 text-center">
              <div className="w-24 h-24 bg-white rounded-full shadow-sm flex items-center justify-center mb-8">
                <ClipboardList className="w-12 h-12 text-slate-200" />
              </div>
              <h2 className="text-2xl font-black text-slate-900 tracking-tight mb-3">No Harvest Orders Yet</h2>
              <p className="text-slate-400 font-medium max-w-sm mb-10">When customers order your farm-direct products, they will appear here for pickup scheduling.</p>
              <Button className="bg-emerald-600 shadow-strong hover:bg-emerald-700">Explore Market Demand</Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default MyFarmOrders;
