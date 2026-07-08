import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { Card, Button, Input } from '../components/UI';
import { Search, Filter, Loader2, ShieldCheck, ShieldAlert, Store, Package, User, CheckCircle2, XCircle, ExternalLink, Image as ImageIcon, Sprout } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const ProductVerification = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [verifyingId, setVerifyingId] = useState(null);

  useEffect(() => {
    fetchPendingProducts();
  }, []);

  const fetchPendingProducts = async () => {
    try {
      const res = await api.get('/api/verify/pending');
      setProducts(res.products || []);
    } catch (error) {
      console.error('Failed to fetch unverified products', error);
    } finally {
      setLoading(false);
    }
  };

  const handleVerify = async (productId, isVerified) => {
    setVerifyingId(productId);
    try {
      await api.patch(`/api/verify/${productId}`, { isVerified });
      setProducts(products.filter(p => p.id !== productId));
    } catch (error) {
      console.error('Verification update failed', error);
    } finally {
      setVerifyingId(null);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-4xl font-black text-slate-900 tracking-tight mb-2">Quality Assurance</h1>
          <p className="text-slate-500 font-medium text-lg">Review and badge farm-direct products as "100% Verified".</p>
        </div>
        <div className="flex items-center gap-3">
            <div className="bg-primary-50 text-primary-600 px-6 py-3 rounded-2xl border border-primary-100 flex items-center gap-3">
                <ShieldCheck className="w-5 h-5 text-primary-500" />
                <span className="font-bold">{products.length} Pending Actions</span>
            </div>
        </div>
      </div>

      <div className="flex flex-col md:flex-row gap-4">
        <div className="relative flex-1 group">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5 transition-colors group-focus-within:text-primary-500" />
          <Input 
            placeholder="Search farm or crop name..." 
            className="pl-12 py-4 bg-white border-slate-100 shadow-sm focus:ring-primary-500"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <Button variant="outline" className="px-6 py-4 border-slate-100 bg-white">
          <Filter className="w-5 h-5 mr-2" />
          Category Filter
        </Button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-40">
          <Loader2 className="w-12 h-12 text-primary-500 animate-spin" />
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
          {products.length > 0 ? products.map((product) => (
            <Card key={product.id} className="p-0 overflow-hidden border-slate-50 hover:shadow-strong transition-all duration-300">
              <div className="flex flex-col md:flex-row min-h-[280px]">
                {/* Product Image Area */}
                <div className="w-full md:w-[240px] bg-slate-50 relative">
                  {product.images && product.images.length > 0 ? (
                    <img 
                      src={product.images[0].replace('localhost', 'localhost')} 
                      alt={product.name} 
                      className="w-full h-full object-cover" 
                    />
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center text-slate-200">
                      <ImageIcon className="w-12 h-12 mb-2" />
                      <span className="text-[10px] font-black uppercase tracking-widest">No Photos Added</span>
                    </div>
                  )}
                  <div className="absolute top-4 left-4">
                     <div className="bg-amber-500 text-white px-3 py-1.5 rounded-full text-[10px] font-black flex items-center gap-2 shadow-lg">
                        <ShieldAlert className="w-3.5 h-3.5" />
                        UNVERIFIED
                     </div>
                  </div>
                </div>

                {/* Info Area */}
                <div className="flex-1 p-8 flex flex-col">
                  <div className="flex items-start justify-between mb-6">
                    <div>
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">{product.category?.name || 'General'}</p>
                      <h3 className="text-2xl font-black text-slate-900 tracking-tight">{product.name}</h3>
                    </div>
                    <div className="text-right">
                      <p className="text-xl font-black text-emerald-600">₹{product.price}</p>
                      <p className="text-[10px] font-bold text-slate-400">per {product.unit}</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-6 mb-8 mt-auto">
                    <div className="flex items-center gap-3">
                       <div className="w-10 h-10 bg-slate-50 rounded-xl flex items-center justify-center text-slate-400">
                          <Store className="w-5 h-5" />
                       </div>
                       <div>
                          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Source Farm</p>
                          <p className="text-sm font-bold text-slate-900 truncate">{product.store?.name || 'Local Farm'}</p>
                       </div>
                    </div>
                    <div className="flex items-center gap-3">
                       <div className="w-10 h-10 bg-slate-50 rounded-xl flex items-center justify-center text-slate-400">
                          <Sprout className="w-5 h-5" />
                       </div>
                       <div>
                          <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Crop Quality</p>
                          <p className="text-sm font-bold text-slate-900 truncate">Harvest Ready</p>
                       </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-4 pt-6 border-t border-slate-50">
                    <Button 
                        onClick={() => handleVerify(product.id, true)}
                        disabled={verifyingId === product.id}
                        className="flex-1 bg-emerald-600 hover:bg-emerald-700 shadow-strong shadow-emerald-500/20 py-4 rounded-2xl font-black text-sm"
                    >
                        {verifyingId === product.id ? <Loader2 className="w-5 h-5 animate-spin" /> : (
                            <>
                                <CheckCircle2 className="w-5 h-5 mr-2" />
                                Verify 100% Correct
                            </>
                        )}
                    </Button>
                    <Button 
                        variant="ghost" 
                        className="p-4 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-2xl font-bold"
                    >
                        <XCircle className="w-5 h-5 mr-2" />
                        Reject listing
                    </Button>
                  </div>
                </div>
              </div>
            </Card>
          )) : (
            <div className="col-span-full border-2 border-dashed border-slate-100 rounded-[3rem] py-40 flex flex-col items-center justify-center text-center px-10">
              <div className="w-24 h-24 bg-primary-50 rounded-full flex items-center justify-center mb-8">
                <ShieldCheck className="w-12 h-12 text-primary-500 opacity-30" />
              </div>
              <h2 className="text-3xl font-black text-slate-900 tracking-tight mb-3">Queue is Clear!</h2>
              <p className="text-slate-400 font-medium max-w-sm">No new farm products are pending verification. Great work keeping the marketplace quality high!</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default ProductVerification;
