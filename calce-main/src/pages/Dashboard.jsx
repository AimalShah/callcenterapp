import React, { useState, useEffect } from 'react';
import { Activity, Users, ArrowUpRight, AlertTriangle, Clock, CheckCircle, Bell, X, Send, Printer, PlusCircle, Trash2, AlertCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar } from 'recharts';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import { useApp } from '../context/AppContext';
import apiClient from '../services/api';
import TicketForm from '../components/TicketForm';


export default function Dashboard() {
  const navigate = useNavigate();
  const { tickets, agents, loadTickets, loadAgents } = useApp();
  const [loading, setLoading] = useState(true);

  // Notification System State
  const [showNotifications, setShowNotifications] = useState(false);
  const [notifications, setNotifications] = useState([
    { id: 1, sender: 'Agent A', message: 'Requesting approval for Ticket #4421 transfer.', time: '5 mins ago', isRead: false },
    { id: 2, sender: 'System', message: 'Server load peaking at 92%.', time: '30 mins ago', isRead: false },
    { id: 3, sender: 'Agent B', message: 'Shift swap request for tomorrow.', time: '2 hours ago', isRead: true },
  ]);
  const [replyModal, setReplyModal] = useState({ open: false, message: null });
  const [replyText, setReplyText] = useState('');
  const [showAlertsModal, setShowAlertsModal] = useState(false);
  const [showNewTicketModal, setShowNewTicketModal] = useState(false);
  const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);
  const [selectedTicketForAssign, setSelectedTicketForAssign] = useState(null);
  const [selectedAgent, setSelectedAgent] = useState(null);

  // Delete Ticket State
  const [isDeleteTicketModalOpen, setIsDeleteTicketModalOpen] = useState(false);
  const [ticketToDelete, setTicketToDelete] = useState(null);

  const handleAssignTicket = async () => {
    if (!selectedAgent || !selectedTicketForAssign) return;
    try {
      await apiClient.assignTicket(selectedTicketForAssign.id, selectedAgent.id);
      toast.success('Ticket assigned successfully');
      setIsAssignModalOpen(false);
      loadTickets(); // Reload to get fresh assignment data
    } catch (error) {
      toast.error('Failed to assign ticket');
    }
  };

  const handleDeleteTicket = async () => {
    if (!ticketToDelete) return;
    try {
      await apiClient.deleteTicket(ticketToDelete.id);
      toast.success(`Ticket #${ticketToDelete.ticketNumber} deleted`);
      setIsDeleteTicketModalOpen(false);
      loadTickets();
    } catch (error) {
      toast.error('Failed to delete ticket');
    }
  };

  // Load data on mount and poll for real-time updates
  useEffect(() => {
    const fetchData = async () => {
      try {
        await Promise.all([loadTickets(), loadAgents()]);
      } catch (error) {
        console.error('Error loading dashboard data:', error);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
    const intervalId = setInterval(fetchData, 30000);
    return () => clearInterval(intervalId);
  }, []);

  const handleReply = () => {
    toast.success(`Reply sent to ${replyModal.message.sender}`);
    setReplyModal({ open: false, message: null });
    setReplyText('');
  };

  // Derive Agent Performance directly from tickets and agents state
  const realAgentPerformance = React.useMemo(() => {
    return agents.map(agent => {
      const agentTickets = tickets.filter(t => t.assignedToAgentId === agent.id);
      return {
        agentId: agent.id,
        agentName: agent.name,
        totalAssignedTickets: agentTickets.length,
        resolvedTickets: agentTickets.filter(t => t.status === 'Resolved' || t.status === 'Closed').length,
        openTickets: agentTickets.filter(t => t.status !== 'Resolved' && t.status !== 'Closed').length
      };
    }).sort((a, b) => b.resolvedTickets - a.resolvedTickets);
  }, [agents, tickets]);

  // Process real-time chart data from tickets
  const chartData = React.useMemo(() => {
    const slots = [];
    const now = new Date();

    // Create 24 hourly slots for the last 24 hours
    for (let i = 23; i >= 0; i--) {
      const slotTime = new Date(now.getTime() - i * 60 * 60 * 1000);
      slotTime.setMinutes(0, 0, 0); // Start of the hour

      slots.push({
        name: slotTime.getHours() + ':00',
        timestamp: slotTime.getTime(),
        calls: 0,
        resolved: 0
      });
    }

    tickets.forEach(t => {
      if (!t.createdAt) return;
      const tDate = new Date(t.createdAt);
      if (isNaN(tDate.getTime())) return; // Avoid invalid dates

      const tTime = tDate.getTime();

      // Find the appropriate slot for this ticket
      const slot = slots.find(s => {
        const slotStart = s.timestamp;
        const slotEnd = s.timestamp + 60 * 60 * 1000;
        return tTime >= slotStart && tTime < slotEnd;
      });

      if (slot) {
        slot.calls++;
        if (t.status === 'Resolved' || t.status === 'Closed') {
          slot.resolved++;
        }
      }
    });

    // Optional: Log if any slots have non-zero calls
    return slots;
  }, [tickets]);

  // Calculate detailed stats
  const stats = {
    totalCalls: tickets.length,
    pending: tickets.filter(t => t.status === 'Pending' || t.status === 'Open').length,
    inProgress: tickets.filter(t => t.status === 'InProgress').length,
    resolved: tickets.filter(t => t.status === 'Resolved' || t.status === 'Closed').length,
    agentsOnline: agents.filter(a => a.status === 'active').length,
    pendingHigh: tickets.filter(t => (t.status === 'Pending' || t.status === 'Open') && (t.priority === 'High' || t.priority === 'Critical')).length,
    pendingLow: tickets.filter(t => (t.status === 'Pending' || t.status === 'Open') && (t.priority === 'Low' || t.priority === 'Medium')).length,
    inProgressHigh: tickets.filter(t => (t.status === 'InProgress') && (t.priority === 'High' || t.priority === 'Critical')).length,
    inProgressLow: tickets.filter(t => (t.status === 'InProgress') && (t.priority === 'Low' || t.priority === 'Medium')).length,
  };

  // Get high priority tickets for Alerts
  const highPriorityTickets = tickets
    .filter(t => (t.priority === 'High' || t.priority === 'Critical') && t.status !== 'Resolved' && t.status !== 'Closed')
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .slice(0, 5);

  // Get active complaints for table
  const activeComplaints = tickets
    .filter(t => t.status !== 'Closed' && t.status !== 'Resolved')
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
    .slice(0, 5);

  return (
    <div className="flex-1 bg-gray-50 overflow-y-auto h-screen">
      {/* Solid Green Header */}
      <header className="bg-kp-green text-white px-8 py-6 shadow-md mb-8">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold mb-1">Admin Dashboard</h1>
            <p className="text-green-100 opacity-90">Real-time overview of KP E-Services operations.</p>
          </div>

          <div className="flex items-center gap-4">
            <div className="bg-green-700/50 p-2 rounded-lg flex items-center gap-2 border border-green-600">
              <div className="w-2 h-2 rounded-full bg-green-400 animate-pulse"></div>
              <span className="text-xs font-bold uppercase tracking-wider">System Online</span>
            </div>
            <button
              onClick={() => window.print()}
              className="px-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded-lg text-sm font-bold flex items-center gap-2 border border-white/10 transition-all"
            >
              <Printer size={16} />
              Print Report
            </button>
            <button
              onClick={() => setShowNewTicketModal(true)}
              className="px-4 py-2 bg-kp-gold hover:bg-yellow-500 text-white rounded-lg text-sm font-bold flex items-center gap-2 border border-yellow-600 transition-all shadow-sm"
            >
              <PlusCircle size={16} />
              New Ticket
            </button>
            <div className="relative">
              <button
                onClick={() => setShowNotifications(!showNotifications)}
                className="p-2 bg-white/10 hover:bg-white/20 rounded-lg transition-colors relative"
              >
                <Bell size={20} />
                {notifications.some(n => !n.isRead) && (
                  <div className="w-2.5 h-2.5 bg-kp-gold rounded-full absolute top-1 right-1 border-2 border-kp-green"></div>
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
              onClick={() => { navigate('/'); }}
              className="p-2 text-white/80 hover:text-red-400 hover:bg-white/10 rounded-lg transition-colors flex items-center gap-2"
            >
              <div className="w-10 h-10 rounded-full bg-white text-kp-green flex items-center justify-center font-bold shadow-sm">
                A
              </div>
            </button>
          </div>
        </div>
      </header>

      <div className="px-8 pb-8">
        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-6 mb-8">
          {[
            { title: "Total Calls", value: stats.totalCalls.toString(), trend: "Live", icon: Activity, color: "text-blue-600", bg: "bg-blue-100" },
            { title: "Pending", value: stats.pending.toString(), trend: "Active", icon: Clock, color: "text-yellow-600", bg: "bg-yellow-100" },
            { title: "In Progress", value: stats.inProgress.toString(), trend: "Working", icon: Activity, color: "text-indigo-600", bg: "bg-indigo-100" },
            { title: "Resolved", value: stats.resolved.toString(), trend: "Done", icon: CheckCircle, color: "text-green-600", bg: "bg-green-100" },
            { title: "Agents Online", value: stats.agentsOnline.toString(), trend: "Now", icon: Users, color: "text-purple-600", bg: "bg-purple-100" }
          ].map((stat, i) => (
            <div key={i} className="glass-panel p-6 hover:scale-[1.02] transition-transform duration-300 border border-gray-200 bg-white">
              <div className="flex justify-between items-start mb-4">
                <div className={`p-3 rounded-lg ${stat.bg} ${stat.color}`}>
                  <stat.icon size={24} />
                </div>
                <span className="flex items-center text-green-700 font-bold text-[10px] bg-green-50 px-1.5 py-0.5 rounded border border-green-200">
                  {stat.trend} <ArrowUpRight size={12} className="ml-0.5" />
                </span>
              </div>
              <h3 className="text-gray-500 font-medium text-sm mb-1">{stat.title}</h3>
              <p className="text-3xl font-extrabold text-gray-900 mb-2">{stat.value}</p>

              {stat.title === 'Total Calls' && (
                <div className="flex gap-2">
                  <div className="text-center px-2 py-1 rounded border min-w-[60px] bg-blue-50 border-blue-100">
                    <p className="text-[10px] font-bold uppercase text-blue-500">Active</p>
                    <p className="text-sm font-extrabold text-blue-700">{stats.pending + stats.inProgress}</p>
                  </div>
                  <div className="text-center px-2 py-1 rounded border min-w-[60px] bg-green-50 border-green-100">
                    <p className="text-[10px] font-bold uppercase text-green-500">Cmplt</p>
                    <p className="text-sm font-extrabold text-green-700">{stats.resolved}</p>
                  </div>
                </div>
              )}

              {(stat.title === 'Pending' || stat.title === 'In Progress') && (
                <div className="flex gap-2">
                  <div className={`text-center px-2 py-1 rounded border min-w-[60px] ${stat.title === 'Pending' ? 'bg-red-50 border-red-100' : 'bg-indigo-50 border-indigo-100'}`}>
                    <p className={`text-[10px] font-bold uppercase ${stat.title === 'Pending' ? 'text-red-500' : 'text-indigo-500'}`}>High</p>
                    <p className={`text-sm font-extrabold ${stat.title === 'Pending' ? 'text-red-700' : 'text-indigo-700'}`}>
                      {stat.title === 'Pending' ? stats.pendingHigh : stats.inProgressHigh}
                    </p>
                  </div>
                  <div className={`text-center px-2 py-1 rounded border min-w-[60px] ${stat.title === 'Pending' ? 'bg-orange-50 border-orange-100' : 'bg-blue-50 border-blue-100'}`}>
                    <p className={`text-[10px] font-bold uppercase ${stat.title === 'Pending' ? 'text-orange-500' : 'text-blue-500'}`}>Low</p>
                    <p className={`text-sm font-extrabold ${stat.title === 'Pending' ? 'text-orange-700' : 'text-blue-700'}`}>
                      {stat.title === 'Pending' ? stats.pendingLow : stats.inProgressLow}
                    </p>
                  </div>
                </div>
              )}

              {stat.title === 'Agents Online' && (
                <div className="flex items-center gap-2 mt-2 flex-wrap">
                  {agents.filter(a => a.status === 'active').slice(0, 3).map(agent => (
                    <div key={agent.id} className="relative group cursor-pointer" title={`${agent.name}: Online`}>
                      <div className="w-8 h-8 rounded-full bg-blue-100 border border-blue-200 flex items-center justify-center text-xs font-bold text-blue-700">
                        {agent.name.charAt(0)}
                      </div>
                      <div className="absolute -bottom-1 -right-1 w-3 h-3 bg-green-500 border-2 border-white rounded-full"></div>
                    </div>
                  ))}
                  {agents.filter(a => a.status === 'active').length === 0 && <span className="text-xs text-gray-400">No active agents</span>}
                </div>
              )}

              {stat.title === 'Resolved' && (
                <div className="flex gap-2 mt-2">
                  {realAgentPerformance.slice(0, 3).map((agent, idx) => (
                    <div key={agent.agentId || idx} className="text-center px-2 py-1 bg-green-50 rounded border border-green-100">
                      <p className="text-[10px] text-gray-500 font-bold uppercase">{agent.agentName?.split(' ')[0] || 'Agt'}</p>
                      <p className="text-sm font-extrabold text-green-700">{agent.resolvedTickets}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Live Ticket Trends Chart */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
          <div className="lg:col-span-2 glass-panel p-6 border border-gray-200 bg-white">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-semibold flex items-center gap-2 text-gray-900">
                <Activity className="text-kp-gold" />
                Call Volume Trends (Last 6 Hours)
              </h3>
            </div>
            <div className="h-[250px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={chartData}>
                  <defs>
                    <linearGradient id="colorCalls" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#4F46E5" stopOpacity={0.8} />
                      <stop offset="95%" stopColor="#4F46E5" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="colorResolved" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#10B981" stopOpacity={0.8} />
                      <stop offset="95%" stopColor="#10B981" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#E5E7EB" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#6B7280' }} />
                  <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: '#6B7280' }} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#fff', borderRadius: '8px', border: '1px solid #E5E7EB', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)' }}
                    itemStyle={{ fontSize: '12px', fontWeight: 'bold' }}
                  />
                  <Area type="monotone" dataKey="calls" stroke="#4F46E5" strokeWidth={3} fillOpacity={1} fill="url(#colorCalls)" name="Incoming Calls" />
                  <Area type="monotone" dataKey="resolved" stroke="#10B981" strokeWidth={3} fillOpacity={1} fill="url(#colorResolved)" name="Resolved" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* High Priority Alerts Panel */}
          <div className="glass-panel p-6 hover:scale-[1.01] transition-transform duration-300 border border-gray-200 bg-white">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-semibold flex items-center gap-2 text-gray-900">
                <AlertTriangle className="text-red-500 animate-pulse" />
                High Priority Alerts
              </h3>
              <button
                onClick={() => setShowAlertsModal(true)}
                className="text-xs text-blue-600 hover:underline"
              >
                View All
              </button>
            </div>

            <div className="space-y-4">
              {highPriorityTickets.length === 0 ? (
                <div className="p-4 text-center text-gray-400 text-sm">No high priority alerts</div>
              ) : (
                highPriorityTickets.map((ticket, i) => (
                  <div key={ticket.id || i} className="flex items-center justify-between p-4 rounded-lg bg-red-50 border border-red-200 hover:bg-red-100 transition-colors">
                    <div className="flex items-center gap-4">
                      <div className="w-2 h-2 rounded-full bg-red-600 shadow-sm animate-pulse"></div>
                      <div>
                        <p className="font-bold text-gray-900">{ticket.title || ticket.description?.substring(0, 50)}</p>
                        <p className="text-xs text-red-600 font-medium">{ticket.ticketNumber || ticket.id}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="text-xs font-bold text-red-700 border border-red-200 px-2 py-1 rounded bg-white mb-1 inline-block">{ticket.priority}</span>
                      <p className="text-xs text-gray-500">{new Date(ticket.createdAt).toLocaleString()}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* Active Complaints Section */}
        <div className="glass-panel p-6 mb-8 border border-gray-200 bg-white">
          <h3 className="text-xl font-semibold mb-6 flex items-center gap-2 text-kp-green">
            <AlertTriangle className="text-red-500" size={20} />
            Active Complaints Overview
          </h3>
          <div className="w-full overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-gray-900 font-medium border-b border-gray-200 bg-gray-50">
                <tr>
                  <th className="pb-3 pl-4 py-3">Complaint ID</th>
                  <th className="pb-3 py-3">Customer</th>
                  <th className="pb-3 py-3">Status</th>
                  <th className="pb-3 py-3">Assigned To</th>
                  <th className="pb-3 py-3">Action</th>
                </tr>
              </thead>
              <tbody className="text-gray-900">
                {activeComplaints.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="py-4 text-center text-gray-400">No active complaints</td>
                  </tr>
                ) : (
                  activeComplaints.map((ticket) => (
                    <tr key={ticket.id} className="border-b border-gray-100 hover:bg-gray-50 transition-colors">
                      <td className="py-4 pl-4 font-medium">{ticket.ticketNumber || ticket.id}</td>
                      <td className="py-4">{ticket.customerName || 'N/A'}</td>
                      <td className="py-4">
                        <span className={`px-2 py-1 rounded text-xs font-bold border ${ticket.status === 'InProgress' ? 'bg-yellow-50 text-yellow-600 border-yellow-200' :
                          ticket.status === 'Pending' ? 'bg-red-50 text-red-600 border-red-200' :
                            ticket.status === 'Open' ? 'bg-blue-50 text-blue-600 border-blue-200' :
                              'bg-gray-50 text-gray-600 border-gray-200'
                          }`}>
                          {ticket.status}
                        </span>
                      </td>
                      <td className="py-4 flex items-center gap-2">
                        {ticket.assignedToAgentName ? (
                          <>
                            <div className="w-6 h-6 rounded-full bg-gray-100 flex items-center justify-center text-[10px] font-bold text-kp-green border border-gray-200">
                              {ticket.assignedToAgentName.charAt(0)}
                            </div>
                            <span className="text-sm text-gray-700">{ticket.assignedToAgentName}</span>
                          </>
                        ) : (
                          <span className="text-sm text-gray-400 italic">Unassigned</span>
                        )}
                      </td>
                      <td className="py-4">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => {
                              setSelectedTicketForAssign(ticket);
                              setIsAssignModalOpen(true);
                            }}
                            className="text-xs font-bold text-blue-600 hover:text-white hover:bg-blue-600 border border-blue-200 bg-blue-50 px-3 py-1.5 rounded-lg transition-all shadow-sm"
                          >
                            {ticket.assignedToAgentName ? 'Transfer' : 'Assign'}
                          </button>
                          <button
                            onClick={() => {
                              setTicketToDelete(ticket);
                              setIsDeleteTicketModalOpen(true);
                            }}
                            className="text-xs font-bold text-red-500 hover:text-white hover:bg-red-500 border border-red-200 bg-red-50 px-2 py-1.5 rounded-lg transition-all shadow-sm"
                            title="Delete Ticket"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Agent Performance Section (Today) */}
        <div className="glass-panel p-6 mb-8 border border-gray-200 bg-white">
          <h3 className="text-xl font-semibold mb-6 flex items-center gap-2 text-kp-green">
            <Users className="text-kp-gold" size={20} />
            Agent Performance (Today)
          </h3>
          <div className="w-full overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="text-gray-500 border-b border-gray-200 bg-gray-50">
                <tr>
                  <th className="pb-3 pl-4 py-3">Agent</th>
                  <th className="pb-3 text-center py-3">Calls Attended</th>
                  <th className="pb-3 text-center py-3">Solved</th>
                  <th className="pb-3 text-center py-3">Pending</th>
                  <th className="pb-3 text-center py-3">Efficiency</th>
                </tr>
              </thead>
              <tbody className="text-gray-700">
                {realAgentPerformance.length === 0 ? (
                  <tr>
                    <td colSpan="5" className="py-4 text-center text-gray-400">No performance data available</td>
                  </tr>
                ) : (
                  realAgentPerformance.map((agent, i) => {
                    const efficiency = agent.totalAssignedTickets > 0
                      ? Math.round((agent.resolvedTickets / agent.totalAssignedTickets) * 100)
                      : 0;
                    return (
                      <tr key={agent.agentId || i} className="border-b border-gray-100 hover:bg-gray-50 transition-colors group">
                        <td className="py-4 pl-4 flex items-center gap-3">
                          <div className="relative">
                            <div className="w-8 h-8 rounded-full bg-gray-200 flex items-center justify-center font-bold text-xs text-kp-green border border-gray-300">
                              {agent.agentName ? agent.agentName.split(' ').map(n => n[0]).join('') : 'A'}
                            </div>
                            <div className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full border border-white bg-green-500"></div>
                          </div>
                          <span className="font-medium text-gray-800">{agent.agentName || 'Agent'}</span>
                        </td>
                        <td className="py-4 text-center font-mono text-lg text-kp-green">{agent.totalAssignedTickets || 0}</td>
                        <td className="py-4 text-center text-green-600 font-bold">{agent.resolvedTickets || 0}</td>
                        <td className="py-4 text-center text-yellow-600 font-bold">{agent.openTickets || 0}</td>
                        <td className="py-4 text-center">
                          <span className={`px-2 py-1 rounded text-xs font-bold ${efficiency >= 90 ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'}`}>
                            {efficiency}%
                          </span>
                        </td>
                      </tr>
                    );
                  }))}
              </tbody>
            </table>
          </div>
        </div>




        {/* Alerts Modal */}
        <AnimatePresence>
          {showAlertsModal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
              <motion.div
                initial={{ scale: 0.95, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.95, opacity: 0 }}
                className="bg-white rounded-xl w-full max-w-4xl max-h-[80vh] overflow-hidden shadow-2xl border border-gray-200 flex flex-col"
              >
                <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-red-50">
                  <div>
                    <h3 className="text-xl font-bold text-red-700 flex items-center gap-2">
                      <AlertTriangle className="animate-pulse" />
                      High Priority Alerts Log
                    </h3>
                    <p className="text-sm text-red-600/80">Detailed view of all critical system events and escalations.</p>
                  </div>
                  <button
                    onClick={() => setShowAlertsModal(false)}
                    className="p-2 hover:bg-red-100 text-red-500 rounded-full transition-colors"
                  >
                    <X size={20} />
                  </button>
                </div>

                <div className="p-6 overflow-y-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b-2 border-gray-100 text-gray-500 text-xs uppercase tracking-wider">
                        <th className="p-3">Alert ID</th>
                        <th className="p-3">Severity</th>
                        <th className="p-3">Issue</th>
                        <th className="p-3">Complainant / Source</th>
                        <th className="p-3">Details</th>
                        <th className="p-3">Time</th>
                      </tr>
                    </thead>
                    <tbody className="text-sm text-gray-700 divide-y divide-gray-50">
                      {highPriorityTickets.length === 0 ? (
                        <tr>
                          <td colSpan="6" className="p-4 text-center text-gray-400">No high priority alerts</td>
                        </tr>
                      ) : (
                        highPriorityTickets.map((ticket, i) => (
                          <tr key={ticket.id || i} className="hover:bg-red-50/30 transition-colors">
                            <td className="p-3 font-mono font-bold text-gray-500">{ticket.ticketNumber || ticket.id}</td>
                            <td className="p-3">
                              <span className={`px-2 py-1 rounded text-[10px] font-bold border ${ticket.priority === 'Critical' ? 'bg-red-100 text-red-700 border-red-200' : 'bg-orange-100 text-orange-700 border-orange-200'}`}>
                                {ticket.priority.toUpperCase()}
                              </span>
                            </td>
                            <td className="p-3 font-medium">{ticket.title || 'High Priority Ticket'}</td>
                            <td className="p-3 text-gray-600">{ticket.customerName || 'Unknown Customer'}</td>
                            <td className="p-3 text-gray-500 min-w-[200px]">{ticket.description?.substring(0, 50)}...</td>
                            <td className="p-3 text-gray-400 whitespace-nowrap">{new Date(ticket.createdAt).toLocaleString()}</td>
                          </tr>
                        )))}
                    </tbody>
                  </table>
                </div>

                <div className="p-4 bg-gray-50 border-t border-gray-100 flex justify-end">
                  <button
                    onClick={() => setShowAlertsModal(false)}
                    className="px-6 py-2 bg-gray-900 text-white rounded-lg font-bold hover:bg-gray-800 transition-all"
                  >
                    Close Log
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence >

        {/* Assign Modal */}
        < AnimatePresence >
          {isAssignModalOpen && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
              <motion.div
                initial={{ scale: 0.95, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.95, opacity: 0 }}
                className="bg-white rounded-xl w-full max-w-lg p-6 relative shadow-2xl border-t-8 border-kp-green"
              >
                <button onClick={() => setIsAssignModalOpen(false)} className="absolute top-4 right-4 text-gray-400 hover:text-red-500 transition-colors">
                  <X size={20} />
                </button>

                <h3 className="text-xl font-bold mb-6 flex items-center gap-2 text-kp-green">
                  <Users size={20} className="text-kp-gold" />
                  Assign Ticket #{selectedTicketForAssign?.ticketNumber || selectedTicketForAssign?.id}
                </h3>

                <div className="mb-6">
                  <h4 className="text-sm font-bold text-gray-900 mb-3">Select Agent</h4>
                  <div className="grid grid-cols-1 gap-2 max-h-60 overflow-y-auto p-1">
                    {agents
                      .filter(a => a.status === 'active')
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
                            <p className="text-[10px] text-gray-500">{agent.dept} • {agent.performance?.totalCalls || 0} Assignments</p>
                          </div>
                        </div>
                      ))}
                  </div>
                </div>

                <div className="flex gap-3">
                  <button
                    onClick={() => setIsAssignModalOpen(false)}
                    className="flex-1 py-3 text-gray-600 hover:bg-gray-100 rounded-lg font-bold transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleAssignTicket}
                    disabled={!selectedAgent}
                    className="flex-1 py-3 bg-kp-green hover:bg-green-700 text-white rounded-lg font-bold shadow-md transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    Confirm Assignment
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* Delete Ticket Confirmation Modal */}
        <AnimatePresence>
          {isDeleteTicketModalOpen && (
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
                  <h3 className="text-xl font-bold text-gray-900 mb-2">Delete Ticket?</h3>
                  <p className="text-sm text-gray-500">
                    Are you sure you want to delete Ticket <span className="font-bold text-gray-800">#{ticketToDelete?.ticketNumber}</span>?
                    This action is permanent and cannot be undone.
                  </p>
                </div>

                <div className="flex gap-3">
                  <button
                    onClick={() => setIsDeleteTicketModalOpen(false)}
                    className="flex-1 py-3 text-gray-600 hover:bg-gray-100 rounded-lg font-bold transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleDeleteTicket}
                    className="flex-1 py-3 bg-red-600 hover:bg-red-700 text-white rounded-lg font-bold shadow-md transition-all"
                  >
                    Delete Permanently
                  </button>
                </div>
              </motion.div>
            </div>
          )}
        </AnimatePresence>

        {/* New Ticket Modal */}
        < AnimatePresence >
          {showNewTicketModal && (
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm">
              <motion.div
                initial={{ scale: 0.95, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.95, opacity: 0 }}
                className="bg-white rounded-xl w-full max-w-lg p-6 relative shadow-2xl border-t-8 border-kp-green"
              >
                <button onClick={() => setShowNewTicketModal(false)} className="absolute top-4 right-4 text-gray-400 hover:text-red-500 transition-colors">
                  <X size={20} />
                </button>

                <div className="mb-4">
                  <h3 className="text-xl font-bold text-kp-green flex items-center gap-2">
                    <PlusCircle size={20} className="text-kp-gold" />
                    Create New Ticket
                  </h3>
                  <p className="text-sm text-gray-500">Ticket will be created as Admin (unassigned).</p>
                </div>

                <TicketForm
                  embedded={true}
                  onSuccess={() => {
                    setShowNewTicketModal(false);
                    loadTickets(); // Reload tickets
                  }}
                />
              </motion.div>
            </div>
          )}
        </AnimatePresence >

        {/* Reply Modal */}
        < AnimatePresence >
          {
            replyModal.open && (
              <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-sm">
                <motion.div
                  initial={{ scale: 0.95, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={{ scale: 0.95, opacity: 0 }}
                  className="bg-white rounded-xl w-full max-w-md p-6 shadow-2xl border-t-4 border-kp-green"
                >
                  <div className="flex justify-between items-center mb-4">
                    <h3 className="text-lg font-bold text-gray-800 flex items-center gap-2">
                      <Send size={18} className="text-kp-green" />
                      Reply to {replyModal.message?.sender}
                    </h3>
                    <button onClick={() => setReplyModal({ open: false, message: null })} className="text-gray-400 hover:text-red-500">
                      <X size={20} />
                    </button>
                  </div>

                  <div className="bg-gray-50 p-3 rounded-lg border border-gray-100 mb-4">
                    <p className="text-xs text-gray-500 font-bold mb-1">Original Message:</p>
                    <p className="text-sm text-gray-700 italic">"{replyModal.message?.message}"</p>
                  </div>

                  <textarea
                    className="w-full text-sm text-gray-900 border border-gray-300 rounded-lg p-3 focus:outline-none focus:border-kp-green focus:ring-1 focus:ring-kp-green min-h-[100px] mb-4"
                    placeholder="Type your reply here..."
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                  />

                  <div className="flex justify-end gap-2">
                    <button
                      onClick={() => setReplyModal({ open: false, message: null })}
                      className="px-4 py-2 text-gray-600 text-sm font-medium hover:bg-gray-100 rounded-lg"
                    >
                      Cancel
                    </button>
                    <button
                      onClick={handleReply}
                      className="px-4 py-2 bg-kp-green hover:bg-green-700 text-white text-sm font-bold rounded-lg shadow-md flex items-center gap-2"
                    >
                      <Send size={16} />
                      Send Reply
                    </button>
                  </div>
                </motion.div>
              </div>
            )
          }
        </AnimatePresence >
      </div>
    </div>
  );
}


