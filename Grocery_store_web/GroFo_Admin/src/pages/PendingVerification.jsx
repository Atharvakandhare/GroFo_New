import React from 'react';
import { motion } from 'framer-motion';
import { ShieldCheck, Clock, LogOut, Mail, ExternalLink, Tractor } from 'lucide-react';
import { Button, Card } from '../components/UI';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';

const PendingVerification = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-[#f8f9fa] flex items-center justify-center p-6 relative overflow-hidden">
      {/* Background Orbs */}
      <div className="absolute top-0 left-0 w-full h-full pointer-events-none">
        <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-primary-500/10 rounded-full blur-[120px]" />
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-emerald-500/5 rounded-full blur-[120px]" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="w-full max-w-2xl relative z-10"
      >
        <Card className="p-12 text-center border-slate-50 shadow-strong">
          <div className="flex justify-center mb-10">
            <div className="relative">
              <div className="w-24 h-24 bg-primary-50 rounded-[2.5rem] flex items-center justify-center text-primary-500">
                <Tractor className="w-12 h-12" />
              </div>
              <motion.div 
                animate={{ rotate: 360 }}
                transition={{ duration: 8, repeat: Infinity, ease: "linear" }}
                className="absolute -top-2 -right-2 w-10 h-10 bg-white rounded-2xl shadow-md flex items-center justify-center border border-slate-50"
              >
                <Clock className="w-5 h-5 text-amber-500" />
              </motion.div>
            </div>
          </div>

          <h1 className="text-4xl font-black text-slate-900 tracking-tight mb-4">Verification in Progress</h1>
          <p className="text-slate-500 font-medium text-lg mb-10 max-w-md mx-auto">
            Hello <span className="text-slate-900 font-bold">{user?.name}</span>, your farmer account and farm details have been submitted successfully.
          </p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-12">
            <div className="bg-slate-50 p-6 rounded-3xl border border-slate-100 text-left">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-8 h-8 bg-white rounded-xl flex items-center justify-center text-primary-500 shadow-sm">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <span className="text-xs font-black uppercase tracking-widest text-slate-400">Step 1</span>
              </div>
              <p className="font-bold text-slate-900 mb-1">Admin Review</p>
              <p className="text-xs text-slate-500 leading-relaxed">Our team is verifying your documentation and farm location.</p>
            </div>

            <div className="bg-slate-50 p-6 rounded-3xl border border-slate-100 text-left opacity-60">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-8 h-8 bg-white rounded-xl flex items-center justify-center text-slate-300 shadow-sm">
                  <Mail className="w-5 h-5" />
                </div>
                <span className="text-xs font-black uppercase tracking-widest text-slate-400">Step 2</span>
              </div>
              <p className="font-bold text-slate-900 mb-1">Activation</p>
              <p className="text-xs text-slate-500 leading-relaxed">You will receive an email once your marketplace access is granted.</p>
            </div>
          </div>

          <div className="bg-amber-50 border border-amber-100 p-6 rounded-3xl mb-12 flex items-start gap-4 text-left">
            <div className="mt-1">
              <Clock className="w-5 h-5 text-amber-500" />
            </div>
            <div>
              <p className="text-sm font-bold text-amber-900 mb-1">Standard Processing Time</p>
              <p className="text-xs text-amber-700 leading-relaxed font-medium">Verification usually takes 24-48 business hours. You will not be able to access the dashboard until approved.</p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-4">
            <Button 
              variant="secondary" 
              className="flex-1 py-4 text-sm font-black uppercase tracking-widest"
              onClick={() => window.open('mailto:support@grofo.com')}
            >
              <Mail className="w-4 h-4 mr-2" />
              Contact Support
            </Button>
            <Button 
              className="flex-1 py-4 text-sm font-black uppercase tracking-widest bg-slate-900 hover:bg-slate-800"
              onClick={handleLogout}
            >
              <LogOut className="w-4 h-4 mr-2" />
              Sign Out
            </Button>
          </div>
        </Card>

        <p className="text-center mt-12 text-slate-400 text-[10px] font-black uppercase tracking-[0.3em]">
          Grofo Partner Network &bull; Quality Guaranteed
        </p>
      </motion.div>
    </div>
  );
};

export default PendingVerification;
