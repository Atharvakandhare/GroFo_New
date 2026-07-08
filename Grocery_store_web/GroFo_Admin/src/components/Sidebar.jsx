import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Store, 
  Package, 
  Settings, 
  LogOut, 
  ChevronRight,
  ShieldCheck,
  PlusCircle,
  ClipboardList,
  User,
  UserCheck,
  Tractor,
  CheckCircle2
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { motion } from 'framer-motion';

const Sidebar = ({ role }) => {
  const { logout, user } = useAuth();
  const navigate = useNavigate();

  const adminLinks = [
    { to: '/admin', icon: LayoutDashboard, label: 'Overview' },
    { to: '/admin/stores', icon: Store, label: 'Manage Stores' },
    { to: '/admin/farmer-verification', icon: UserCheck, label: 'Farmer Approvals' },
    { to: '/admin/settings', icon: Settings, label: 'Settings' },
  ];

  const ownerLinks = [
    { to: '/owner', icon: LayoutDashboard, label: 'Dashboard' },
    { to: '/owner/products', icon: Package, label: 'My Products' },
    { to: '/owner/orders', icon: ClipboardList, label: 'Orders' },
    { to: '/owner/store-details', icon: Store, label: 'Store Info' },
  ];

  const farmerLinks = [
    { to: '/farmer', icon: LayoutDashboard, label: 'Farm Overview' },
    { to: '/farmer/products', icon: Tractor, label: 'MyFarm Products' },
    { to: '/farmer/orders', icon: ClipboardList, label: 'MyFarm Orders' },
    { to: '/farmer/setup', icon: Settings, label: 'Farm Settings' },
  ];

  const employeeLinks = [
    { to: '/employee', icon: LayoutDashboard, label: 'Overview' },
    { to: '/employee/farmer-verification', icon: UserCheck, label: 'Farmer Approvals' },
    { to: '/employee/verification', icon: CheckCircle2, label: 'Product Verification' },
  ];

  const getLinks = () => {
    switch (role) {
      case 'ADMIN':    return adminLinks;
      case 'OWNER':    return ownerLinks;
      case 'FARMER':   return farmerLinks;
      case 'EMPLOYEE': return employeeLinks;
      default:         return [];
    }
  };

  const links = getLinks();
  const roleLabel = {
    'ADMIN': 'Administrator',
    'OWNER': 'Merchant',
    'FARMER': 'Farmer',
    'EMPLOYEE': 'Employee'
  }[role] || 'User';

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <div className="w-80 bg-white border-r border-slate-100 flex flex-col h-screen fixed left-0 top-0 z-20 shadow-sm">
      <div className="p-8 flex flex-col h-full">
        <div className="flex items-center gap-4 mb-12 px-2">
          <div className="w-12 h-12 bg-primary-500 rounded-2xl flex items-center justify-center shadow-strong shadow-primary-500/20">
            <Store className="text-white w-7 h-7" />
          </div>
          <div>
            <span className="text-2xl font-black text-slate-900 block leading-tight">
              GroFo
            </span>
            <span className="text-xs font-bold text-primary-500 uppercase tracking-widest">
              {roleLabel}
            </span>
          </div>
        </div>

        <nav className="space-y-4 flex-1">
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.2em] px-4 mb-4">
            Main Menu
          </p>
          {links.map((link) => (
            <NavLink
              key={link.to}
              to={link.to}
              end
              className={({ isActive }) =>
                `flex items-center justify-between px-5 py-4 rounded-[1.25rem] transition-all duration-300 group ${
                  isActive 
                    ? 'bg-primary-50 text-primary-600 shadow-sm ring-1 ring-primary-100' 
                    : 'text-slate-500 hover:bg-slate-50 hover:text-slate-900'
                }`
              }
            >
              <div className="flex items-center gap-4">
                <div className={`p-2 rounded-xl transition-colors ${
                  link.to === window.location.pathname ? 'bg-primary-500/10' : 'bg-transparent'
                }`}>
                  <link.icon className={`w-5 h-5 transition-transform duration-300 group-hover:scale-110`} />
                </div>
                <span className="font-bold text-[15px]">{link.label}</span>
              </div>
              <ChevronRight className={`w-4 h-4 transition-all duration-300 ${
                link.to === window.location.pathname ? 'opacity-100' : 'opacity-0 translate-x-[-10px] group-hover:opacity-100 group-hover:translate-x-0'
              }`} />
            </NavLink>
          ))}
        </nav>

        <div className="mt-auto pt-8 border-t border-slate-100">
          <div className="bg-slate-50 rounded-[2rem] p-5 mb-6 flex items-center gap-4 transition-all hover:bg-slate-100 cursor-pointer group">
            <div className="w-12 h-12 rounded-[1.25rem] bg-white shadow-sm flex items-center justify-center text-primary-500 font-black border border-slate-100 group-hover:scale-105 transition-transform">
              {user?.name?.[0]?.toUpperCase() || <User className="w-6 h-6" />}
            </div>
            <div className="overflow-hidden">
              <p className="text-sm font-black text-slate-900 truncate tracking-tight">{user?.name || 'User Profile'}</p>
              <p className="text-[11px] font-bold text-slate-400 truncate uppercase mt-0.5 tracking-wider">{role.toLowerCase()}</p>
            </div>
          </div>
          
          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-4 px-6 py-4 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-[1.25rem] transition-all duration-300 font-bold group"
          >
            <div className="p-2 rounded-xl bg-slate-50 group-hover:bg-red-100 transition-colors">
              <LogOut className="w-5 h-5" />
            </div>
            <span className="text-[15px]">Sign Out</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default Sidebar;

