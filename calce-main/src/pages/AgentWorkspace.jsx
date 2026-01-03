import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Phone, User, Clock, Shield, Key, FileText, ArrowRightCircle, MoreVertical, Search, CheckCircle, PlusCircle, AlertTriangle, Settings, Activity, Bell, X, Send, ArrowUpRight, Printer, LogOut } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import apiClient from '../services/api';
import { generateWorkspaceReport } from '../utils/pdfGenerator';
import TicketForm from '../components/TicketForm';

const AgentWorkspace = () => {
  const { agents, transferTicket, logout } = useApp();
  const navigate = useNavigate();
  const [status, setStatus] = useState('online');
  const [activeTab, setActiveTab] = useState('call'); // 'call' | 'transfer'
  const [isTransferModalOpen, setIsTransferModalOpen] = useState(false);
  const [selectedAgent, setSelectedAgent] = useState(null);
  const [transferNote, setTransferNote] = useState('');
  const [selectedTicketForTransfer, setSelectedTicketForTransfer] = useState(null);

  // Notification System State
  const [showNotifications, setShowNotifications] = useState(false);
  const [notifications, setNotifications] = useState([
    { id: 1, sender: 'Admin', message: 'Please initialize the system check for Ticket #921.', time: '10 mins ago', isRead: false },
    { id: 2, sender: 'Admin', message: 'Meeting at 3 PM in the conference room.', time: '1 hour ago', isRead: true },
  ]);
  const [replyModal, setReplyModal] = useState({ open: false, message: null });
  const [replyText, setReplyText] = useState('');

  const handleReply = () => {
    toast.success(`Reply sent to ${replyModal.message.sender}`);
    setReplyModal({ open: false, message: null });
    setReplyText('');
  };

  // Mock Active Call Data
  const [caller, setCaller] = useState(null);

  const { tickets, loadTickets, updateTicket, addTicket, user } = useApp();
  const [assignedTickets, setAssignedTickets] = useState([]);
  const [showTicketsModal, setShowTicketsModal] = useState(false);
  const [showTrackModal, setShowTrackModal] = useState(false);
  const [trackTicketId, setTrackTicketId] = useState('');
  const [trackedTicket, setTrackedTicket] = useState(null);
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [showTicketDetailModal, setShowTicketDetailModal] = useState(false);
  const [creatingTicket, setCreatingTicket] = useState(false);

  // Load assigned tickets for current agent
  useEffect(() => {
    const loadAssignedTickets = async () => {
      if (user?.id) {
        try {
          const allTickets = await loadTickets({ agentId: user.id });
          setAssignedTickets(allTickets || []);
          // Ensure agents are loaded for transfer functionality
          if (agents.length === 0) {
            loadAgents();
          }
        } catch (error) {
          console.error('Error loading assigned tickets:', error);
        }
      }
    };
    loadAssignedTickets();
  }, [user, loadTickets]);

  // Real-time Clock
  const [currentTime, setCurrentTime] = useState(new Date());
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Call Timer
  const [callDuration, setCallDuration] = useState(0);
  useEffect(() => {
    let interval;
    if (caller) {
      setCallDuration(0);
      interval = setInterval(() => {
        setCallDuration(prev => prev + 1);
      }, 1000);
    } else {
      setCallDuration(0);
    }
    return () => clearInterval(interval);
  }, [caller]);

  const formatDuration = (seconds) => {
    const mins = Math.floor(seconds / 60).toString().padStart(2, '0');
    const secs = (seconds % 60).toString().padStart(2, '0');
    return `${mins}:${secs}`;
  };

  const handleStatusChange = async (id, newStatus) => {
    try {
      await updateTicket(id, { status: newStatus });
      toast.success(`Ticket ${id} updated to ${newStatus}`);
      // Reload tickets
      const allTickets = await loadTickets({ agentId: user?.id });
      setAssignedTickets(allTickets || []);
    } catch (error) {
      toast.error(error.message || 'Failed to update ticket');
    }
  };


  const onTicketCreated = async () => {
    // End call session
    setCaller(null);
    // Reload tickets
    const allTickets = await loadTickets({ agentId: user?.id });
    setAssignedTickets(allTickets || []);
  }

  const handleResolveTicket = async (ticketId, resolutionNotes = '') => {
    try {
      await apiClient.resolveTicket(ticketId, resolutionNotes);
      toast.success('Ticket resolved successfully');
      setShowTicketDetailModal(false);
      setSelectedTicket(null);
      // Reload tickets
      const allTickets = await loadTickets({ agentId: user?.id });
      setAssignedTickets(allTickets || []);
    } catch (error) {
      toast.error(error.message || 'Failed to resolve ticket');
    }
  };

  const handleCloseTicket = async (ticketId, resolutionNotes = '') => {
    try {
      await apiClient.closeTicket(ticketId, resolutionNotes);
      toast.success('Ticket closed successfully');
      setShowTicketDetailModal(false);
      setSelectedTicket(null);
      // Reload tickets
      const allTickets = await loadTickets({ agentId: user?.id });
      setAssignedTickets(allTickets || []);
    } catch (error) {
      toast.error(error.message || 'Failed to close ticket');
    }
  };

  const handleOpenTicketDetail = async (ticketId) => {
    try {
      const ticket = await apiClient.getTicket(ticketId);
      setSelectedTicket(ticket);
      setShowTicketDetailModal(true);
    } catch (error) {
      toast.error('Failed to load ticket details');
    }
  };

  const handleTrackTicket = async () => {
    if (!trackTicketId) return;
    try {
      const ticket = await apiClient.getTicketByNumber(trackTicketId.toUpperCase());
      setTrackedTicket(ticket);
    } catch (error) {
      toast.error('Ticket not found');
      setTrackedTicket(null);
    }
  };

  const handleTransfer = async () => {
    if (!selectedAgent || !selectedTicketForTransfer) {
      toast.error('Please select a ticket and an agent');
      return;
    }

    try {
      toast.loading(`Transferring to ${selectedAgent.name}...`);
      await apiClient.assignTicket(selectedTicketForTransfer.id, parseInt(selectedAgent.id));
      toast.dismiss();
      toast.success('Transfer Successful');
      setIsTransferModalOpen(false);
      setSelectedTicketForTransfer(null);
      setSelectedAgent(null);
      setCaller(null);
      // Reload tickets
      const allTickets = await loadTickets({ agentId: user?.id });
      setAssignedTickets(allTickets || []);
    } catch (error) {
      toast.dismiss();
      toast.error(error.message || 'Transfer failed');
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'Open': return 'text-green-600 font-bold';
      case 'InProgress': return 'text-blue-600 font-bold';
      case 'Pending': return 'text-yellow-600 font-bold';
      case 'Resolved': return 'text-gray-500';
      case 'Closed': return 'text-gray-500';
      case 'Review': return 'text-purple-600';
      default: return 'text-gray-800';
    }
  };

  // Calculate real stats from assigned tickets
  const realStats = {
    total: assignedTickets.length,
    pending: assignedTickets.filter(t => t.status === 'Pending' || t.status === 'Open').length,
    inProgress: assignedTickets.filter(t => t.status === 'InProgress').length,
    resolved: assignedTickets.filter(t => t.status === 'Resolved' || t.status === 'Closed').length,
    highPriority: assignedTickets.filter(t => t.priority === 'High' || t.priority === 'Critical').length,
    lowPriority: assignedTickets.filter(t => t.priority === 'Low' || t.priority === 'Medium').length
  };

  // PDF Export function
  const handleGenerateReport = () => {
    try {
      generateWorkspaceReport(user, assignedTickets, realStats);
      toast.success('Report exported successfully');
    } catch (error) {
      console.error('PDF Export Error:', error);
      toast.error('Failed to export report');
    }
  };

  return (
    <div className="h-screen flex flex-col bg-gray-50 text-gray-800 overflow-hidden">
      {/* Top Bar - Dark Green */}
      <header className="h-16 bg-kp-green text-white flex justify-between items-center px-6 shadow-md z-20">
        <div className="flex items-center gap-4">
          <div className="w-8 h-8 rounded-lg bg-white/10 flex items-center justify-center border border-white/20">
            <Activity size={18} />
          </div>
          <div>
            <span className="font-bold tracking-wide block leading-tight">Agent Workspace</span>
            <span className="text-[10px] text-green-200 uppercase tracking-widest">KP E-Services</span>
          </div>
          <div className="h-6 w-px bg-green-700 mx-2"></div>
          <div className="flex items-center gap-2 bg-green-900/40 px-3 py-1 rounded-full border border-green-700">
            <Clock size={14} className="text-kp-gold" />
            <span className="text-xs font-mono">{currentTime.toLocaleTimeString()}</span>
          </div>
        </div>

        <div className="flex items-center gap-4">
          <button
            onClick={handleGenerateReport}
            className="p-2 text-white/80 hover:text-white hover:bg-white/10 rounded-lg transition-colors flex items-center gap-2"
            title="Export PDF Report"
          >
            <Printer size={20} />
            <span className="text-xs font-bold hidden md:inline">Export PDF</span>
          </button>
          {/* Notifications */}
          <div className="relative">
            <button
              onClick={() => setShowNotifications(!showNotifications)}
              className="p-2 hover:bg-white/10 rounded-lg transition-colors relative"
            >
              <Bell size={20} />
              {notifications.some(n => !n.isRead) && (
                <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full border border-kp-green"></span>
              )}
            </button>

            <AnimatePresence>
              {showNotifications && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 10 }}
                  className="absolute right-0 top-full mt-2 w-80 bg-white rounded-xl shadow-xl border border-gray-200 overflow-hidden z-50 text-gray-800"
                >
                  <div className="p-3 bg-gray-50 border-b border-gray-100 flex justify-between items-center">
                    <h3 className="font-bold text-sm">Notifications</h3>
                    <span className="text-[10px] bg-kp-green text-white px-1.5 py-0.5 rounded-full">{notifications.filter(n => !n.isRead).length} new</span>
                  </div>
                  <div className="max-h-64 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <div className="p-4 text-center text-gray-400 text-xs">No notifications</div>
                    ) : (
                      notifications.map(notif => (
                        <div
                          key={notif.id}
                          onClick={() => {
                            setReplyModal({ open: true, message: notif });
                            setShowNotifications(false);
                            setNotifications(notifications.map(n => n.id === notif.id ? { ...n, isRead: true } : n));
                          }}
                          className={`p-3 border-b border-gray-100 hover:bg-gray-50 cursor-pointer transition-colors ${!notif.isRead ? 'bg-blue-50/50' : ''}`}
                        >
                          <div className="flex justify-between items-start mb-1">
                            <span className="font-bold text-xs text-kp-green">{notif.sender}</span>
                            <span className="text-[10px] text-gray-400">{notif.time}</span>
                          </div>
                          <p className="text-xs text-gray-600 line-clamp-2">{notif.message}</p>
                        </div>
                      ))
                    )}
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <button
            onClick={() => { logout(); navigate('/'); }}
            className="p-2 text-white/80 hover:text-red-400 hover:bg-white/10 rounded-lg transition-colors flex items-center gap-2"
            title="Sign Out"
          >
            <LogOut size={20} />
            <span className="text-xs font-bold hidden md:inline">Sign Out</span>
          </button>

          <div className="flex items-center gap-2 bg-green-900/30 p-1 rounded-lg border border-green-700/50">
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="bg-transparent text-white text-xs font-medium focus:outline-none px-2 cursor-pointer [&>option]:text-gray-800"
            >
              <option value="online">● Online</option>
              <option value="away">○ Away</option>
              <option value="busy">● Busy</option>
            </select>
          </div>
        </div>
      </header>

      {/* Main Workspace */}
      <div className="flex-1 flex overflow-hidden">
        {/* Left Panel: Active Call / Complaint Form / Dashboard */}
        <div className="flex-1 p-6 overflow-y-auto border-r border-gray-200 relative bg-white">
          {!caller ? (
            <div className="max-w-6xl mx-auto space-y-8">

              {/* Welcome Header */}
              <div className="flex justify-between items-center border-b border-gray-100 pb-6">
                <div>
                  <h1 className="text-3xl font-bold mb-2 text-kp-green">Welcome, Agent</h1>
                  <p className="text-gray-500">Ready to serve the public? You have <span className="text-kp-gold font-bold">{assignedTickets.filter(t => t.status !== 'Resolved').length}</span> pending tickets.</p>
                </div>
                <div className="flex gap-4">
                  <button
                    onClick={() => setShowTrackModal(true)}
                    className="px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg shadow-md shadow-blue-900/20 flex items-center gap-2 transition-all transform hover:scale-105"
                  >
                    <Search size={20} />
                    Track Ticket
                  </button>
                  <button
                    onClick={() => setCaller({ name: 'New Caller', id: 'Generating...', verified: false })}
                    className="px-6 py-3 bg-kp-green text-white font-bold rounded-lg shadow-md hover:bg-green-900 hover:shadow-lg transition-all flex items-center gap-2 border border-green-900"
                  >
                    <PlusCircle size={20} className="text-kp-gold" />
                    New Complaint
                  </button>
                </div>
              </div>

              {/* Stats Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {[
                  { title: "Total Tickets", value: realStats.total, icon: Activity, color: "text-blue-600", bg: "bg-blue-100" },
                  { title: "Pending", value: realStats.pending, icon: Clock, color: "text-yellow-600", bg: "bg-yellow-100" },
                  { title: "In Progress", value: realStats.inProgress, icon: Activity, color: "text-indigo-600", bg: "bg-indigo-100" },
                  { title: "Resolved", value: realStats.resolved, icon: CheckCircle, color: "text-green-600", bg: "bg-green-100" },
                ].map((stat, i) => (
                  <div key={i} className="glass-panel p-6 hover:scale-[1.02] transition-transform duration-300 border border-gray-200 bg-white">
                    <div className="flex justify-between items-start mb-4">
                      <div className={`p-3 rounded-lg ${stat.bg} ${stat.color}`}>
                        <stat.icon size={24} />
                      </div>
                      <span className="flex items-center text-green-700 font-bold text-[10px] bg-green-50 px-1.5 py-0.5 rounded border border-green-200">
                        {stat.value} <ArrowUpRight size={12} className="ml-0.5" />
                      </span>
                    </div>
                    <h3 className="text-gray-500 font-medium text-sm mb-1">{stat.title}</h3>
                    <p className="text-3xl font-extrabold text-gray-900 mb-2">{stat.value}</p>
                  </div>
                ))}
              </div>


              {/* Assigned Complaints List */}
              <div className="glass-panel p-6">
                <div className="flex justify-between items-center mb-6 border-b border-gray-100 pb-4">
                  <h3 className="text-xl font-bold text-kp-green">My Assigned Tickets</h3>
                  <div className="flex gap-2">
                    <button
                      onClick={() => setShowTicketsModal(true)}
                      className="px-3 py-1.5 text-xs font-bold text-blue-600 bg-blue-50 border border-blue-200 rounded-lg hover:bg-blue-100 transition-colors"
                    >
                      View All
                    </button>
                  </div>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="text-gray-500 border-b border-gray-200 bg-gray-50">
                      <tr>
                        <th className="pb-3 pl-4 py-3">ID</th>
                        <th className="pb-3 py-3">Customer</th>
                        <th className="pb-3 py-3">Priority</th>
                        <th className="pb-3 py-3">Status</th>
                        <th className="pb-3 py-3">Time</th>
                        <th className="pb-3 py-3">Action</th>
                      </tr>
                    </thead>
                    <tbody className="text-gray-700">
                      {assignedTickets.length === 0 ? (
                        <tr>
                          <td colSpan="6" className="py-4 text-center text-gray-400">No assigned tickets</td>
                        </tr>
                      ) : (
                        assignedTickets.map((ticket) => (
                          <tr key={ticket.id} className="border-b border-gray-100 hover:bg-gray-50 transition-colors">
                            <td className="py-4 pl-4 font-mono text-kp-green font-medium">{ticket.ticketNumber || ticket.id}</td>
                            <td className="py-4">{ticket.customerName || 'N/A'}</td>
                            <td className="py-4">
                              <span className={`px-2 py-1 rounded text-xs border ${ticket.priority === 'High' || ticket.priority === 'Critical' ? 'border-red-200 bg-red-50 text-red-700' :
                                ticket.priority === 'Medium' ? 'border-yellow-200 bg-yellow-50 text-yellow-700' :
                                  'border-gray-200 bg-gray-50 text-gray-600'
                                }`}>
                                {ticket.priority}
                              </span>
                            </td>
                            <td className="py-4">
                              <select
                                value={ticket.status}
                                onChange={(e) => handleStatusChange(ticket.id, e.target.value)}
                                className={`bg-white border border-gray-300 rounded px-2 py-1 text-xs focus:outline-none focus:border-kp-green ${getStatusColor(ticket.status)}`}
                              >
                                <option value="Open">Open</option>
                                <option value="InProgress">In Progress</option>
                                <option value="Pending">Pending</option>
                                <option value="Resolved">Resolved</option>
                                <option value="Closed">Closed</option>
                              </select>
                            </td>
                            <td className="py-4 text-gray-500">
                              {ticket.createdAt ? new Date(ticket.createdAt).toLocaleString() : 'N/A'}
                            </td>
                            <td className="py-4 flex gap-3">
                              <button
                                onClick={() => handleOpenTicketDetail(ticket.id)}
                                className="text-kp-green hover:underline font-bold transition-colors"
                              >
                                Open
                              </button>
                              <button
                                onClick={() => {
                                  setSelectedTicketForTransfer(ticket);
                                  setIsTransferModalOpen(true);
                                }}
                                className="text-blue-600 hover:text-blue-800 font-bold transition-colors flex items-center gap-1"
                              >
                                <ArrowRightCircle size={14} />
                                Transfer
                              </button>
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          ) : (
            <div className="flex gap-6 h-full">
              {/* Left Panel: Form & Info */}
              <div className="flex-1 overflow-y-auto">
                {/* Active Call Strip */}
                <div className="mb-6 bg-white p-4 rounded-xl shadow-sm border border-gray-200 flex justify-between items-center">
                  <div>
                    <h2 className="text-2xl font-bold mb-1 flex items-center gap-3 text-kp-gold">
                      <Phone className="animate-pulse" />
                      Active Call Session
                    </h2>
                    <div className="flex items-center gap-4 text-sm text-gray-600 ml-1">
                      <span className="flex items-center gap-1 font-medium"><User size={14} /> {caller?.name || 'Unknown User'}</span>
                      <span className="flex items-center gap-1 text-green-700 bg-green-50 px-2 py-0.5 rounded-full border border-green-200 text-xs"><Shield size={12} /> Verified Citizen</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="animate-pulse w-3 h-3 bg-red-500 rounded-full"></span>
                    <span className="text-red-600 font-mono font-bold">{formatDuration(callDuration)}</span>
                  </div>
                </div>

                {/* Complaint Form */}
                <div className="bg-white rounded-xl shadow-md border border-gray-200 p-6">
                  <h3 className="text-xl font-bold mb-4 text-kp-green">New Complaint Form</h3>
                  <TicketForm embedded={true} onSuccess={onTicketCreated} />
                </div>
              </div>

              {/* Right Panel: Call Actions */}
              <div className="w-72 bg-gray-50 border-l border-gray-200 p-6 flex flex-col gap-4">
                <h3 className="text-sm font-bold text-gray-900 uppercase tracking-wider mb-2">Call Controls</h3>

                <button
                  onClick={() => setCaller(null)}
                  className="w-full py-4 bg-red-600 hover:bg-red-700 text-white border border-red-700 rounded-xl font-bold shadow-md transition-all flex flex-col items-center gap-1"
                >
                  <Phone size={24} />
                  <span>End Session</span>
                </button>

                <div className="h-px bg-gray-200 my-2"></div>

                <div className="w-full text-center text-xs text-gray-400 mb-2">
                  Ticket creation is now handled by the form on the left.
                </div>

                <button
                  onClick={() => setIsTransferModalOpen(true)}
                  className="w-full py-3 bg-blue-600 hover:bg-blue-700 text-white border border-blue-700 rounded-lg font-bold shadow-md transition-all flex items-center justify-center gap-2"
                >
                  <ArrowRightCircle size={18} />
                  Transfer Call
                </button>
              </div>
            </div>
          )}
        </div>


      </div>

      {/* Transfer Modal */}
      <AnimatePresence>
        {isTransferModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-xl w-full max-w-lg p-6 relative shadow-2xl border-t-8 border-kp-green"
            >
              <button onClick={() => setIsTransferModalOpen(false)} className="absolute top-4 right-4 text-gray-400 hover:text-red-500 transition-colors">
                <X size={20} />
              </button>

              <h3 className="text-xl font-bold mb-6 flex items-center gap-2 text-kp-green">
                <ArrowRightCircle size={20} className="text-kp-gold" />
                Transfer Caller
              </h3>

              <div className="mb-6">
                <h4 className="text-sm font-bold text-gray-900 mb-3">Select Target Agent</h4>
                <div className="grid grid-cols-2 gap-3 max-h-48 overflow-y-auto p-1">
                  {agents
                    .filter(a => a.status === 'active' && a.id !== user?.id) // Filter active agents excluding self
                    .map(agent => (
                      <div
                        key={agent.id}
                        onClick={() => setSelectedAgent(agent)}
                        className={`p-3 rounded-lg border cursor-pointer transition-all flex items-center gap-3 ${selectedAgent?.id === agent.id
                          ? 'bg-green-50 border-kp-green ring-1 ring-kp-green'
                          : 'bg-white border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                          }`}
                      >
                        <div className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center text-xs font-bold text-gray-600">
                          {agent.avatar}
                        </div>
                        <div>
                          <p className={`text-sm font-bold ${selectedAgent?.id === agent.id ? 'text-kp-green' : 'text-gray-800'}`}>
                            {agent.name}
                          </p>
                          <p className="text-[10px] text-gray-500">{agent.dept}</p>
                        </div>
                      </div>
                    ))}
                </div>
              </div>

              {/* Select Ticket to Transfer */}
              <div className="mb-6">
                <h4 className="text-sm font-bold text-gray-900 mb-3">Select Ticket</h4>
                <select
                  className="w-full bg-gray-50 border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:border-kp-green"
                  value={selectedTicketForTransfer?.id || ''}
                  onChange={(e) => {
                    const ticket = assignedTickets.find(t => t.id.toString() === e.target.value);
                    setSelectedTicketForTransfer(ticket);
                  }}
                >
                  <option value="">-- Select Active Ticket --</option>
                  {assignedTickets.filter(t => t.status !== 'Resolved' && t.status !== 'Closed').map(t => (
                    <option key={t.id} value={t.id}>#{t.ticketNumber || t.id} - {t.customerName}</option>
                  ))}
                </select>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  onClick={() => setIsTransferModalOpen(false)}
                  className="flex-1 py-2 text-gray-600 hover:bg-gray-100 rounded-lg font-bold transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleTransfer}
                  disabled={!selectedAgent || !selectedTicketForTransfer}
                  className="flex-1 py-2 bg-kp-green hover:bg-green-800 text-white rounded-lg font-bold shadow-md transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Transfer Now
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Ticket Details Modal */}
      <AnimatePresence>
        {showTicketDetailModal && selectedTicket && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-xl w-full max-w-2xl max-h-[85vh] overflow-hidden shadow-2xl flex flex-col"
            >
              <div className="p-6 border-b border-gray-100 flex justify-between items-start bg-gray-50">
                <div>
                  <div className="flex items-center gap-3 mb-2">
                    <span className="bg-kp-green text-white px-2 py-0.5 text-xs font-mono rounded">
                      #{selectedTicket.ticketNumber || selectedTicket.id}
                    </span>
                    <span className={`px-2 py-0.5 text-xs font-bold rounded border ${selectedTicket.priority === 'High' ? 'bg-red-50 text-red-700 border-red-200' : 'bg-blue-50 text-blue-700 border-blue-200'}`}>
                      {selectedTicket.priority}
                    </span>
                  </div>
                  <h3 className="text-xl font-bold text-gray-900">{selectedTicket.title}</h3>
                </div>
                <button
                  onClick={() => setShowTicketDetailModal(false)}
                  className="p-2 hover:bg-gray-200 rounded-full transition-colors text-gray-500"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="p-6 overflow-y-auto space-y-6 flex-1">
                {/* Customer Info */}
                <div className="flex gap-4 p-4 bg-blue-50 rounded-lg border border-blue-100">
                  <div className="w-10 h-10 rounded-full bg-blue-200 flex items-center justify-center text-blue-700">
                    <User size={20} />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-gray-900">{selectedTicket.customerName}</p>
                    <p className="text-xs text-gray-500 flex items-center gap-2">
                      <Phone size={12} /> {selectedTicket.customerPhone || 'N/A'}
                    </p>
                  </div>
                </div>

                {/* Description */}
                <div>
                  <h4 className="text-sm font-bold text-gray-900 mb-2 flex items-center gap-2">
                    <FileText size={16} className="text-gray-500" />
                    Description
                  </h4>
                  <p className="text-sm text-gray-700 leading-relaxed bg-gray-50 p-4 rounded-lg border border-gray-100">
                    {selectedTicket.description}
                  </p>
                </div>

                {/* Resolution Notes (if any) */}
                {selectedTicket.resolutionNotes && (
                  <div>
                    <h4 className="text-sm font-bold text-green-700 mb-2 flex items-center gap-2">
                      <CheckCircle size={16} />
                      Resolution
                    </h4>
                    <p className="text-sm text-gray-700 leading-relaxed bg-green-50 p-4 rounded-lg border border-green-100">
                      {selectedTicket.resolutionNotes}
                    </p>
                  </div>
                )}

                {/* Timeline Mock */}
                <div className="border-t border-gray-100 pt-6">
                  <h4 className="text-sm font-bold text-gray-900 mb-4">Activity Log</h4>
                  <div className="space-y-4">
                    <div className="flex gap-3">
                      <div className="mt-1">
                        <div className="w-2 h-2 rounded-full bg-kp-green"></div>
                        <div className="w-px h-full bg-gray-200 mx-auto mt-1"></div>
                      </div>
                      <div>
                        <p className="text-xs font-bold text-gray-900">Ticket Created</p>
                        <p className="text-[10px] text-gray-500">{new Date(selectedTicket.createdAt).toLocaleString()}</p>
                      </div>
                    </div>
                    {/* Add more history items here if available */}
                  </div>
                </div>
              </div>

              <div className="p-4 border-t border-gray-100 bg-gray-50 flex justify-end gap-3">
                {selectedTicket.status !== 'Resolved' && selectedTicket.status !== 'Closed' && (
                  <button
                    onClick={() => handleResolveTicket(selectedTicket.id, 'Resolved by agent')}
                    className="px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg font-bold text-sm shadow-sm transition-all flex items-center gap-2"
                  >
                    <CheckCircle size={16} />
                    Mark Resolved
                  </button>
                )}
                {selectedTicket.status === 'Resolved' && (
                  <button
                    onClick={() => handleCloseTicket(selectedTicket.id, 'Closed by agent')}
                    className="px-4 py-2 bg-gray-800 hover:bg-gray-900 text-white rounded-lg font-bold text-sm shadow-sm transition-all"
                  >
                    Close Ticket
                  </button>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Track Ticket Modal */}
      <AnimatePresence>
        {showTrackModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-xl w-full max-w-md p-6 relative shadow-2xl"
            >
              <button onClick={() => { setShowTrackModal(false); setTrackedTicket(null); setTrackTicketId(''); }} className="absolute top-4 right-4 text-gray-400 hover:text-red-500 transition-colors">
                <X size={20} />
              </button>

              <h3 className="text-xl font-bold mb-4 text-kp-green flex items-center gap-2">
                <Search size={22} className="text-kp-gold" />
                Track Ticket Status
              </h3>

              <div className="flex gap-2 mb-6">
                <input
                  type="text"
                  value={trackTicketId}
                  onChange={(e) => setTrackTicketId(e.target.value)}
                  placeholder="Enter Ticket ID (e.g. TKT-2024-001)"
                  className="flex-1 bg-gray-50 border border-gray-300 rounded-lg px-4 py-2 text-sm focus:outline-none focus:border-kp-green font-mono uppercase"
                />
                <button
                  onClick={handleTrackTicket}
                  className="bg-kp-green hover:bg-green-800 text-white px-4 py-2 rounded-lg font-bold transition-colors"
                >
                  Search
                </button>
              </div>

              {trackedTicket && (
                <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                  <div className="flex justify-between items-start mb-2">
                    <span className="font-mono font-bold text-kp-green">#{trackedTicket.ticketNumber || trackedTicket.id}</span>
                    <span className={`px-2 py-0.5 text-[10px] font-bold rounded border ${trackedTicket.status === 'Resolved' ? 'bg-green-100 text-green-700 border-green-200' :
                      trackedTicket.status === 'Open' ? 'bg-blue-100 text-blue-700 border-blue-200' : 'bg-gray-100 text-gray-600 border-gray-200'
                      }`}>
                      {trackedTicket.status}
                    </span>
                  </div>
                  <h4 className="font-bold text-gray-800 mb-1">{trackedTicket.title}</h4>
                  <p className="text-xs text-gray-500 mb-2">Customer: {trackedTicket.customerName}</p>
                  <p className="text-xs text-gray-600 bg-white p-2 rounded border border-gray-100">
                    {trackedTicket.description}
                  </p>
                  {trackedTicket.resolutionNotes && (
                    <div className="mt-2 pt-2 border-t border-gray-200">
                      <p className="text-[10px] font-bold text-green-700">Resolution:</p>
                      <p className="text-xs text-gray-600">{trackedTicket.resolutionNotes}</p>
                    </div>
                  )}
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

    </div>
  );
};

export default AgentWorkspace;
// Verified build integrity
