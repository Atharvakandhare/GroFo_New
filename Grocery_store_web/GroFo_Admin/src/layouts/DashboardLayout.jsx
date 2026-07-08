import React from 'react';
import Sidebar from '../components/Sidebar';
import { motion } from 'framer-motion';

const Layout = ({ children, role }) => {
  return (
    <div className="flex min-h-screen bg-[#f8f9fa]">
      <Sidebar role={role} />
      <main className="flex-1 ml-80 p-12">
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.3 }}
          className="max-w-[1400px] mx-auto"
        >
          {children}
        </motion.div>
      </main>
    </div>
  );
};

export default Layout;

