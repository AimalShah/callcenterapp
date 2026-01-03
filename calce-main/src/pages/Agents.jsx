import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Search, Filter, Plus, UserPlus, Phone, MessageSquare, Power, Video, MoreVertical, Edit2, Save, X, Check, Send, Trash2, AlertCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import apiClient from '../services/api';
import { toast } from 'sonner';
import { generateAgentReport } from '../utils/pdfGenerator';

const Agents = () => {
  const { agents, loadAgents, tickets } = useApp();
  console.log(agents)
  // Modals State
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);

  // Data State
  const [processedAgents, setProcessedAgents] = useState([]);
  const [currentAgent, setCurrentAgent] = useState(null); // For Edit/Delete
  const [newAgent, setNewAgent] = useState({
    fullName: '',
    email: '',
    password: '',
    phoneNumber: ''
  });

  const [editFormData, setEditFormData] = useState({
    fullName: '',
    phoneNumber: '',
    status: 'active'
  });

  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadAgents();
  }, []);

  // Calculate real-time stats from tickets
  useEffect(() => {
    if (agents.length > 0) {
      const updatedAgents = agents.map(agent => {
        const agentTickets = tickets.filter(t => t.assignedToAgentId === parseInt(agent.id) || t.assignedToAgentId === String(agent.id));
        const totalCalls = agentTickets.length;
        const resolved = agentTickets.filter(t => t.status === 'Resolved' || t.status === 'Closed').length;
        const pending = agentTickets.filter(t => t.status === 'Pending' || t.status === 'Open').length;
        const progress = agentTickets.filter(t => t.status === 'InProgress').length;
        const efficiency = totalCalls > 0 ? Math.round((resolved / totalCalls) * 100) : 0;

        return {
          ...agent,
          performance: {
            totalCalls,
            resolved,
            pending,
            progress,
            efficiency: `${efficiency}%`,
            rating: agent.performance?.rating || 4.5
          }
        };
      });
      setProcessedAgents(updatedAgents);
    }
  }, [agents, tickets]);

  // Handlers
  const handleAddAgent = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await apiClient.createAgent(newAgent);
      toast.success('Agent created successfully');
      await loadAgents();
      setNewAgent({ fullName: '', email: '', password: '', phoneNumber: '' });
      setIsAddModalOpen(false);
    } catch (error) {
      toast.error(error.message || 'Failed to create agent');
    } finally {
      setLoading(false);
    }
  };

  const openEditModal = (agent) => {
    setCurrentAgent(agent);
    setEditFormData({
      fullName: agent.name,
      phoneNumber: agent.phoneNumber || '',
      status: agent.status
    });
    setIsEditModalOpen(true);
  };

  const handleUpdateAgent = async (e) => {
    e.preventDefault();
    if (!currentAgent) return;
    setLoading(true);
    try {
      const updates = {
        fullName: editFormData.fullName,
        phoneNumber: editFormData.phoneNumber,
        isActive: editFormData.status === 'active'
      };

      await apiClient.updateAgent(currentAgent.id, updates);

      // Status sync
      if (editFormData.status !== currentAgent.status) {
        if (editFormData.status === 'active') await apiClient.activateAgent(currentAgent.id);
        else await apiClient.deactivateAgent(currentAgent.id);
      }

      toast.success('Agent details updated');
      await loadAgents();
      setIsEditModalOpen(false);
    } catch (error) {
      toast.error('Failed to update agent');
    } finally {
      setLoading(false);
    }
  };

  const openDeleteModal = (agent) => {
    setCurrentAgent(agent);
    setIsDeleteModalOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!currentAgent) return;
    setLoading(true);
    try {
      await apiClient.deleteAgent(currentAgent.id);
      toast.success('Agent deleted successfully');
      await loadAgents();
      setIsDeleteModalOpen(false);
    } catch (error) {
      toast.error('Failed to delete agent');
    } finally {
      setLoading(false);
      setCurrentAgent(null);
    }
  };

  const handleQuickStatusToggle = async (agent) => {
    try {
      if (agent.status === 'active') {
        await apiClient.deactivateAgent(agent.id);
        toast.success(`${agent.name} is now Offline`);
      } else {
        await apiClient.activateAgent(agent.id);
        toast.success(`${agent.name} is now Active`);
      }
      loadAgents();
    } catch (error) {
      toast.error('Status update failed');
    }
  };



  const handlePrintReport = (agent) => {
    try {
      generateAgentReport(agent);
      toast.success('PDF report generated successfully');
    } catch (error) {
      console.error('Error generating PDF:', error);
      toast.error('Failed to generate PDF report');
    }
  };

  return (
    <div className="space-y-8 p-8 bg-gray-50 h-full overflow-y-auto">
      {/* Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-3xl font-bold text-kp-green">Agent Management</h2>
          <p className="text-gray-600">Monitor and manage active personnel.</p>
        </div>

        <button
          onClick={() => setIsAddModalOpen(true)}
          className="px-4 py-2 bg-kp-gold hover:bg-yellow-500 text-white rounded-lg shadow-md hover:shadow-lg flex items-center gap-2 transition-all font-bold border border-yellow-600"
        >
          <UserPlus size={18} />
          <span>Add New Agent</span>
        </button>
      </div>

      {/* Agents Table */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-100 text-xs uppercase text-gray-500 font-bold tracking-wider">
                <th className="p-4">Agent</th>
                <th className="p-4">Status</th>
                <th className="p-4">Performance</th>
                <th className="p-4">Rating</th>
                <th className="p-4">Active Task</th>
                <th className="p-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50 text-sm">
              <AnimatePresence>
                {processedAgents.map((agent) => (
                  <motion.tr
                    key={agent.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="hover:bg-gray-50/50 transition-colors group"
                  >
                    <td className="p-4">
                      <div className="flex items-center gap-3">
                        <div className="relative">
                          <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center font-bold text-kp-green border border-gray-200">
                            {agent.avatar}
                          </div>
                          <div className={`absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full border-2 border-white ${agent.status === 'active' ? 'bg-green-500' :
                            agent.status === 'on-call' ? 'bg-yellow-500' : 'bg-gray-400'
                            }`}></div>
                        </div>
                        <div>
                          <p className="font-bold text-gray-900">{agent.name}</p>
                          <p className="text-xs text-gray-500">{agent.dept} • {agent.phoneNumber}</p>
                        </div>
                      </div>
                    </td>
                    <td className="p-4">
                      <button
                        onClick={() => handleQuickStatusToggle(agent)}
                      >
                        <span className={`px-2 py-1 rounded-full text-[10px] font-bold border flex items-center gap-1 w-fit ${agent.status === 'active' ? 'bg-green-100 text-green-700 border-green-200' :
                            agent.status === 'on-call' ? 'bg-blue-100 text-blue-700 border-blue-200' :
                              agent.status === 'deactivated' ? 'bg-red-100 text-red-700 border-red-200' :
                                'bg-gray-100 text-gray-700 border-gray-200'
                          }`}>
                          <div className={`w-1.5 h-1.5 rounded-full ${agent.status === 'active' ? 'bg-green-500 animate-pulse' :
                              agent.status === 'on-call' ? 'bg-blue-500' :
                                agent.status === 'deactivated' ? 'bg-red-500' :
                                  'bg-gray-400'
                            }`}></div>
                          {agent.status.toUpperCase()}
                        </span>
                      </button>
                    </td>
                    <td className="p-4">
                      <div className="flex items-center gap-4 text-xs">
                        <div className="text-center">
                          <p className="font-bold text-gray-500 uppercase text-[10px]">Calls</p>
                          <p className="font-bold text-gray-900">{agent.performance?.totalCalls || 0}</p>
                        </div>
                        <div className="text-center">
                          <p className="font-bold text-green-600 uppercase text-[10px]">Resolved</p>
                          <p className="font-bold text-green-700">{agent.performance?.resolved || 0}</p>
                        </div>
                        <div className="text-center">
                          <p className="font-bold text-purple-600 uppercase text-[10px]">Effcy</p>
                          <p className="font-bold text-purple-700">{agent.performance?.efficiency || '0%'}</p>
                        </div>
                      </div>
                    </td>
                    <td className="p-4">
                      <div className="flex items-center gap-1 font-bold text-orange-600">
                        {agent.performance?.rating || '4.5'}
                        <span className="text-xs text-gray-400 font-normal">/ 5.0</span>
                      </div>
                    </td>
                    <td className="p-4 text-gray-500 italic max-w-xs truncate">
                      {agent.complaint || 'No active task'}
                    </td>
                    <td className="p-4 text-right">
                      <div className="flex justify-end items-center gap-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={() => handlePrintReport(agent)}
                          className="p-2 text-gray-400 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                          title="Print Report"
                        >
                          <Save size={16} />
                        </button>
                        <button
                          onClick={() => openEditModal(agent)}
                          className="p-2 text-gray-400 hover:text-kp-gold hover:bg-yellow-50 rounded-lg transition-colors"
                          title="Edit Details"
                        >
                          <Edit2 size={16} />
                        </button>
                        <button
                          onClick={() => openDeleteModal(agent)}
                          className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                          title="Delete Agent"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </motion.tr>
                ))}
              </AnimatePresence>
            </tbody>
          </table>
          {processedAgents.length === 0 && (
            <div className="p-8 text-center text-gray-400">
              No agents found. Add a new agent to get started.
            </div>
          )}
        </div>
      </div>

      {/* Add Agent Modal */}
      <AnimatePresence>
        {isAddModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-xl w-full max-w-lg p-6 relative shadow-2xl border-t-8 border-kp-green"
            >
              <button onClick={() => setIsAddModalOpen(false)} className="absolute top-4 right-4 text-gray-400 hover:text-red-500 transition-colors">
                <X size={20} />
              </button>

              <h3 className="text-xl font-bold mb-6 flex items-center gap-2 text-kp-green">
                <UserPlus size={20} className="text-kp-gold" />
                Add New Personnel
              </h3>

              <form onSubmit={handleAddAgent} className="space-y-4">
                <div className="space-y-1">
                  <label className="text-xs uppercase text-gray-500 font-semibold">Full Name *</label>
                  <input
                    type="text"
                    required
                    className="w-full bg-gray-50 border border-gray-300 rounded-lg px-3 py-2 text-gray-800 focus:border-kp-green focus:ring-1 focus:ring-kp-green focus:outline-none"
                    value={newAgent.fullName}
                    onChange={e => setNewAgent({ ...newAgent, fullName: e.target.value })}
                    placeholder="Agent Full Name"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs uppercase text-gray-500 font-semibold">Email *</label>
                  <input
                    type="email"
                    required
                    className="w-full bg-gray-50 border border-gray-300 rounded-lg px-3 py-2 text-gray-800 focus:border-kp-green focus:ring-1 focus:ring-kp-green focus:outline-none"
                    value={newAgent.email}
                    onChange={e => setNewAgent({ ...newAgent, email: e.target.value })}
                    placeholder="agent@example.com"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs uppercase text-gray-500 font-semibold">Password *</label>
                  <input
                    type="password"
                    required
                    className="w-full bg-gray-50 border border-gray-300 rounded-lg px-3 py-2 text-gray-800 focus:border-kp-green focus:ring-1 focus:ring-kp-green focus:outline-none"
                    value={newAgent.password}
                    onChange={e => setNewAgent({ ...newAgent, password: e.target.value })}
                    placeholder="Secure password"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs uppercase text-gray-500 font-semibold">Phone Number</label>
                  <input
                    type="tel"
                    className="w-full bg-gray-50 border border-gray-300 rounded-lg px-3 py-2 text-gray-800 focus:border-kp-green focus:ring-1 focus:ring-kp-green focus:outline-none"
                    value={newAgent.phoneNumber}
                    onChange={e => setNewAgent({ ...newAgent, phoneNumber: e.target.value })}
                    placeholder="+1234567890"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full mt-4 bg-kp-green text-white font-bold py-3 rounded-lg hover:bg-green-700 transition-all shadow-md disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {loading ? 'Creating...' : 'Onboard Agent'}
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Edit Agent Modal */}
      <AnimatePresence>
        {isEditModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-xl w-full max-w-lg p-6 relative shadow-2xl border-t-8 border-kp-gold"
            >
              <button onClick={() => setIsEditModalOpen(false)} className="absolute top-4 right-4 text-gray-400 hover:text-red-500 transition-colors">
                <X size={20} />
              </button>

              <h3 className="text-xl font-bold mb-6 flex items-center gap-2 text-gray-800">
                <Edit2 size={20} className="text-kp-gold" />
                Edit Agent Details
              </h3>

              <form onSubmit={handleUpdateAgent} className="space-y-4">
                <div className="space-y-1">
                  <label className="text-xs uppercase text-gray-500 font-semibold">Full Name</label>
                  <input
                    type="text"
                    required
                    className="w-full bg-gray-50 border border-gray-300 rounded-lg px-3 py-2 text-gray-800 focus:border-kp-green focus:ring-1 focus:ring-kp-green focus:outline-none"
                    value={editFormData.fullName}
                    onChange={e => setEditFormData({ ...editFormData, fullName: e.target.value })}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs uppercase text-gray-500 font-semibold">Phone Number</label>
                  <input
                    type="tel"
                    className="w-full bg-gray-50 border border-gray-300 rounded-lg px-3 py-2 text-gray-800 focus:border-kp-green focus:ring-1 focus:ring-kp-green focus:outline-none"
                    value={editFormData.phoneNumber}
                    onChange={e => setEditFormData({ ...editFormData, phoneNumber: e.target.value })}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs uppercase text-gray-500 font-semibold">Status</label>
                  <select
                    className="w-full bg-gray-50 border border-gray-300 rounded-lg px-3 py-2 text-gray-800 focus:border-kp-green focus:ring-1 focus:ring-kp-green focus:outline-none"
                    value={editFormData.status}
                    onChange={e => setEditFormData({ ...editFormData, status: e.target.value })}
                  >
                    <option value="active">Active</option>
                    <option value="on-call">On Call</option>
                    <option value="offline">Offline</option>
                    <option value="deactivated">Deactivated</option>
                  </select>
                </div>
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full mt-4 bg-gray-900 text-white font-bold py-3 rounded-lg hover:bg-black transition-all shadow-md disabled:opacity-50"
                >
                  {loading ? 'Saving...' : 'Save Changes'}
                </button>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Delete Confirmation Modal */}
      <AnimatePresence>
        {isDeleteModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-xl w-full max-w-md p-6 relative shadow-2xl border-t-8 border-red-500"
            >
              <div className="mb-6 text-center">
                <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4 text-red-500">
                  <AlertCircle size={32} />
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-2">Delete Agent?</h3>
                <p className="text-sm text-gray-500">
                  Are you sure you want to delete <span className="font-bold text-gray-800">{currentAgent?.name}</span>?
                  This action cannot be undone and will remove all associated assignment history.
                </p>
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => setIsDeleteModalOpen(false)}
                  className="flex-1 py-3 text-gray-600 hover:bg-gray-100 rounded-lg font-bold transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleConfirmDelete}
                  disabled={loading}
                  className="flex-1 py-3 bg-red-600 hover:bg-red-700 text-white rounded-lg font-bold shadow-md transition-all disabled:opacity-50"
                >
                  {loading ? 'Deleting...' : 'Delete Agent'}
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default Agents;
