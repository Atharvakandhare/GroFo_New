import React, { useState, useEffect } from 'react';
import { 
  ClipboardList, 
  Search, 
  Filter, 
  MoreVertical, 
  CheckCircle2, 
  XCircle, 
  Clock, 
  Truck, 
  PackageCheck, 
  ChevronRight,
  User,
  MapPin,
  Phone,
  AlertCircle,
  Tag,
  X,
  Receipt,
  RotateCcw,
  Package,
  Calendar,
  Wallet,
  ArrowRight,
  Mail
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../services/api';
import { Button, Card, Input } from '../components/UI';

const STATUS_TABS = [
  { id: 'PENDING', label: 'Incoming', icon: Clock, color: 'text-amber-500', bg: 'bg-amber-50', border: 'border-amber-100' },
  { id: 'ACTIVE', label: 'Operational', icon: Truck, color: 'text-primary-500', bg: 'bg-primary-50', border: 'border-primary-100' },
  { id: 'COMPLETED', label: 'Archived', icon: CheckCircle2, color: 'text-emerald-500', bg: 'bg-emerald-50', border: 'border-emerald-100' },
  { id: 'CANCELLED', label: 'Voided', icon: XCircle, color: 'text-rose-500', bg: 'bg-rose-50', border: 'border-rose-100' },
];

const ACTIVE_STATUSES = ['CONFIRMED', 'PACKED', 'READY', 'OUT_FOR_DELIVERY'];
const COMPLETED_STATUSES = ['DELIVERED'];
const CANCELLED_STATUSES = ['CANCELLED', 'REJECTED'];

const Orders = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('PENDING');
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [rejectionReason, setRejectionReason] = useState('');
  const [showRejectModal, setShowRejectModal] = useState(false);

  useEffect(() => {
    fetchOrders();
  }, []);

  const fetchOrders = async () => {
    try {
      setLoading(true);
      const response = await api.get('/api/orders/store/all');
      if (response.success) {
        setOrders(response.orders || []);
      }
    } catch (err) {
      console.error('Failed to fetch orders', err);
    } finally {
      setLoading(false);
    }
  };

  const handleAcceptOrder = async (orderId) => {
    try {
      const response = await api.post(`/api/orders/${orderId}/accept`);
      if (response.success) {
        fetchOrders();
      }
    } catch (err) {
      alert(err.message || 'Failed to accept order');
    }
  };

  const handleRejectOrder = async () => {
    if (!rejectionReason.trim()) return;
    try {
      const response = await api.post(`/api/orders/${selectedOrder.id}/reject`, { rejectionReason });
      if (response.success) {
        setShowRejectModal(false);
        setRejectionReason('');
        setSelectedOrder(null);
        fetchOrders();
      }
    } catch (err) {
      alert(err.message || 'Failed to reject order');
    }
  };

  const handleUpdateStatus = async (orderId, status) => {
    try {
      const response = await api.patch(`/api/orders/${orderId}/status`, { status });
      if (response.success) {
        fetchOrders();
      }
    } catch (err) {
      alert(err.message || 'Failed to update status');
    }
  };

  const filteredOrders = orders.filter(order => {
    const matchesSearch = order.orderNumber?.toLowerCase().includes(searchQuery.toLowerCase()) || 
                         order.customer?.name?.toLowerCase().includes(searchQuery.toLowerCase());
    
    if (activeTab === 'PENDING') return order.status === 'PENDING' && matchesSearch;
    if (activeTab === 'ACTIVE') return ACTIVE_STATUSES.includes(order.status) && matchesSearch;
    if (activeTab === 'COMPLETED') return COMPLETED_STATUSES.includes(order.status) && matchesSearch;
    if (activeTab === 'CANCELLED') return CANCELLED_STATUSES.includes(order.status) && matchesSearch;
    return matchesSearch;
  });

  const getStatusConfig = (status) => {
    if (status === 'PENDING') return { label: 'New Request', icon: Clock, color: 'text-amber-500', bg: 'bg-amber-50', border: 'border-amber-100' };
    if (ACTIVE_STATUSES.includes(status)) return { label: status.replace(/_/g, ' '), icon: Truck, color: 'text-primary-500', bg: 'bg-primary-50', border: 'border-primary-100' };
    if (COMPLETED_STATUSES.includes(status)) return { label: 'Finalized', icon: CheckCircle2, color: 'text-emerald-500', bg: 'bg-emerald-50', border: 'border-emerald-100' };
    if (CANCELLED_STATUSES.includes(status)) return { label: 'Voided', icon: XCircle, color: 'text-rose-500', bg: 'bg-rose-50', border: 'border-rose-100' };
    return { label: status, icon: Clock, color: 'text-slate-400', bg: 'bg-slate-50', border: 'border-slate-100' };
  };

  const getNextStatus = (currentStatus) => {
    const transitions = {
      'CONFIRMED': 'PACKED',
      'PACKED': 'READY',
      'READY': 'OUT_FOR_DELIVERY',
      'OUT_FOR_DELIVERY': 'DELIVERED'
    };
    return transitions[currentStatus];
  };

  return (
    <div className="space-y-12 pb-20 px-4 md:px-0">
      <motion.div 
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col xl:flex-row xl:items-end justify-between gap-8"
      >
        <div className="space-y-3">
            <h1 className="text-5xl font-black text-slate-900 tracking-tight">Order Pipeline</h1>
            <p className="text-slate-500 font-medium text-lg">Orchestrate your store's delivery operations with precision.</p>
        </div>
        
        <div className="flex flex-col sm:flex-row items-center gap-4 w-full xl:w-auto">
          <div className="relative group w-full sm:w-[400px]">
            <Search className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-300 group-focus-within:text-primary-500 transition-colors" />
            <input 
              type="text"
              placeholder="Search by ID or nomenclature..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-white border-2 border-slate-50 focus:border-primary-500/10 focus:bg-white rounded-[1.5rem] pl-14 pr-6 py-4 text-slate-900 font-bold placeholder-slate-300 transition-all outline-none shadow-soft"
            />
          </div>
          <button 
            onClick={fetchOrders}
            className="p-4 bg-white border-2 border-slate-50 rounded-[1.5rem] text-slate-400 hover:text-primary-500 hover:border-primary-500/10 transition-all shadow-soft group"
          >
            <RotateCcw className={`w-6 h-6 transition-transform duration-700 ${loading ? 'animate-spin' : 'group-hover:rotate-180'}`} />
          </button>
        </div>
      </motion.div>

      <div className="flex flex-wrap gap-4 p-2 bg-slate-50/50 backdrop-blur-md rounded-[2rem] border border-slate-50 w-fit shadow-inner">
        {STATUS_TABS.map((tab) => {
            const count = orders.filter(o => {
                if (tab.id === 'PENDING') return o.status === 'PENDING';
                if (tab.id === 'ACTIVE') return ACTIVE_STATUSES.includes(o.status);
                if (tab.id === 'COMPLETED') return COMPLETED_STATUSES.includes(o.status);
                if (tab.id === 'CANCELLED') return CANCELLED_STATUSES.includes(o.status);
                return false;
            }).length;
            
            return (
                <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id)}
                    className={`flex items-center gap-3 px-8 py-3.5 rounded-[1.5rem] font-black uppercase tracking-widest text-[10px] transition-all duration-300 ${
                    activeTab === tab.id 
                        ? 'bg-white text-slate-900 shadow-strong scale-105 z-10' 
                        : 'text-slate-400 hover:text-slate-600 hover:bg-white/50'
                    }`}
                >
                    <tab.icon className={`w-4 h-4 ${activeTab === tab.id ? tab.color : 'text-slate-300'}`} />
                    {tab.label}
                    {count > 0 && (
                        <span className={`ml-2 px-2 py-0.5 rounded-lg text-[9px] ${
                        activeTab === tab.id ? tab.bg + ' ' + tab.color : 'bg-slate-200 text-slate-500'
                        }`}>
                        {count}
                        </span>
                    )}
                </button>
            );
        })}
      </div>

      <div className="grid grid-cols-1 gap-8">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-40 gap-6">
            <div className="w-16 h-16 border-4 border-primary-500/10 border-t-primary-500 rounded-full animate-spin" />
            <p className="text-slate-400 font-black uppercase tracking-[0.2em] text-[10px]">Synchronizing Matrix...</p>
          </div>
        ) : filteredOrders.length === 0 ? (
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex flex-col items-center justify-center py-40 bg-white rounded-[3rem] border-4 border-dashed border-slate-50 shadow-soft"
          >
            <div className="w-24 h-24 bg-slate-50 rounded-[2.5rem] flex items-center justify-center mb-8">
                <ClipboardList className="w-12 h-12 text-slate-200" />
            </div>
            <p className="text-2xl font-black text-slate-900 mb-2">Workspace Sanitized</p>
            <p className="text-slate-400 font-medium">No {activeTab.toLowerCase()} orders currently requiring interaction.</p>
          </motion.div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 2xl:grid-cols-3 gap-8">
            {filteredOrders.map((order, idx) => {
                const config = getStatusConfig(order.status);
                const nextStatus = getNextStatus(order.status);

                return (
                <motion.div
                    key={order.id}
                    initial={{ opacity: 0, y: 30 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: idx * 0.05 }}
                    className="group"
                >
                    <Card className={`h-full border-slate-50 shadow-soft hover:shadow-strong transition-all duration-500 p-8 flex flex-col justify-between ${
                        order.slaBreached && order.status === 'PENDING' ? 'border-l-8 border-l-rose-500' : 'border-l-8 border-l-transparent'
                    }`}>
                        <div className="space-y-6">
                            <div className="flex items-center justify-between">
                                <span className={`px-4 py-1.5 rounded-full text-[9px] font-black uppercase tracking-widest border ${config.bg} ${config.color} ${config.border}`}>
                                    {config.label}
                                </span>
                                <div className="text-right">
                                    <p className="text-xs font-black text-slate-300 uppercase tracking-widest">{new Date(order.createdAt).toLocaleDateString()}</p>
                                    <p className="text-[10px] font-bold text-slate-400">{new Date(order.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</p>
                                </div>
                            </div>

                            <div className="flex items-center gap-5">
                                <div className={`w-16 h-16 rounded-[1.5rem] flex items-center justify-center shadow-sm ${config.bg}`}>
                                    <config.icon className={`w-8 h-8 ${config.color}`} />
                                </div>
                                <div>
                                    <h3 className="text-xl font-black text-slate-900 tracking-tight group-hover:text-primary-500 transition-colors uppercase">{order.orderNumber}</h3>
                                    <p className="text-slate-500 font-bold flex items-center gap-2 mt-1">
                                        <User className="w-3.5 h-3.5 text-slate-300" />
                                        {order.customer?.name}
                                    </p>
                                </div>
                            </div>

                            <div className="flex items-center justify-between p-5 bg-slate-50 rounded-3xl border border-slate-100">
                                <div className="flex flex-col">
                                    <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Fiscal Value</span>
                                    <span className="text-lg font-black text-slate-900">₹{order.totalAmount}</span>
                                </div>
                                <div className="flex flex-col text-right">
                                    <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Consignment</span>
                                    <span className="text-xs font-bold text-slate-700">{order.items?.length || 0} Entities</span>
                                </div>
                            </div>

                            {order.slaBreached && order.status === 'PENDING' && (
                                <div className="flex items-center gap-3 p-4 bg-rose-50 border border-rose-100 rounded-2xl animate-pulse">
                                    <AlertCircle className="w-5 h-5 text-rose-500" />
                                    <span className="text-[10px] font-black text-rose-600 uppercase tracking-widest">SLA Limit Breached</span>
                                </div>
                            )}
                        </div>

                        <div className="flex flex-wrap gap-3 mt-10">
                            <Button 
                                variant="ghost" 
                                onClick={() => setSelectedOrder(order)}
                                className="flex-1 bg-slate-50 hover:bg-slate-100 font-black text-[10px] uppercase tracking-widest text-slate-500 px-4"
                            >
                                Spec Sheet
                            </Button>
                            
                            {order.status === 'PENDING' && (
                                <>
                                <Button 
                                    className="flex-1 bg-emerald-500 hover:bg-emerald-600 text-white shadow-strong shadow-emerald-500/20 font-black text-[10px] uppercase tracking-widest px-4" 
                                    onClick={() => handleAcceptOrder(order.id)}
                                >
                                    Authorize
                                </Button>
                                <button 
                                    className="p-3 bg-rose-50 text-rose-500 hover:bg-rose-500 hover:text-white rounded-xl transition-all"
                                    onClick={() => {
                                        setSelectedOrder(order);
                                        setShowRejectModal(true);
                                    }}
                                >
                                    <XCircle className="w-5 h-5" />
                                </button>
                                </>
                            )}

                            {nextStatus && (
                                <Button 
                                    className="flex-1 shadow-strong group/btn h-12" 
                                    onClick={() => handleUpdateStatus(order.id, nextStatus)}
                                >
                                    <div className="flex items-center gap-2">
                                        <span className="font-black text-[10px] uppercase tracking-widest">{nextStatus.replace(/_/g, ' ')}</span>
                                        <ArrowRight className="w-4 h-4 group-hover/btn:translate-x-1 transition-transform" />
                                    </div>
                                </Button>
                            )}
                        </div>
                    </Card>
                </motion.div>
                );
            })}
          </div>
        )}
      </div>

      {/* Order Details Modal */}
      <AnimatePresence>
        {selectedOrder && !showRejectModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-slate-900/60 backdrop-blur-md">
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 100 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 100 }}
              transition={{ type: "spring", damping: 25, stiffness: 200 }}
              className="relative w-full max-w-2xl"
            >
              <Card className="p-10 border-slate-50 shadow-2xl relative max-h-[90vh] overflow-y-auto">
                <button 
                onClick={() => setSelectedOrder(null)} 
                className="absolute top-8 right-8 p-3 bg-slate-50 text-slate-400 hover:text-rose-500 rounded-2xl transition-all"
                >
                    <X className="w-6 h-6" />
                </button>

                <div className="mb-12">
                    <div className="flex items-center gap-4 mb-4">
                        <div className="p-3 bg-primary-50 text-primary-500 rounded-2xl shadow-sm">
                            <Receipt className="w-6 h-6" />
                        </div>
                        <div>
                            <h2 className="text-3xl font-black text-slate-900 tracking-tight">Order Specification</h2>
                            <p className="text-slate-400 font-bold tracking-widest uppercase text-[10px] mt-1">{selectedOrder.orderNumber}</p>
                        </div>
                    </div>
                    {selectedOrder.couponCode && (
                      <div className="mt-4 flex items-center gap-2 text-[10px] font-black text-emerald-600 bg-emerald-50 px-4 py-1.5 rounded-xl w-fit border border-emerald-100 uppercase tracking-widest">
                        <Tag className="w-3.5 h-3.5" />
                        Offer Redelivery: {selectedOrder.couponCode}
                      </div>
                    )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-10 mb-12">
                  <div className="space-y-6">
                    <h4 className="text-[11px] font-black text-slate-400 uppercase tracking-[0.2em] mb-4 flex items-center gap-2">
                      <User className="w-4 h-4" /> Client Metadata
                    </h4>
                    <div className="p-6 bg-slate-50 rounded-[1.5rem] border border-slate-100">
                        <p className="text-xl font-black text-slate-900 mb-2">{selectedOrder.customer?.name}</p>
                        <div className="flex flex-col gap-2">
                            <p className="flex items-center gap-2 text-slate-600 font-bold text-sm">
                            <Phone className="w-3.5 h-3.5 text-slate-300" /> {selectedOrder.customer?.phone}
                            </p>
                            <p className="flex items-center gap-2 text-slate-400 font-medium text-xs">
                            <Mail className="w-3.5 h-3.5 text-slate-300" /> {selectedOrder.customer?.email}
                            </p>
                        </div>
                    </div>
                  </div>
                  <div className="space-y-6">
                    <h4 className="text-[11px] font-black text-slate-400 uppercase tracking-[0.2em] mb-4 flex items-center gap-2">
                      <MapPin className="w-4 h-4" /> Logistics Node
                    </h4>
                    {selectedOrder.deliveryAddress ? (
                      <div className="p-6 bg-slate-50 rounded-[1.5rem] border border-slate-100">
                        <p className="font-black text-slate-900 mb-2">{selectedOrder.deliveryAddress.addressName}</p>
                        <p className="text-sm font-medium text-slate-600 leading-relaxed">
                          {selectedOrder.deliveryAddress.completeAddress}<br/>
                          <span className="text-[10px] font-black uppercase text-slate-400 mt-2 block tracking-widest">Landmark:</span>
                          <span className="text-slate-900">{selectedOrder.deliveryAddress.landmark || 'Not Specified'}</span>
                        </p>
                      </div>
                    ) : (
                      <div className="p-6 bg-slate-50 rounded-[1.5rem] border border-slate-100 italic text-slate-400 text-sm">
                        Geographic coordinates not anchored.
                      </div>
                    )}
                  </div>
                </div>

                <div className="mb-12">
                  <h4 className="text-[11px] font-black text-slate-400 uppercase tracking-[0.2em] mb-6 flex items-center gap-2">
                    <Package className="w-4 h-4" /> Manifest
                  </h4>
                  <div className="space-y-4 max-h-[300px] overflow-y-auto pr-4 custom-scrollbar">
                    {selectedOrder.items?.map((item, idx) => (
                      <div key={idx} className="flex items-center justify-between p-5 bg-white rounded-[1.5rem] border-2 border-slate-50 group hover:border-primary-100 transition-all duration-300">
                        <div className="flex items-center gap-5">
                          <div className="w-14 h-14 bg-slate-50 rounded-2xl flex items-center justify-center p-1 overflow-hidden shadow-sm group-hover:scale-105 transition-transform duration-500">
                            {item.productImage ? <img src={item.productImage} className="w-full h-full object-cover" alt="" /> : <Package className="w-6 h-6 text-slate-200" />}
                          </div>
                          <div>
                            <p className="font-black text-slate-900 group-hover:text-primary-500 transition-colors uppercase text-sm tracking-tight">{item.productName}</p>
                            <p className="text-[10px] font-black text-slate-400 mt-1 uppercase tracking-widest">{item.quantity} Unit × ₹{item.price}</p>
                          </div>
                        </div>
                        <p className="font-black text-slate-900">₹{item.total}</p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="bg-slate-900 rounded-[2.5rem] p-10 text-white shadow-2xl relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-64 h-64 bg-primary-500/10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2" />
                    <div className="absolute bottom-0 left-0 w-32 h-32 bg-primary-500/5 rounded-full blur-2xl translate-y-1/2 -translate-x-1/2" />
                    
                    <div className="relative z-10 space-y-4">
                        <div className="flex justify-between items-center text-slate-400 text-sm font-bold uppercase tracking-widest">
                            <span>Subtotal</span>
                            <span>₹{selectedOrder.subtotal}</span>
                        </div>
                        <div className="flex justify-between items-center text-slate-400 text-sm font-bold uppercase tracking-widest">
                            <span>Logistics Fee</span>
                            <span>₹{selectedOrder.deliveryFee}</span>
                        </div>
                        {parseFloat(selectedOrder.discount) > 0 && (
                            <div className="flex justify-between items-center text-rose-400 text-sm font-bold uppercase tracking-widest">
                            <span>Incentive Discount</span>
                            <span>-₹{selectedOrder.discount}</span>
                            </div>
                        )}
                        <div className="pt-8 mt-4 border-t border-slate-800 flex justify-between items-end">
                            <div className="flex flex-col">
                                <span className="text-[11px] font-black text-slate-500 uppercase tracking-[0.2em] mb-1">Final Settlement</span>
                                <span className="text-4xl font-black text-white tracking-tighter">₹{selectedOrder.totalAmount}</span>
                            </div>
                            <div className="flex items-center gap-2 bg-primary-500 font-black px-5 py-2 rounded-xl text-[10px] uppercase tracking-widest shadow-strong shadow-primary-500/20">
                                <Wallet className="w-4 h-4" />
                                Payment: COD
                            </div>
                        </div>
                    </div>
                </div>
              </Card>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Reject Modal */}
      <AnimatePresence>
        {showRejectModal && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-6 bg-slate-900/80 backdrop-blur-md">
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 50 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 50 }}
              className="relative w-full max-w-md"
            >
              <Card className="p-10 shadow-2xl border-slate-50">
                <div className="w-16 h-16 bg-rose-50 text-rose-500 rounded-2xl flex items-center justify-center mb-8">
                    <XCircle className="w-10 h-10" />
                </div>
                <h3 className="text-2xl font-black text-slate-900 mb-4">Void Order Request</h3>
                <p className="text-slate-500 font-medium leading-relaxed mb-10">Provide a formal justification for this cancellation. This data will be relayed to the client node.</p>
                
                <div className="space-y-8">
                    <Input
                        label="Cancellation Justification"
                        placeholder="e.g. Protocol violation, Inventory exhaustion"
                        value={rejectionReason}
                        onChange={(e) => setRejectionReason(e.target.value)}
                    />
                    <div className="flex gap-4 pt-4">
                        <Button variant="ghost" className="flex-1 font-black text-[10px] uppercase tracking-widest text-slate-400 py-4" onClick={() => setShowRejectModal(false)}>Retain</Button>
                        <Button className="flex-1 bg-rose-500 hover:bg-rose-600 shadow-strong shadow-rose-500/20 font-black text-[10px] uppercase tracking-widest py-4" onClick={handleRejectOrder}>
                            Confirm Void
                        </Button>
                    </div>
                </div>
              </Card>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Orders;
