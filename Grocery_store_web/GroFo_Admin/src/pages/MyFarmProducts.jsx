import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { useNavigate } from 'react-router-dom';
import { Card, Button, Input } from '../components/UI';
import { Plus, Search, Filter, Loader2, Package, Tag, IndianRupee, Trash2, Edit2, ShieldCheck, ShieldAlert, Sprout, Globe, ArrowRight, Camera } from 'lucide-react';
import { motion } from 'framer-motion';

const MyFarmProducts = () => {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [hasStore, setHasStore] = useState(true);
  const [search, setSearch] = useState('');
  const navigate = useNavigate();
  const fileInputRef = React.useRef(null);
  const [uploading, setUploading] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [newProduct, setNewProduct] = useState({
    name: '',
    description: '',
    price: '',
    mrp: '',
    unit: 'kg',
    unitQuantity: '1',
    stock: '',
    categoryId: '',
    images: []
  });
  const [categories, setCategories] = useState([]);
  const [isEditing, setIsEditing] = useState(false);
  const [editId, setEditId] = useState(null);

  useEffect(() => {
    fetchProducts();
    fetchCategories();
  }, []);

  const fetchProducts = async () => {
    try {
      const res = await api.get('/api/farmers/products/mine');
      setProducts(res.products || []);
      setHasStore(res.hasStore !== false);
    } catch (error) {
      console.error('Failed to fetch crops', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchCategories = async () => {
    try {
      const res = await api.get('/api/categories');
      setCategories(res.categories || []);
    } catch (error) {
       console.error('Failed to fetch categories', error);
    }
  };

  const handleAddProduct = async (e) => {
    e.preventDefault();
    try {
      if (isEditing) {
        await api.patch(`/api/products/${editId}`, newProduct);
      } else {
        await api.post('/api/farmers/products', newProduct);
      }
      setShowAddModal(false);
      setIsEditing(false);
      setEditId(null);
      fetchProducts();
      setNewProduct({ name: '', description: '', price: '', mrp: '', unit: 'kg', unitQuantity: '1', stock: '', categoryId: '', images: [] });
    } catch (error) {
      console.error('Failed to save crop', error);
    }
  };

  const handleEdit = (product) => {
    setNewProduct({
      name: product.name,
      description: product.description || '',
      price: product.price,
      mrp: product.mrp || '',
      unit: product.unit,
      unitQuantity: product.unitQuantity || '1',
      stock: product.stock,
      categoryId: product.categoryId,
      images: product.images || []
    });
    setEditId(product.id);
    setIsEditing(true);
    setShowAddModal(true);
  };

  const handleImageUpload = async (e) => {
    const files = Array.from(e.target.files);
    if (files.length === 0) return;

    setUploading(true);
    try {
      const uploadPromises = files.map(file => {
        const formData = new FormData();
        formData.append('image', file);
        return api.post('/api/products/owner/upload-image', formData, {
          headers: { 'Content-Type': 'multipart/form-data' }
        });
      });

      const results = await Promise.all(uploadPromises);
      const newUrls = results.filter(r => r.success).map(r => r.imageUrl);
      
      setNewProduct(prev => ({
        ...prev,
        images: [...prev.images, ...newUrls]
      }));
    } catch (error) {
      console.error('Image upload failed', error);
    } finally {
      setUploading(false);
    }
  };

  const removeImage = (index) => {
    setNewProduct(prev => ({
      ...prev,
      images: prev.images.filter((_, i) => i !== index)
    }));
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to remove this crop from listing?')) {
      try {
        await api.delete(`/api/products/${id}`);
        fetchProducts();
      } catch (error) {
        console.error('Failed to delete crop', error);
      }
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-4xl font-black text-slate-900 tracking-tight mb-2">My Farm Produce</h1>
          <p className="text-slate-500 font-medium">Add and manage your field crops for direct customer orders.</p>
        </div>
        <Button onClick={() => {
          setIsEditing(false);
          setNewProduct({ name: '', description: '', price: '', mrp: '', unit: 'kg', unitQuantity: '1', stock: '', categoryId: '', images: [] });
          setShowAddModal(true);
        }} className="bg-emerald-600 hover:bg-emerald-700 shadow-strong">
          <Plus className="w-5 h-5 mr-2" />
          List New Crop
        </Button>
      </div>

      <div className="flex flex-col md:flex-row gap-4">
        <div className="relative flex-1 group">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 w-5 h-5 transition-colors group-focus-within:text-emerald-500" />
          <Input 
            placeholder="Search your crops..." 
            className="pl-12 py-4 bg-white border-slate-100 shadow-sm focus:ring-emerald-500"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <Button variant="outline" className="px-6 py-4 border-slate-100 bg-white">
          <Filter className="w-5 h-5 mr-2" />
          Filter
        </Button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-40">
          <Loader2 className="w-12 h-12 text-emerald-500 animate-spin" />
        </div>
      ) : !hasStore ? (
        <div className="border-2 border-dashed border-emerald-100 rounded-[3rem] py-32 px-10 flex flex-col items-center justify-center text-center bg-emerald-50/20 backdrop-blur-sm">
           <div className="w-24 h-24 bg-white rounded-full shadow-strong flex items-center justify-center mb-10 ring-8 ring-emerald-50">
              <Globe className="w-12 h-12 text-emerald-500 animate-pulse" />
           </div>
           <h2 className="text-4xl font-black text-slate-900 tracking-tight mb-4">Launch Your Farm Digital Hub</h2>
           <p className="text-slate-500 font-medium text-lg max-w-lg mb-10 leading-relaxed">
             Before you can list your fresh harvest, we need to initialize your farm's digital profile. Tell customers about your field location and farm values.
           </p>
           <Button 
             onClick={() => navigate('/farmer/setup')} 
             className="bg-emerald-600 hover:bg-emerald-700 shadow-strong px-8 py-4 text-lg rounded-2xl"
           >
              Create Farm Profile
              <ArrowRight className="w-5 h-5 ml-3" />
           </Button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {products.filter(p => p.name.toLowerCase().includes(search.toLowerCase())).map((product) => (
            <Card key={product.id} className="group overflow-hidden border-slate-50 hover:shadow-strong transition-all duration-300">
              <div className="aspect-[16/10] bg-slate-50 relative overflow-hidden">
                {product.images && product.images.length > 0 ? (
                  <img src={product.images[0].replace('localhost', 'localhost')} alt={product.name} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center text-slate-300">
                    <Sprout className="w-16 h-16 mb-2" />
                    <span className="text-xs font-bold uppercase tracking-widest">No Field Photo</span>
                  </div>
                )}
                <div className="absolute top-4 right-4 flex flex-col gap-2">
                   {product.isVerified ? (
                     <div className="bg-emerald-500 text-white px-3 py-1.5 rounded-full text-[10px] font-black flex items-center gap-2 shadow-lg ring-2 ring-white/20">
                        <ShieldCheck className="w-3.5 h-3.5" />
                        100% VERIFIED
                     </div>
                   ) : (
                     <div className="bg-amber-500 text-white px-3 py-1.5 rounded-full text-[10px] font-black flex items-center gap-2 shadow-lg ring-2 ring-white/20">
                        <ShieldAlert className="w-3.5 h-3.5" />
                        PENDING
                     </div>
                   )}
                </div>
              </div>
              <div className="p-6">
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <h3 className="text-xl font-black text-slate-900 tracking-tight">{product.name}</h3>
                    <p className="text-slate-400 text-xs font-bold uppercase tracking-widest mt-1">{product.category?.name || 'Farm Produce'}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-2xl font-black text-emerald-600">₹{product.price}</p>
                    <p className="text-[10px] font-bold text-slate-400">per {product.unit}</p>
                  </div>
                </div>
                
                <div className="flex items-center gap-4 pt-4 border-t border-slate-50">
                  <Button 
                    variant="outline" 
                    className="flex-1 text-slate-500 hover:text-emerald-600 hover:border-emerald-200"
                    onClick={() => handleEdit(product)}
                  >
                    <Edit2 className="w-4 h-4 mr-2" />
                    Edit
                  </Button>
                  <Button 
                    variant="ghost" 
                    className="aspect-square p-2 text-slate-300 hover:text-red-500 hover:bg-red-50"
                    onClick={() => handleDelete(product.id)}
                  >
                    <Trash2 className="w-5 h-5" />
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}

      {showAddModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-6">
          <motion.div 
            initial={{ opacity: 0, scale: 0.95 }} 
            animate={{ opacity: 1, scale: 1 }} 
            className="bg-white rounded-[2.5rem] w-full max-w-2xl overflow-y-auto max-h-[90vh] shadow-2xl custom-scrollbar"
          >
            <div className="p-10 border-b border-slate-50 flex items-center justify-between">
              <h2 className="text-3xl font-black text-slate-900 tracking-tight">
                {isEditing ? 'Update Crop Details' : 'New Crop Entry'}
              </h2>
              <Button variant="ghost" className="rounded-full" onClick={() => {
                setShowAddModal(false);
                setIsEditing(false);
                setEditId(null);
              }}>✕</Button>
            </div>
            <form onSubmit={handleAddProduct} className="p-10 space-y-6">
               <div className="grid grid-cols-2 gap-6">
                  <div className="space-y-2">
                    <label className="text-xs font-black uppercase text-slate-400 tracking-widest">Crop Name</label>
                    <Input required placeholder="Rice, Wheat, etc" value={newProduct.name} onChange={e => setNewProduct({...newProduct, name: e.target.value})} className="py-4 rounded-2xl" />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-black uppercase text-slate-400 tracking-widest">Category</label>
                    <select required className="w-full px-5 py-4 bg-slate-50 border-none rounded-2xl font-bold text-slate-700 appearance-none focus:ring-2 focus:ring-emerald-500/20" value={newProduct.categoryId} onChange={e => setNewProduct({...newProduct, categoryId: e.target.value})}>
                        <option value="">Select Category</option>
                        {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                    </select>
                  </div>
               </div>
               <div className="grid grid-cols-3 gap-6">
                  <div className="space-y-2">
                    <label className="text-xs font-black uppercase text-slate-400 tracking-widest">Selling Price (₹)</label>
                    <Input required type="number" placeholder="0" value={newProduct.price} onChange={e => setNewProduct({...newProduct, price: e.target.value})} className="py-4 rounded-2xl" />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-black uppercase text-slate-400 tracking-widest">Unit</label>
                    <Input required placeholder="kg, quintal, crate" value={newProduct.unit} onChange={e => setNewProduct({...newProduct, unit: e.target.value})} className="py-4 rounded-2xl" />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-black uppercase text-slate-400 tracking-widest">Current Stock</label>
                    <Input required type="number" placeholder="0" value={newProduct.stock} onChange={e => setNewProduct({...newProduct, stock: e.target.value})} className="py-4 rounded-2xl" />
                  </div>
               </div>
                <div className="space-y-4">
                  <label className="text-xs font-black uppercase text-slate-400 tracking-widest block">Harvest Visuals (Field Photos)</label>
                  <div className="grid grid-cols-4 gap-4">
                     {newProduct.images.map((img, idx) => (
                       <div key={idx} className="aspect-square rounded-2xl bg-slate-100 relative group overflow-hidden border-2 border-slate-50">
                          <img src={img} alt="Crop preview" className="w-full h-full object-cover" />
                          <button 
                            type="button"
                            onClick={() => removeImage(idx)}
                            className="absolute inset-0 bg-red-600/80 text-white opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center font-black text-[10px] tracking-tighter"
                          >
                             REMOVE
                          </button>
                       </div>
                     ))}
                     {newProduct.images.length < 4 && (
                       <button
                         type="button"
                         disabled={uploading}
                         onClick={() => fileInputRef.current?.click()}
                         className="aspect-square rounded-2xl border-2 border-dashed border-slate-200 flex flex-col items-center justify-center text-slate-300 hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-500 transition-all group"
                       >
                          {uploading ? (
                            <Loader2 className="w-6 h-6 animate-spin" />
                          ) : (
                            <>
                              <Camera className="w-6 h-6 mb-1 group-hover:scale-110 transition-transform" />
                              <span className="text-[8px] font-black uppercase tracking-widest">Add Photo</span>
                            </>
                          )}
                       </button>
                     )}
                  </div>
                  <input 
                    type="file" 
                    ref={fileInputRef} 
                    className="hidden" 
                    multiple 
                    accept="image/*" 
                    onChange={handleImageUpload} 
                  />
                  <p className="text-[10px] text-slate-400 font-medium">Add up to 4 high-quality photos of your fresh field produce.</p>
               </div>

               <div className="space-y-2">
                  <label className="text-xs font-black uppercase text-slate-400 tracking-widest">Description</label>
                  <textarea className="w-full p-5 bg-slate-50 border-none rounded-2xl font-bold text-slate-700 min-h-[120px] focus:ring-2 focus:ring-emerald-500/20" placeholder="Describe your crop quality, field location, etc..." value={newProduct.description} onChange={e => setNewProduct({...newProduct, description: e.target.value})} />
               </div>
               <div className="pt-6">
                  <Button type="submit" className="w-full py-5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-lg font-black shadow-strong">
                    {isEditing ? 'Update Listing' : 'Submit for Official Verification'}
                  </Button>
               </div>
            </form>
          </motion.div>
        </div>
      )}
    </div>
  );
};

export default MyFarmProducts;
