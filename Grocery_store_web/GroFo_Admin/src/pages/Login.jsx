import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { Button, Input, Card } from '../components/UI';
import { Link, useNavigate } from 'react-router-dom';
import { LayoutGrid, LogIn, Store, ShieldCheck, ShoppingBasket } from 'lucide-react';

const Login = () => {
  const [formData, setFormData] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    const res = await login(formData);
    if (res.success) {
      if (res.user.role === 'ADMIN') navigate('/admin');
      else if (res.user.role === 'OWNER') navigate('/owner');
      else if (res.user.role === 'FARMER') navigate('/farmer');
      else if (res.user.role === 'EMPLOYEE') navigate('/employee');
      else {
        setError('Unauthorized access. Please contact support if you believe this is an error.');
      }
    } else {
      setError(res.message);
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-[#f8f9fa] relative overflow-hidden">
      {/* Dynamic Background Elements */}
      <div className="absolute top-0 left-0 w-full h-full pointer-events-none">
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-primary-500/5 rounded-full blur-[100px]" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-primary-500/10 rounded-full blur-[100px]" />
      </div>

      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.6, ease: "easeOut" }}
        className="w-full max-w-xl relative z-10"
      >
        <div className="text-center mb-12">
          <motion.div 
            initial={{ y: -20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="flex justify-center mb-8"
          >
            <div className="w-20 h-20 bg-white rounded-[2rem] shadow-strong flex items-center justify-center border border-slate-50 relative group">
              <div className="absolute inset-0 bg-primary-500/10 rounded-[2rem] scale-110 blur-xl opacity-0 group-hover:opacity-100 transition-opacity" />
              <ShoppingBasket className="w-10 h-10 text-primary-500 relative z-10" />
            </div>
          </motion.div>
          
          <motion.h1 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.3 }}
            className="text-5xl font-black text-slate-900 mb-4 tracking-tight"
          >
            GroFo <span className="text-primary-500">Portal</span>
          </motion.h1>
          <motion.p 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.4 }}
            className="text-slate-500 text-lg font-medium"
          >
            Manage your grocery ecosystem with ease.
          </motion.p>
        </div>

        <Card className="shadow-strong border-slate-50">
          <form onSubmit={handleSubmit} className="space-y-8">
            {error && (
              <motion.div
                initial={{ opacity: 0, x: -10 }}
                animate={{ opacity: 1, x: 0 }}
                className="p-5 bg-red-50 border-2 border-red-100 rounded-2xl text-red-600 text-sm font-bold flex items-center gap-3"
              >
                <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
                {error}
              </motion.div>
            )}

            <div className="space-y-6">
              <Input
                label="Registered Email"
                type="email"
                placeholder="e.g. merchant@grofo.com"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                required
              />

              <Input
                label="Secure Password"
                type="password"
                placeholder="••••••••"
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                required
              />
            </div>

            <Button type="submit" className="w-full py-4 text-lg" disabled={loading}>
              {loading ? (
                <div className="flex items-center justify-center gap-3">
                  <div className="w-5 h-5 border-3 border-white/30 border-t-white rounded-full animate-spin" />
                  Verifying...
                </div>
              ) : (
                <div className="flex items-center justify-center gap-3">
                  <LogIn className="w-5 h-5" />
                  Access Dashboard
                </div>
              )}
            </Button>
          </form>

          <div className="mt-10 pt-10 border-t-2 border-slate-50">
            <p className="text-center text-slate-400 font-bold text-sm mb-6 uppercase tracking-widest">
              Business Inquiries
            </p>
            <Link to="/register">
              <Button variant="outline" className="w-full py-4 border-slate-200 text-slate-600 hover:text-primary-500">
                <Store className="w-5 h-5" />
                Partner with GroFo
              </Button>
            </Link>
          </div>
        </Card>

        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.8 }}
          className="mt-12 flex flex-col items-center gap-4"
        >
          <div className="flex items-center gap-3 px-5 py-2 bg-white rounded-full shadow-sm border border-slate-100">
            <ShieldCheck className="w-4 h-4 text-emerald-500" />
            <span className="text-slate-500 text-xs font-bold uppercase tracking-wider">Enterprise Security Enabled</span>
          </div>
          <p className="text-slate-400 text-xs font-medium">© 2026 GroFo Technologies. All rights reserved.</p>
        </motion.div>
      </motion.div>
    </div>
  );
};

export default Login;

