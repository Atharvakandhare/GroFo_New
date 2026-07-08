import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Login from './pages/Login';
import Register from './pages/Register';
import AdminDashboard from './pages/AdminDashboard';
import StoreManagement from './pages/StoreManagement';
import OwnerDashboard from './pages/OwnerDashboard';
import StoreRegistration from './pages/StoreRegistration';
import ProductManagement from './pages/ProductManagement';
import StoreDetails from './pages/StoreDetails';
import Orders from './pages/Orders';
import DashboardLayout from './layouts/DashboardLayout';
import FarmerDashboard from './pages/FarmerDashboard';
import MyFarmProducts from './pages/MyFarmProducts';
import MyFarmOrders from './pages/MyFarmOrders';
import ProductVerification from './pages/ProductVerification';
import FarmerVerification from './pages/FarmerVerification';
import PendingVerification from './pages/PendingVerification';
import { Loader2 } from 'lucide-react';

const ProtectedRoute = ({ children, allowedRoles }) => {
  const { user, loading } = useAuth();

  if (loading) return (
    <div className="flex h-screen items-center justify-center bg-white">
      <div className="flex flex-col items-center gap-4">
        <Loader2 className="w-10 h-10 text-primary-500 animate-spin" />
        <p className="text-slate-400 font-black uppercase tracking-widest text-[10px]">Verifying Protocol...</p>
      </div>
    </div>
  );
  
  if (!user) return <Navigate to="/login" replace />;
  if (allowedRoles && !allowedRoles.includes(user.role)) return <Navigate to="/" replace />;

  // Strict check for unverified farmers
  if (user.role === 'FARMER' && !user.isVerified) {
    const onboardingPaths = ['/farmer/onboarding', '/farmer/pending'];
    const currentPath = window.location.pathname;
    
    if (!onboardingPaths.includes(currentPath)) {
      return <Navigate to="/farmer/onboarding" replace />;
    }
  }

  return children;
};

function App() {
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 font-['Inter']">
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        
        {/* Standalone Onboarding Routes (No Sidebar) */}
        <Route path="/farmer/onboarding" element={
          <ProtectedRoute allowedRoles={['FARMER']}>
            <StoreRegistration />
          </ProtectedRoute>
        } />
        <Route path="/farmer/pending" element={
          <ProtectedRoute allowedRoles={['FARMER']}>
            <PendingVerification />
          </ProtectedRoute>
        } />
        
        {/* Admin Routes */}
        <Route path="/admin/*" element={
          <ProtectedRoute allowedRoles={['ADMIN']}>
            <DashboardLayout role="ADMIN">
              <Routes>
                <Route path="/" element={<AdminDashboard />} />
                <Route path="/stores" element={<StoreManagement />} />
                <Route path="/farmer-verification" element={<FarmerVerification />} />
                <Route path="*" element={<Navigate to="/admin" replace />} />
              </Routes>
            </DashboardLayout>
          </ProtectedRoute>
        } />

        {/* Owner Routes */}
        <Route path="/owner/*" element={
          <ProtectedRoute allowedRoles={['OWNER']}>
            <DashboardLayout role="OWNER">
              <Routes>
                <Route path="/" element={<OwnerDashboard />} />
                <Route path="/register-store" element={<StoreRegistration />} />
                <Route path="/products" element={<ProductManagement />} />
                <Route path="/store-details" element={<StoreDetails />} />
                <Route path="/orders" element={<Orders />} />
                <Route path="*" element={<Navigate to="/owner" replace />} />
              </Routes>
            </DashboardLayout>
          </ProtectedRoute>
        } />

        {/* Farmer Routes */}
        <Route path="/farmer/*" element={
          <ProtectedRoute allowedRoles={['FARMER']}>
            <DashboardLayout role="FARMER">
              <Routes>
                <Route path="/" element={<FarmerDashboard />} />
                <Route path="/setup" element={<StoreRegistration />} />
                <Route path="/products" element={<MyFarmProducts />} />
                <Route path="/orders" element={<MyFarmOrders />} />
                <Route path="*" element={<Navigate to="/farmer" replace />} />
              </Routes>
            </DashboardLayout>
          </ProtectedRoute>
        } />

        {/* Employee Routes */}
        <Route path="/employee/*" element={
          <ProtectedRoute allowedRoles={['EMPLOYEE']}>
            <DashboardLayout role="EMPLOYEE">
              <Routes>
                <Route path="/" element={<AdminDashboard />} />
                <Route path="/farmer-verification" element={<FarmerVerification />} />
                <Route path="/verification" element={<ProductVerification />} />
                <Route path="*" element={<Navigate to="/employee" replace />} />
              </Routes>
            </DashboardLayout>
          </ProtectedRoute>
        } />

        <Route path="/" element={
          user ? (
            user.role === 'ADMIN' ? <Navigate to="/admin" replace /> : 
            user.role === 'FARMER' ? <Navigate to="/farmer" replace /> :
            user.role === 'EMPLOYEE' ? <Navigate to="/employee" replace /> :
            <Navigate to="/owner" replace />
          ) : (
            <Navigate to="/login" replace />
          )
        } />
      </Routes>
    </div>
  );
}

export default App;

