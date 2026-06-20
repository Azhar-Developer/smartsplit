import React, { useState } from 'react';
import { Outlet, Navigate, useLocation } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import { motion, AnimatePresence } from 'motion/react';
import { ExpenseModal } from '../expenses/ExpenseModal';

export function AppLayout() {
  const location = useLocation();
  const [isExpenseModalOpen, setIsExpenseModalOpen] = useState(false);
  
  // Basic mock auth check
  const isAuthenticated = true; 

  if (!isAuthenticated && location.pathname !== '/login') {
    return <Navigate to="/login" replace />;
  }

  // Map routes to titles for convenience
  const getTitle = () => {
    const path = location.pathname;
    if (path === '/') return 'Dashboard';
    if (path === '/groups') return 'Your Communities';
    if (path.startsWith('/groups/')) return 'Group Dashboard';
    if (path === '/friends') return 'Friends';
    if (path === '/history') return 'Expense History';
    if (path === '/analytics') return 'Spending Intelligence';
    if (path === '/ai-assistant') return 'AI Assistant';
    return 'Overview';
  };

  return (
    <div className="min-h-screen bg-background">
      <Sidebar onNewExpense={() => setIsExpenseModalOpen(true)} />
      <Header title={getTitle()} />
      <main className="ml-80 pt-16 min-h-screen">
        <AnimatePresence mode="wait">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
            className="p-8 max-w-7xl mx-auto"
          >
            <Outlet />
          </motion.div>
        </AnimatePresence>
      </main>

      {/* Global Expense Modal */}
      <ExpenseModal 
        isOpen={isExpenseModalOpen} 
        onClose={() => setIsExpenseModalOpen(false)} 
      />
    </div>
  );
}
