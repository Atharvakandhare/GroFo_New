import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { Card, Button, Input, Select } from '../components/UI';
import { 
  Package, 
  Plus, 
  Search, 
  Filter, 
  MoreVertical, 
  Edit2, 
  Trash2, 
  AlertCircle,
  CheckCircle2,
  XCircle,
  Tag,
  Boxes,
  Upload,
  Image as ImageIcon,
  X,
  ChevronDown, 
  ChevronRight, 
  Layers,
  ArrowUpRight,
  Zap
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const ProductManagement = () => {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    price: '',
    mrp: '',
    stock: '',
    unit: 'pcs',
    categoryId: '',
    description: '',
    images: [],
    variantName: '',
    parentId: null,
    brand: '',
    sku: '',
  });
  const [isVariantMode, setIsVariantMode] = useState(false);
  const [expandedProducts, setExpandedProducts] = useState(new Set());

  const fetchCategories = async () => {
    try {
      const response = await api.get('/api/categories');
      if (response.success) {
        setCategories(response.categories);
      }
    } catch (error) {
      console.error('Failed to fetch categories', error);
    }
  };

  const fetchProducts = async () => {
    try {
      const response = await api.get('/api/products/owner/mine');
      if (response.success) {
        setProducts(response.products);
      }
    } catch (error) {
      console.error('Failed to fetch products', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
    fetchCategories();
  }, []);

  const handleCreateOrUpdate = async (e) => {
    e.preventDefault();
    try {
      if (editingProduct) {
        await api.patch(`/api/products/${editingProduct.id}`, formData);
      } else {
        await api.post('/api/products', formData);
      }
      setShowModal(false);
      setEditingProduct(null);
      fetchProducts();
    } catch (error) {
      console.error('Failed to save product', error);
    }
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this product? This will remove it from your store listing.')) {
      try {
        await api.delete(`/api/products/${id}`);
        fetchProducts();
      } catch (error) {
        console.error('Failed to delete product', error);
      }
    }
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const formDataImg = new FormData();
    formDataImg.append('image', file);

    try {
      const response = await api.post('/api/products/owner/upload-image', formDataImg, {
        headers: {
          'Content-Type': 'multipart/form-data'
        }
      });

      if (response.success) {
        setFormData(prev => ({
          ...prev,
          images: [...prev.images, response.imageUrl]
        }));
      }
    } catch (error) {
      console.error('Image upload failed', error);
      alert('Failed to upload image. Please try again.');
    }
  };

  const removeImage = (index) => {
    setFormData(prev => ({
      ...prev,
      images: prev.images.filter((_, i) => i !== index)
    }));
  };

  const toggleExpand = (productId) => {
    const newExpanded = new Set(expandedProducts);
    if (newExpanded.has(productId)) newExpanded.delete(productId);
    else newExpanded.add(productId);
    setExpandedProducts(newExpanded);
  };

  const baseProducts = products.filter(p => !p.parentId);
  const variantsMap = products.reduce((acc, p) => {
    if (p.parentId) {
      if (!acc[p.parentId]) acc[p.parentId] = [];
      acc[p.parentId].push(p);
    }
    return acc;
  }, {});

  return (
    <div className="space-y-12">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-8">
        <div>
          <h1 className="text-4xl font-black text-slate-900 tracking-tight mb-2">Inventory Management</h1>
          <div className="flex items-center gap-4">
            <span className="px-3 py-1 bg-primary-100 text-primary-600 rounded-full text-[10px] font-black uppercase tracking-widest">
                {products.length} Total SKUs
            </span>
            <span className="text-slate-400 text-sm font-medium flex items-center gap-1.5">
                <Zap className="w-4 h-4 text-amber-500 fill-amber-500" />
                Updated 2 mins ago
            </span>
          </div>
        </div>
        <Button onClick={() => { 
          setEditingProduct(null); 
          setIsVariantMode(false);
          setFormData({ 
            name: '', price: '', mrp: '', stock: '', unit: 'pcs', 
            categoryId: categories[0]?.id || '', description: '', images: [],
            variantName: '', parentId: null, brand: '', sku: '' 
          }); 
          setShowModal(true); 
        }} className="shadow-strong px-8 py-4">
          <Plus className="w-5 h-5" />
          Add Master SKU
        </Button>
      </div>

      <Card className="p-0 border-slate-50 overflow-hidden shadow-soft">
        <div className="p-6 bg-white flex flex-col md:flex-row gap-6 items-center">
          <div className="relative flex-1 w-full">
            <Search className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-300" />
            <input 
              className="w-full bg-slate-50 border-2 border-transparent focus:border-primary-500/10 focus:bg-white rounded-2xl pl-14 pr-6 py-4 text-[15px] font-bold text-slate-900 placeholder-slate-400 transition-all outline-none"
              placeholder="Query by product, SKU or brand..."
            />
          </div>
          <div className="flex items-center gap-3 w-full md:w-auto">
            <Button variant="secondary" className="flex-1 md:flex-none gap-3 px-6 h-14 bg-slate-50 text-slate-500 border-none shadow-none hover:bg-slate-100 rounded-2xl">
                <Filter className="w-5 h-5" />
                Filters
            </Button>
            <div className="w-[1px] h-10 bg-slate-100 mx-2 hidden md:block"></div>
            <p className="text-xs font-black text-slate-400 uppercase tracking-widest px-4 hidden xl:block">
                {baseProducts.length} Items
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead className="text-[10px] uppercase font-black tracking-widest text-slate-400 bg-slate-50/50 border-y border-slate-50">
              <tr>
                <th className="px-8 py-5">Nomenclature</th>
                <th className="px-8 py-5 text-center">Category</th>
                <th className="px-8 py-5">Pricing</th>
                <th className="px-8 py-5">Stock Level</th>
                <th className="px-8 py-5">Market Status</th>
                <th className="px-8 py-5 text-right">Operations</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50 bg-white">
              {baseProducts.map((product) => {
                const variants = variantsMap[product.id] || [];
                const isExpanded = expandedProducts.has(product.id);
                
                return (
                  <React.Fragment key={product.id}>
                    <tr className="hover:bg-slate-50/50 transition-colors group">
                      <td className="px-8 py-6">
                        <div className="flex items-center gap-6">
                          <div className="flex flex-col gap-2 relative">
                            {variants.length > 0 && (
                                <button 
                                onClick={() => toggleExpand(product.id)} 
                                className={`absolute -left-6 top-1/2 -translate-y-1/2 p-1.5 transition-all rounded-lg ${
                                    isExpanded ? 'bg-primary-500 text-white' : 'text-slate-300 hover:text-slate-500'
                                } shadow-sm`}
                                >
                                {isExpanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                                </button>
                            )}
                            <div className="w-16 h-16 bg-slate-50 rounded-2xl flex items-center justify-center border-2 border-slate-100 overflow-hidden shadow-sm group-hover:scale-105 transition-transform duration-500">
                                {product.images?.[0] ? (
                                <img src={product.images[0]} alt={product.name} className="w-full h-full object-cover" />
                                ) : (
                                <Package className="w-8 h-8 text-slate-200" />
                                )}
                            </div>
                          </div>
                          <div>
                            <p className="font-black text-slate-900 text-lg tracking-tight mb-1">{product.name}</p>
                            <div className="flex items-center gap-3">
                                <span className="text-[10px] font-black text-slate-400 uppercase">SKU: {product.sku || 'UNSET'}</span>
                                {variants.length > 0 && (
                                    <span className="px-2 py-0.5 bg-primary-50 text-primary-500 text-[9px] font-black rounded-lg border border-primary-100 uppercase">
                                    {variants.length} Sub-units
                                    </span>
                                )}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="px-8 py-6 text-center">
                        <span className="px-4 py-1.5 bg-slate-50 rounded-full text-[11px] font-black text-slate-500 uppercase tracking-widest border border-slate-100">
                          {product.category?.name || 'General'}
                        </span>
                      </td>
                      <td className="px-8 py-6">
                        <div className="space-y-1">
                          <p className="font-black text-slate-900 text-lg">₹{product.price}</p>
                          {product.mrp > product.price && (
                            <p className="text-[10px] font-bold text-slate-400 line-through opacity-70">₹{product.mrp} MRP</p>
                          )}
                        </div>
                      </td>
                      <td className="px-8 py-6">
                        <div className="flex flex-col gap-2">
                           <div className="flex items-center gap-2">
                               <div className={`w-3 h-3 rounded-full ${product.stock <= 5 ? 'bg-rose-500 animate-pulse' : 'bg-emerald-500'}`} />
                               <span className={`font-black text-[15px] ${product.stock <= 5 ? 'text-rose-600' : 'text-slate-700'}`}>
                                 {product.stock} {product.unit}
                               </span>
                           </div>
                           <div className="w-24 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                                <div 
                                    className={`h-full rounded-full ${product.stock <= 5 ? 'bg-rose-500' : 'bg-emerald-500'}`} 
                                    style={{ width: `${Math.min((product.stock / 20) * 100, 100)}%` }}
                                />
                           </div>
                        </div>
                      </td>
                      <td className="px-8 py-6">
                        <div className={`inline-flex items-center gap-2 px-4 py-2 rounded-2xl text-[10px] font-black uppercase tracking-widest border ${
                          product.isAvailable 
                            ? 'bg-emerald-50 text-emerald-600 border-emerald-100' 
                            : 'bg-rose-50 text-rose-600 border-rose-100'
                        }`}>
                          {product.isAvailable ? 'Discoverable' : 'Internal Only'}
                        </div>
                      </td>
                      <td className="px-8 py-6 text-right">
                        <div className="flex items-center justify-end gap-3 opacity-0 group-hover:opacity-100 transition-opacity translate-x-2 group-hover:translate-x-0 transition-transform">
                          <button 
                            onClick={() => {
                              setIsVariantMode(true);
                              setEditingProduct(null);
                              setFormData({
                                ...product,
                                id: undefined,
                                parentId: product.id,
                                variantName: '',
                                sku: '',
                                stock: '',
                                images: product.images || [],
                              });
                              setShowModal(true);
                            }}
                            className="p-3 bg-primary-500 text-white rounded-xl shadow-strong shadow-primary-500/20 hover:scale-110 transition-transform"
                            title="Add Variant"
                          >
                            <Plus className="w-4 h-4" />
                          </button>
                          <button 
                            onClick={() => { 
                              setIsVariantMode(!!product.parentId);
                              setEditingProduct(product); 
                              setFormData({ 
                                ...product, 
                                images: product.images || [],
                                categoryId: product.categoryId || '',
                              }); 
                              setShowModal(true); 
                            }}
                            className="p-3 bg-white text-slate-400 border border-slate-100 rounded-xl hover:text-slate-900 hover:border-slate-300 transition-all shadow-sm"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button onClick={() => handleDelete(product.id)} className="p-3 text-rose-300 hover:text-rose-600 hover:bg-rose-50 rounded-xl transition-all">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                    
                    <AnimatePresence>
                      {isExpanded && variants.map((v) => (
                        <motion.tr 
                          initial={{ opacity: 0, height: 0 }} 
                          animate={{ opacity: 1, height: 'auto' }} 
                          exit={{ opacity: 0, height: 0 }}
                          key={v.id} 
                          className="bg-slate-50/30 border-l-4 border-primary-500"
                        >
                          <td className="px-8 py-4 pl-24">
                            <div className="flex items-center gap-4">
                              <div className="p-2 bg-white rounded-xl shadow-sm border border-slate-100">
                                <Layers className="w-4 h-4 text-primary-500" />
                              </div>
                              <div>
                                <p className="text-sm font-black text-slate-800">{v.variantName || 'Legacy Variant'}</p>
                                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">SUB-SKU: {v.sku || 'N/A'}</p>
                              </div>
                            </div>
                          </td>
                          <td className="px-8 py-4 italic text-slate-300 text-xs text-center">Inherent Property</td>
                          <td className="px-8 py-4">
                            <p className="text-[15px] font-black text-slate-900">₹{v.price}</p>
                          </td>
                          <td className="px-8 py-4">
                            <p className="text-sm font-bold text-slate-600">{v.stock} {v.unit}</p>
                          </td>
                          <td className="px-8 py-4">
                             <span className={`text-[10px] font-black tracking-widest uppercase ${v.isAvailable ? 'text-emerald-500' : 'text-rose-500'}`}>
                               {v.isAvailable ? 'Visible' : 'Hidden'}
                             </span>
                          </td>
                          <td className="px-8 py-4 text-right">
                            <div className="flex items-center justify-end gap-3">
                              <button 
                                onClick={() => { 
                                  setIsVariantMode(true);
                                  setEditingProduct(v); 
                                  setFormData({ ...v, images: v.images || [] }); 
                                  setShowModal(true); 
                                }}
                                className="p-2 text-slate-400 hover:text-slate-900 transition-colors"
                              >
                                <Edit2 className="w-4 h-4" />
                              </button>
                              <button onClick={() => handleDelete(v.id)} className="p-2 text-rose-300 hover:text-rose-600 transition-colors">
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </div>
                          </td>
                        </motion.tr>
                      ))}
                    </AnimatePresence>
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
          {!loading && baseProducts.length === 0 && (
              <div className="py-32 text-center flex flex-col items-center justify-center bg-white">
                  <div className="w-24 h-24 bg-slate-50 rounded-[2.5rem] flex items-center justify-center mb-6">
                      <Package className="w-12 h-12 text-slate-200" />
                  </div>
                  <p className="text-slate-900 font-black text-2xl mb-2">Shelf is Empty</p>
                  <p className="text-slate-400 font-medium max-w-sm">You haven't listed any products yet. Click the button above to start your inventory.</p>
              </div>
          )}
        </div>
      </Card>

      {/* Modal Redesign */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6 bg-slate-900/60 backdrop-blur-md">
          <motion.div 
            initial={{ opacity: 0, y: 100 }} 
            animate={{ opacity: 1, y: 0 }} 
            transition={{ type: "spring", damping: 25, stiffness: 200 }}
            className="w-full max-w-3xl"
          >
            <Card className="max-h-[90vh] overflow-y-auto p-10 border-slate-50 relative">
              <button 
              onClick={() => setShowModal(false)}
              className="absolute top-8 right-8 p-3 bg-slate-50 text-slate-400 hover:text-rose-500 rounded-2xl transition-all"
              >
                  <X className="w-6 h-6" />
              </button>

              <div className="mb-12">
                <div className="flex items-center gap-4 mb-3">
                    <div className="p-3 bg-primary-50 rounded-2xl text-primary-500">
                        <Tag className="w-6 h-6" />
                    </div>
                    <h2 className="text-3xl font-black text-slate-900 tracking-tight">
                        {editingProduct ? (isVariantMode ? 'Configure Variant' : 'Refine Product') : (isVariantMode ? 'New Variant' : 'New Master SKU')}
                    </h2>
                </div>
                <p className="text-slate-500 font-medium text-lg ml-16">Enter the technical specifications for your listing.</p>
              </div>

              {isVariantMode && !editingProduct && (
                <div className="mb-10 p-6 bg-primary-50 border-2 border-primary-100 rounded-3xl flex items-center gap-6">
                  <div className="w-12 h-12 bg-white rounded-2xl shadow-sm flex items-center justify-center">
                    <Layers className="w-6 h-6 text-primary-500" />
                  </div>
                  <div>
                    <p className="text-[10px] font-black uppercase tracking-widest text-primary-600 mb-0.5">Parent Entity</p>
                    <p className="text-lg font-black text-slate-900">{formData.name}</p>
                  </div>
                </div>
              )}

              <form onSubmit={handleCreateOrUpdate} className="space-y-10">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <Input 
                        label="Product Label" 
                        value={formData.name} 
                        onChange={e => setFormData({ ...formData, name: e.target.value })} 
                        required 
                        disabled={isVariantMode && !editingProduct}
                        className="md:col-span-1"
                    />
                    {isVariantMode ? (
                    <Input 
                        label="Variant Identifier (e.g. 1kg, Red Cocoa)" 
                        value={formData.variantName} 
                        onChange={e => setFormData({ ...formData, variantName: e.target.value })} 
                        required 
                        placeholder="e.g. 500g Value Pack"
                    />
                    ) : (
                    <Select 
                        label="Department / Category" 
                        value={formData.categoryId} 
                        onChange={e => setFormData({ ...formData, categoryId: e.target.value })} 
                        options={categories.map(c => ({ value: c.id, label: c.name }))}
                    />
                    )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-8 p-8 bg-slate-50 rounded-[2.5rem] border border-slate-100">
                    <Input 
                    label="Internal SKU" 
                    value={formData.sku || ''} 
                    onChange={e => setFormData({ ...formData, sku: e.target.value })} 
                    placeholder="GF-STORE-001"
                    />
                    <Input 
                    label="Selling Brand" 
                    value={formData.brand || ''} 
                    onChange={e => setFormData({ ...formData, brand: e.target.value })} 
                    placeholder="e.g. Nestle"
                    />
                    <Select 
                    label="Measurement Unit" 
                    value={formData.unit} 
                    onChange={e => setFormData({ ...formData, unit: e.target.value })} 
                    options={[
                        { value: 'kg', label: 'Kilograms (kg)' },
                        { value: 'g', label: 'Grams (g)' },
                        { value: 'litre', label: 'Litres (lt)' },
                        { value: 'ml', label: 'Millilitres (ml)' },
                        { value: 'pcs', label: 'Pieces (pcs)' },
                        { value: 'dozen', label: 'Dozen (dz)' },
                        { value: 'pack', label: 'Bundle/Pack' },
                        { value: 'box', label: 'Carton/Box' },
                    ]}
                    />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    <Input 
                    label="Unit Selling Price (₹)" 
                    type="number" 
                    value={formData.price} 
                    onChange={e => setFormData({ ...formData, price: e.target.value })} 
                    required 
                    />
                    <Input 
                    label="Maximum Retail Price (₹)" 
                    type="number" 
                    value={formData.mrp} 
                    onChange={e => setFormData({ ...formData, mrp: e.target.value })} 
                    />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                    <Input 
                    label="Current Stock" 
                    type="number" 
                    value={formData.stock} 
                    onChange={e => setFormData({ ...formData, stock: e.target.value })} 
                    required 
                    />
                    <Input 
                    label="Stock Alert Pivot" 
                    type="number" 
                    value={formData.lowStockThreshold || 5} 
                    onChange={e => setFormData({ ...formData, lowStockThreshold: e.target.value })} 
                    />
                    <div className="flex flex-col gap-2">
                        <label className="text-sm font-semibold text-slate-700 ml-1">GST Application (%)</label>
                        <input 
                        type="number"
                        className="bg-white border-2 border-slate-100 rounded-2xl px-5 py-3 text-slate-900 focus:outline-none focus:border-primary-500/50 transition-all"
                        value={formData.gstPercentage || ''} 
                        onChange={e => setFormData({ ...formData, gstPercentage: e.target.value })} 
                        placeholder="0.00"
                        />
                    </div>
                </div>

                <div className="flex flex-col gap-3">
                  <label className="text-[11px] font-black uppercase tracking-widest text-slate-400 ml-1">Visual Assets</label>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
                    {formData.images.map((img, idx) => (
                      <div key={idx} className="relative aspect-square rounded-[1.5rem] border-2 border-slate-50 overflow-hidden bg-slate-50 group hover:shadow-strong transition-all duration-300">
                        <img src={img} alt="" className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />
                        <button 
                          type="button"
                          onClick={() => removeImage(idx)}
                          className="absolute top-2 right-2 p-2 bg-rose-500 rounded-xl text-white opacity-0 group-hover:opacity-100 transition-all scale-75 group-hover:scale-100 shadow-lg"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    ))}
                    <label className="aspect-square flex flex-col items-center justify-center border-3 border-dashed border-slate-100 rounded-[1.5rem] cursor-pointer hover:border-primary-500 hover:bg-primary-50 transition-all text-slate-300 hover:text-primary-500 group">
                      <div className="p-3 bg-slate-50 rounded-2xl mb-2 group-hover:bg-primary-100 group-hover:text-primary-600 transition-colors">
                        <Upload className="w-6 h-6" />
                      </div>
                      <span className="text-[10px] font-black uppercase tracking-widest">Add Media</span>
                      <input type="file" className="hidden" accept="image/*" onChange={handleImageUpload} />
                    </label>
                  </div>
                </div>

                <div className="pt-10 flex items-center justify-end gap-6 border-t border-slate-50">
                  <Button variant="ghost" type="button" onClick={() => setShowModal(false)} className="px-8 font-black text-slate-400 uppercase tracking-widest">Discard</Button>
                  <Button type="submit" className="px-12 py-5 shadow-strong lg:w-64">
                    <CheckCircle2 className="w-5 h-5" />
                    Save Entity
                  </Button>
                </div>
              </form>
            </Card>
          </motion.div>
        </div>
      )}
    </div>
  );
};

export default ProductManagement;

