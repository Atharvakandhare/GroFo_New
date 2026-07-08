import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import { Button, Input, Card } from '../components/UI';
import { Link, useNavigate } from 'react-router-dom';
import { User, Mail, Phone, Lock, ArrowRight, CheckCircle2, LayoutGrid, Store, ShoppingBasket, ChevronRight, ChevronLeft, Tractor } from 'lucide-react';

const Register = () => {
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    role: 'OWNER'
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();

  const handleNext = () => {
    if (step === 1) {
      if (!formData.name || !formData.email || !formData.phone) {
        setError('Please complete all personal details to proceed.');
        return;
      }
      if (!formData.email.includes('@')) {
        setError('Please enter a valid business email.');
        return;
      }
    }
    setError('');
    setStep(step + 1);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (formData.password !== formData.confirmPassword) {
      setError('Passwords do not match. Please verify.');
      return;
    }
    if (formData.password.length < 6) {
      setError('Password should be at least 6 characters long.');
      return;
    }
    setLoading(true);
    setError('');

    const res = await register({
      name: formData.name,
      email: formData.email,
      phone: formData.phone,
      password: formData.password,
      role: formData.role
    });

    if (res.success) {
      if (formData.role === 'FARMER') {
        navigate('/farmer/onboarding');
      } else {
        navigate('/owner/register-store');
      }
    } else {
      setError(res.message);
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-[#f8f9fa] relative overflow-hidden">
      {/* Background Orbs */}
      <div className="absolute top-0 left-0 w-full h-full pointer-events-none">
        <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-primary-500/10 rounded-full blur-[120px]" />
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-blue-500/5 rounded-full blur-[120px]" />
      </div>

      <motion.div
        initial={{ opacity: 0, scale: 0.98 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.6 }}
        className="w-full max-w-2xl relative z-10"
      >
        <div className="text-center mb-12">
          <motion.div 
            initial={{ y: -10, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            className="flex justify-center mb-6"
          >
            <div className="w-16 h-16 bg-white rounded-2xl shadow-strong border border-slate-50 flex items-center justify-center group">
              <ShoppingBasket className="w-8 h-8 text-primary-500 transition-transform group-hover:scale-110" />
            </div>
          </motion.div>
          <h1 className="text-4xl font-black text-slate-900 mb-3 tracking-tight">Become a Partner</h1>
          <p className="text-slate-500 font-medium text-lg">Join the GroFo ecosystem and scale your business.</p>
        </div>

        <Card className="shadow-strong overflow-visible relative">
          {/* Enhanced Step Indicator */}
          <div className="absolute -top-6 left-1/2 -translate-x-1/2 flex items-center bg-white px-6 py-3 rounded-full shadow-lg border border-slate-50 gap-4">
            {[1, 2].map((i) => (
              <div key={i} className="flex items-center gap-3">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center font-black text-xs transition-all duration-500 ${
                  step >= i ? 'bg-primary-500 text-white shadow-strong shadow-primary-500/20' : 'bg-slate-50 text-slate-400'
                }`}>
                  {step > i ? <CheckCircle2 className="w-5 h-5" /> : i}
                </div>
                {i === 1 && <div className={`w-12 h-1 rounded-full transition-all duration-500 ${step > i ? 'bg-primary-500' : 'bg-slate-100'}`} />}
              </div>
            ))}
          </div>

          <div className="mt-8">
            <form onSubmit={step === 2 ? handleSubmit : (e) => e.preventDefault()} className="space-y-8">
              {error && (
                <motion.div
                  initial={{ opacity: 0, y: -10 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="p-5 bg-red-50 border-2 border-red-100 rounded-2xl text-red-600 font-bold text-sm text-center flex items-center justify-center gap-3"
                >
                  <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse" />
                  {error}
                </motion.div>
              )}

              <AnimatePresence mode="wait">
                {step === 1 ? (
                  <motion.div
                    key="step1"
                    initial={{ opacity: 0, x: -30 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 30 }}
                    transition={{ duration: 0.4, ease: "easeOut" }}
                    className="grid grid-cols-1 md:grid-cols-2 gap-6"
                  >
                    <div className="md:col-span-2">
                        <Input
                        label="Full Legal Name"
                        placeholder="John Doe"
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        />
                    </div>
                    <Input
                      label="Business Email"
                      type="email"
                      placeholder="john@store.com"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    />
                    <Input
                      label="Contact Number"
                      placeholder="+91 98765 43210"
                      value={formData.phone}
                      onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    />
                    
                    <div className="md:col-span-2 space-y-4">
                        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest ml-1">Select Partnership Type</p>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <button
                                type="button"
                                onClick={() => setFormData({ ...formData, role: 'OWNER' })}
                                className={`flex items-center gap-4 p-5 rounded-2xl border-2 transition-all duration-300 ${
                                    formData.role === 'OWNER' 
                                    ? 'border-primary-500 bg-primary-50/30' 
                                    : 'border-slate-100 bg-white hover:border-slate-200'
                                }`}
                            >
                                <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                                    formData.role === 'OWNER' ? 'bg-primary-500 text-white' : 'bg-slate-50 text-slate-400'
                                }`}>
                                    <Store className="w-6 h-6" />
                                </div>
                                <div className="text-left">
                                    <p className={`font-black text-sm ${formData.role === 'OWNER' ? 'text-primary-600' : 'text-slate-900'}`}>Merchant</p>
                                    <p className="text-[11px] font-medium text-slate-400">Grocery & Food Stores</p>
                                </div>
                            </button>

                            <button
                                type="button"
                                onClick={() => setFormData({ ...formData, role: 'FARMER' })}
                                className={`flex items-center gap-4 p-5 rounded-2xl border-2 transition-all duration-300 ${
                                    formData.role === 'FARMER' 
                                    ? 'border-primary-500 bg-primary-50/30' 
                                    : 'border-slate-100 bg-white hover:border-slate-200'
                                }`}
                            >
                                <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                                    formData.role === 'FARMER' ? 'bg-primary-500 text-white' : 'bg-slate-50 text-slate-400'
                                }`}>
                                    <Tractor className="w-6 h-6" />
                                </div>
                                <div className="text-left">
                                    <p className={`font-black text-sm ${formData.role === 'FARMER' ? 'text-primary-600' : 'text-slate-900'}`}>Local Farmer</p>
                                    <p className="text-[11px] font-medium text-slate-400">Fresh Farm Direct</p>
                                </div>
                            </button>
                        </div>
                    </div>
                    
                    <div className="md:col-span-2 pt-6">
                        <Button type="button" onClick={handleNext} className="w-full py-4 text-lg">
                        Proceed to Security
                        <ChevronRight className="w-5 h-5" />
                        </Button>
                    </div>
                  </motion.div>
                ) : (
                  <motion.div
                    key="step2"
                    initial={{ opacity: 0, x: 30 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -30 }}
                    transition={{ duration: 0.4, ease: "easeOut" }}
                    className="space-y-6"
                  >
                    <Input
                      label="Create Master Password"
                      type="password"
                      placeholder="Use at least 6 characters"
                      value={formData.password}
                      onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                    />
                    <Input
                      label="Confirm Master Password"
                      type="password"
                      placeholder="••••••••"
                      value={formData.confirmPassword}
                      onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                    />
                    
                    <div className="flex gap-4 pt-8">
                      <Button type="button" variant="ghost" onClick={() => setStep(1)} className="flex-1 py-4">
                        <ChevronLeft className="w-5 h-5" />
                        Go Back
                      </Button>
                      <Button type="submit" className="flex-[2] py-4 text-lg" disabled={loading}>
                        {loading ? (
                          <div className="flex items-center justify-center gap-3">
                            <div className="w-5 h-5 border-3 border-white/30 border-t-white rounded-full animate-spin" />
                            Establishing...
                          </div>
                        ) : (
                          'Finalize Registration'
                        )}
                      </Button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </form>
          </div>

          <div className="mt-12 pt-10 border-t-2 border-slate-50 text-center">
            <p className="text-slate-400 font-bold">
              Business already onboarded?{' '}
              <Link to="/login" className="text-primary-500 hover:text-primary-600 underline underline-offset-4 decoration-2 transition-all">
                Access Portal
              </Link>
            </p>
          </div>
        </Card>

        <motion.p 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.8 }}
          className="text-center mt-12 text-slate-400 text-xs font-bold uppercase tracking-[0.2em]"
        >
          Secured By GroFo Infrastructure
        </motion.p>
      </motion.div>
    </div>
  );
};

export default Register;

