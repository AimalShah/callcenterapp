import React, { useState } from 'react';
import { LayoutDashboard, Phone, Users, Settings, Activity, LogOut, Menu, X, PlusCircle, ClipboardList } from 'lucide-react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useApp } from '../context/AppContext';

const Sidebar = () => {
  const [isOpen, setIsOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const { logout, user } = useApp();

  const menuItems = [
    { icon: LayoutDashboard, label: 'Dashboard', path: '/dashboard' },
    { icon: Users, label: 'Agents', path: '/agents' },
    { icon: ClipboardList, label: 'Tickets', path: '/tickets' },
    { icon: Activity, label: 'Status Board', path: '/complaints/status' },
    { icon: Settings, label: 'Settings', path: '/settings' },
  ];

  const toggleSidebar = () => setIsOpen(!isOpen);

  const handleLogout = () => {
    logout();
    // Navigate will happen automatically via ProtectedRoute redirect
    navigate('/', { replace: true });
  };

  return (
    <>
      {/* Mobile Toggle */}
      <button
        className="lg:hidden fixed top-4 right-4 z-50 p-2 text-white bg-kp-green rounded-lg shadow-lg hover:bg-green-700 transition-colors"
        onClick={toggleSidebar}
      >
        {isOpen ? <X size={24} /> : <Menu size={24} />}
      </button>

      {/* Sidebar Container */}
      <aside className={`
        fixed top-0 z-40 h-screen w-64
        bg-kp-green text-white shadow-xl
        transition-transform duration-300 ease-in-out
        right-0 lg:left-0 lg:right-auto
        ${isOpen ? 'translate-x-0' : 'translate-x-full lg:translate-x-0'}
      `}>
        <div className="flex flex-col h-full p-6">
          {/* Logo */}
          <div className="flex items-center space-x-3 mb-10">
            <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center text-kp-green font-bold shadow-lg">
              <div className="w-6 h-6 border-2 border-kp-green rounded-full"></div>
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-wider">shireenAi</h1>
              <p className="text-[10px] text-green-200 uppercase tracking-widest">Gov Portal</p>
            </div>
          </div>

          {/* Navigation */}
          <nav className="flex-1 space-y-2">
            {menuItems.map((item, index) => {
              const isActive = location.pathname === item.path;
              return (
                <Link
                  key={index}
                  to={item.path}
                  className={`flex items-center space-x-3 px-4 py-3 rounded-lg transition-all duration-200 ${isActive
                      ? 'bg-white text-kp-green font-bold shadow-md transform scale-105'
                      : 'text-green-100 hover:bg-green-700 hover:text-white'
                    }`}
                >
                  <item.icon size={20} className={isActive ? 'text-kp-gold' : ''} />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* User Profile / Logout */}
          <div className="pt-6 border-t border-green-700">
            <div className="flex items-center space-x-3 mb-4 p-3 rounded-lg bg-green-900/30 border border-green-700">
              <div className="w-10 h-10 rounded-full bg-white text-kp-green flex items-center justify-center font-bold">
                {user?.name ? user.name.charAt(0).toUpperCase() : 'U'}
              </div>
              <div>
                <p className="text-sm font-semibold">{user?.name || 'User'}</p>
                <p className="text-xs text-green-300">{user?.role || 'Guest'}</p>
              </div>
            </div>

            <button
              onClick={handleLogout}
              className="w-full flex items-center justify-center space-x-2 px-4 py-2 text-red-200 hover:text-white hover:bg-red-500/20 rounded-lg transition-colors border border-transparent hover:border-red-400/30"
            >
              <LogOut size={18} />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Overlay for mobile */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/50 backdrop-blur-sm z-30 lg:hidden"
          onClick={() => setIsOpen(false)}
        />
      )}
    </>
  );
};

export default Sidebar;
