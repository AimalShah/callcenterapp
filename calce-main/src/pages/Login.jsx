import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { User, Lock, ArrowRight } from 'lucide-react';
import { useApp } from '../context/AppContext';
import apiClient from '../services/api';

export default function Login() {
  const navigate = useNavigate();
  const { login } = useApp();
  const [loading, setLoading] = useState(false);
  const [agentId, setAgentId] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const handleLogin = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const data = await apiClient.login(agentId.toLowerCase().trim(), password);

      // Prevent login for deactivated agents
      if (data.role === 'Agent' && (data.isActive === false || data.status === 'deactivated')) {
        setError('Your account has been deactivated. Please contact the administrator.');
        setLoading(false);
        return;
      }

      // Update Auth Context with user data
      login({
        id: data.userId || data.id,
        role: data.role,
        name: data.fullName || data.name,
        email: data.email
      });

      // Navigate based on role
      if (data.role === 'Agent') {
        navigate('/workspace');
      } else {
        navigate('/dashboard');
      }
    } catch (err) {
      // Handle errors
      setError(err.message || 'Invalid email or password. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 flex-col uppercase-none">
      {/* Official Top Strip */}
      <div className="absolute top-0 left-0 w-full h-24 bg-kp-green flex items-center px-8 shadow-md">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center text-kp-green font-bold shadow-sm">
            <div className="w-6 h-6 border-2 border-kp-green rounded-full"></div>
          </div>
          <div>
            <h1 className="text-xl font-bold text-white tracking-wide">Khyber Pakhtunkhwa</h1>
            <p className="text-xs text-green-100 uppercase tracking-widest">E-Services Portal</p>
          </div>
        </div>
      </div>

      {/* Login Card */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-md bg-white rounded-xl shadow-md border border-gray-200 overflow-hidden relative z-10 mt-16"
      >
        <div className="p-8">
          <div className="text-center mb-8">
            <h2 className="text-2xl font-bold text-gray-800">Portal Login</h2>
            <p className="text-gray-500 text-sm mt-1">Please enter your credentials to access the system.</p>
          </div>

          {error && (
            <div className="mb-6 p-4 bg-red-50 border border-red-200 text-red-600 rounded-lg text-sm text-center font-bold">
              {error}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-6">
            <div className="space-y-2">
              <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider ml-1">User ID</label>
              <div className="relative group">
                <User size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-kp-green transition-colors" />
                <input
                  type="text"
                  placeholder="Enter ID (e.g. agenta, admin)"
                  value={agentId}
                  onChange={(e) => setAgentId(e.target.value)}
                  className="w-full bg-gray-50 border border-gray-300 rounded-lg px-10 py-3 text-gray-800 placeholder-gray-400 focus:outline-none focus:border-kp-green focus:ring-1 focus:ring-kp-green transition-all"
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs font-semibold text-gray-500 uppercase tracking-wider ml-1">Password</label>
              <div className="relative group">
                <Lock size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-kp-green transition-colors" />
                <input
                  type="password"
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-gray-50 border border-gray-300 rounded-lg px-10 py-3 text-gray-800 placeholder-gray-400 focus:outline-none focus:border-kp-green focus:ring-1 focus:ring-kp-green transition-all"
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-kp-gold hover:bg-yellow-500 text-white font-bold py-3 rounded-lg shadow-md hover:shadow-lg transition-all flex items-center justify-center space-x-2 group border border-yellow-600"
            >
              {loading ? (
                <span className="animate-pulse">Authenticating...</span>
              ) : (
                <>
                  <span>Secure Login</span>
                  <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />
                </>
              )}
            </button>
          </form>

          <div className="mt-8 text-center text-xs text-gray-400">
            <p>Protected by KP Secure Core v2.4</p>
          </div>
        </div>
      </motion.div>
    </div>
  );
}
