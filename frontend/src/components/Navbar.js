import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ROLE_LABELS } from '../utils/constants';
import { 
  LayoutDashboard, 
  Users, 
  Calendar, 
  LogOut, 
  Shield, 
  UserCheck,
  Clock
} from 'lucide-react';

const Navbar = () => {
  const { user, logout, isAdministrator, isCoordinator } = useAuth();
  const location = useLocation();

  if (!user) return null;

  const navItems = [
    { path: '/', label: 'Dashboard', icon: <LayoutDashboard size={20} /> },
    ...(isAdministrator ? [{ path: '/admin', label: 'Users', icon: <Users size={20} /> }] : []),
    ...((isAdministrator || isCoordinator) ? [{ path: '/history', label: 'Attendance', icon: <Calendar size={20} /> }] : []),
  ];

  const isActive = (path) => location.pathname === path;

  return (
    <nav className="bg-gray-900 text-white shadow-lg sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4">
        <div className="flex justify-between items-center h-16">
          <div className="flex items-center space-x-8">
            <Link to="/" className="flex items-center space-x-2 font-bold text-xl">
              <div className="bg-blue-600 p-2 rounded-lg">
                <Clock size={20} className="text-white" />
              </div>
              <span className="hidden sm:inline">Attendance<span className="text-blue-400">App</span></span>
            </Link>

            <div className="hidden md:flex space-x-1">
              {navItems.map((item) => (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`flex items-center space-x-2 px-3 py-2 rounded-lg transition-all duration-200 ${
                    isActive(item.path) 
                      ? 'bg-blue-600 text-white' 
                      : 'text-gray-300 hover:bg-gray-800 hover:text-white'
                  }`}
                >
                  {item.icon}
                  <span className="text-sm font-medium">{item.label}</span>
                </Link>
              ))}
            </div>
          </div>

          <div className="flex items-center space-x-4">
            <div className="hidden sm:flex items-center space-x-2 bg-gray-800 px-3 py-1.5 rounded-lg">
              {isAdministrator && <Shield size={14} className="text-purple-400" />}
              <span className="text-xs text-gray-400 uppercase tracking-wider">
                {ROLE_LABELS[user.role] || user.role}
              </span>
              <span className="text-sm font-medium">{user.name}</span>
            </div>
            <button
              onClick={logout}
              className="flex items-center space-x-1 text-gray-400 hover:text-white transition-colors p-2 hover:bg-gray-800 rounded-lg"
              title="Logout"
            >
              <LogOut size={20} />
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;