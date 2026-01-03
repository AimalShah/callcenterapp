import React, { useState, useEffect } from 'react';
import { Search, Filter, Trash2, UserPlus, AlertCircle, X, CheckCircle, Clock, AlertTriangle, ChevronRight, Hash } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import { useApp } from '../context/AppContext';
import apiClient from '../services/api';

export default function Tickets() {
    const { tickets, agents, loadTickets, loadAgents } = useApp();
    const [loading, setLoading] = useState(false);

    // Filter States
    const [searchTerm, setSearchTerm] = useState('');
    const [statusFilter, setStatusFilter] = useState('all');
    const [priorityFilter, setPriorityFilter] = useState('all');

    // Modal States
    const [isAssignModalOpen, setIsAssignModalOpen] = useState(false);
    const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
    const [selectedTicket, setSelectedTicket] = useState(null);
    const [selectedAgent, setSelectedAgent] = useState(null);

    useEffect(() => {
        loadTickets();
        loadAgents();
    }, []);

    // Filtered Tickets
    const filteredTickets = tickets.filter(ticket => {
        const matchesSearch =
            (ticket.ticketNumber?.toLowerCase()?.includes(searchTerm.toLowerCase())) ||
            (ticket.customerName?.toLowerCase()?.includes(searchTerm.toLowerCase())) ||
            (ticket.description?.toLowerCase()?.includes(searchTerm.toLowerCase()));

        const matchesStatus = statusFilter === 'all' || ticket.status === statusFilter;
        const matchesPriority = priorityFilter === 'all' || ticket.priority === priorityFilter;

        return matchesSearch && matchesStatus && matchesPriority;
    });

    const handleAssignTicket = async () => {
        if (!selectedAgent || !selectedTicket) return;
        setLoading(true);
        try {
            await apiClient.assignTicket(selectedTicket.id, selectedAgent.id);
            toast.success('Ticket assigned successfully');
            setIsAssignModalOpen(false);
            await loadTickets();
        } catch (error) {
            toast.error('Failed to assign ticket');
        } finally {
            setLoading(false);
        }
    };

    const handleDeleteTicket = async () => {
        if (!selectedTicket) return;
        setLoading(true);
        try {
            await apiClient.deleteTicket(selectedTicket.id);
            toast.success(`Ticket #${selectedTicket.ticketNumber} deleted`);
            setIsDeleteModalOpen(false);
            await loadTickets();
        } catch (error) {
            toast.error('Failed to delete ticket');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="p-8 bg-gray-50 h-full overflow-y-auto">
            {/* Header */}
            <div className="mb-8">
                <h2 className="text-3xl font-bold text-kp-green mb-2">Tickets Management</h2>
                <p className="text-gray-600">Comprehensively manage, assign, and track all support tickets.</p>
            </div>

            {/* Filters & Search */}
            <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-200 mb-8 flex flex-col md:flex-row gap-4 items-center justify-between">
                <div className="relative w-full md:w-96">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                    <input
                        type="text"
                        placeholder="Search by ID, customer, or issue..."
                        className="w-full pl-10 pr-4 py-2 bg-gray-50 border border-gray-200 rounded-lg focus:outline-none focus:border-kp-green transition-all text-sm"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                    />
                </div>

                <div className="flex flex-wrap gap-4 w-full md:w-auto">
                    <div className="flex items-center gap-2">
                        <Filter size={16} className="text-gray-400" />
                        <select
                            className="bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-kp-green"
                            value={statusFilter}
                            onChange={(e) => setStatusFilter(e.target.value)}
                        >
                            <option value="all">All Statuses</option>
                            <option value="Open">Open</option>
                            <option value="InProgress">In Progress</option>
                            <option value="Resolved">Resolved</option>
                            <option value="Closed">Closed</option>
                            <option value="Pending">Pending</option>
                        </select>
                    </div>

                    <select
                        className="bg-gray-50 border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-kp-green"
                        value={priorityFilter}
                        onChange={(e) => setPriorityFilter(e.target.value)}
                    >
                        <option value="all">All Priorities</option>
                        <option value="Critical">Critical</option>
                        <option value="High">High</option>
                        <option value="Medium">Medium</option>
                        <option value="Low">Low</option>
                    </select>
                </div>
            </div>

            {/* Tickets Table */}
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="bg-gray-50 border-b border-gray-100 text-xs uppercase text-gray-500 font-bold tracking-wider">
                                <th className="p-4">Ticket ID</th>
                                <th className="p-4">Customer</th>
                                <th className="p-4">Priority</th>
                                <th className="p-4">Status</th>
                                <th className="p-4">Assigned Agent</th>
                                <th className="p-4">Created</th>
                                <th className="p-4 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-50 text-sm">
                            {filteredTickets.length === 0 ? (
                                <tr>
                                    <td colSpan="7" className="p-8 text-center text-gray-400 italic">
                                        No tickets found matching your criteria.
                                    </td>
                                </tr>
                            ) : (
                                filteredTickets.map((ticket) => (
                                    <tr key={ticket.id} className="hover:bg-gray-50/50 transition-colors group">
                                        <td className="p-4">
                                            <div className="flex items-center gap-2">
                                                <Hash size={14} className="text-gray-300" />
                                                <span className="font-mono font-bold text-gray-700">{ticket.ticketNumber || ticket.id.substring(0, 8)}</span>
                                            </div>
                                        </td>
                                        <td className="p-4">
                                            <div>
                                                <p className="font-bold text-gray-900">{ticket.customerName || 'N/A'}</p>
                                                <p className="text-xs text-gray-500 truncate max-w-[200px]">{ticket.description}</p>
                                            </div>
                                        </td>
                                        <td className="p-4">
                                            <span className={`px-2 py-1 rounded-full text-[10px] font-bold border ${ticket.priority === 'Critical' ? 'bg-red-100 text-red-700 border-red-200' :
                                                    ticket.priority === 'High' ? 'bg-orange-100 text-orange-700 border-orange-200' :
                                                        ticket.priority === 'Medium' ? 'bg-yellow-100 text-yellow-700 border-yellow-200' :
                                                            'bg-blue-100 text-blue-700 border-blue-200'
                                                }`}>
                                                {ticket.priority?.toUpperCase()}
                                            </span>
                                        </td>
                                        <td className="p-4">
                                            <div className="flex items-center gap-1.5 font-bold">
                                                {ticket.status === 'Resolved' || ticket.status === 'Closed' ? (
                                                    <CheckCircle className="text-green-500" size={14} />
                                                ) : ticket.status === 'InProgress' ? (
                                                    <Activity className="text-yellow-500" size={14} />
                                                ) : (
                                                    <Clock className="text-blue-500" size={14} />
                                                )}
                                                <span className={`${ticket.status === 'InProgress' ? 'text-yellow-600' :
                                                        ticket.status === 'Resolved' || ticket.status === 'Closed' ? 'text-green-600' :
                                                            'text-blue-600'
                                                    }`}>{ticket.status}</span>
                                            </div>
                                        </td>
                                        <td className="p-4">
                                            {ticket.assignedToAgentName ? (
                                                <div className="flex items-center gap-2">
                                                    <div className="w-6 h-6 rounded-full bg-kp-green/10 flex items-center justify-center text-[10px] font-bold text-kp-green border border-kp-green/20">
                                                        {ticket.assignedToAgentName.charAt(0)}
                                                    </div>
                                                    <span className="text-gray-700 line-clamp-1">{ticket.assignedToAgentName}</span>
                                                </div>
                                            ) : (
                                                <span className="text-gray-400 italic">Unassigned</span>
                                            )}
                                        </td>
                                        <td className="p-4 text-gray-500">
                                            {new Date(ticket.createdAt).toLocaleDateString()}
                                        </td>
                                        <td className="p-4">
                                            <div className="flex items-center justify-end gap-2">
                                                <button
                                                    onClick={() => {
                                                        setSelectedTicket(ticket);
                                                        setIsAssignModalOpen(true);
                                                    }}
                                                    className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                                                    title="Assign Ticket"
                                                >
                                                    <UserPlus size={18} />
                                                </button>
                                                <button
                                                    onClick={() => {
                                                        setSelectedTicket(ticket);
                                                        setIsDeleteModalOpen(true);
                                                    }}
                                                    className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                                                    title="Delete Ticket"
                                                >
                                                    <Trash2 size={18} />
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

            {/* Assignment Modal */}
            <AnimatePresence>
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
                                <UserPlus size={20} className="text-kp-gold" />
                                Assign Ticket #{selectedTicket?.ticketNumber || selectedTicket?.id.substring(0, 8)}
                            </h3>

                            <div className="mb-6">
                                <label className="block text-sm font-bold text-gray-700 mb-3">Select Agent</label>
                                <div className="grid grid-cols-1 gap-2 max-h-[300px] overflow-y-auto p-1">
                                    {agents.filter(a => a.status === 'active').map((agent) => (
                                        <button
                                            key={agent.id}
                                            onClick={() => setSelectedAgent(agent)}
                                            className={`flex items-center justify-between p-3 rounded-lg border transition-all ${selectedAgent?.id === agent.id
                                                    ? 'border-kp-green bg-green-50 ring-2 ring-kp-green/20'
                                                    : 'border-gray-200 hover:border-kp-green hover:bg-gray-50'
                                                }`}
                                        >
                                            <div className="flex items-center gap-3">
                                                <div className="w-8 h-8 rounded-full bg-white border border-gray-200 flex items-center justify-center font-bold text-kp-green shadow-sm">
                                                    {agent.avatar || agent.name.charAt(0)}
                                                </div>
                                                <div className="text-left">
                                                    <p className="font-bold text-gray-900 text-sm">{agent.name}</p>
                                                    <p className="text-[10px] text-gray-500 uppercase font-bold tracking-wider">{agent.dept || 'Support'}</p>
                                                </div>
                                            </div>
                                            {selectedAgent?.id === agent.id && <CheckCircle size={18} className="text-kp-green" />}
                                        </button>
                                    ))}
                                    {agents.filter(a => a.status === 'active').length === 0 && (
                                        <div className="p-8 text-center bg-gray-50 rounded-xl border-2 border-dashed border-gray-200">
                                            <AlertTriangle className="mx-auto text-gray-400 mb-2" />
                                            <p className="text-sm text-gray-500 font-medium">No active agents available</p>
                                        </div>
                                    )}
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
                                    disabled={!selectedAgent || loading}
                                    className="flex-1 py-3 bg-kp-green hover:bg-green-700 text-white rounded-lg font-bold shadow-md transition-all disabled:opacity-50"
                                >
                                    {loading ? 'Assigning...' : 'Confirm Assignment'}
                                </button>
                            </div>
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
                                <h3 className="text-xl font-bold text-gray-900 mb-2">Delete Ticket?</h3>
                                <p className="text-sm text-gray-500">
                                    Are you sure you want to delete Ticket <span className="font-bold text-gray-800">#{selectedTicket?.ticketNumber || selectedTicket?.id.substring(0, 8)}</span>?
                                    This action is permanent and cannot be undone.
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
                                    onClick={handleDeleteTicket}
                                    disabled={loading}
                                    className="flex-1 py-3 bg-red-600 hover:bg-red-700 text-white rounded-lg font-bold shadow-md transition-all disabled:opacity-50"
                                >
                                    {loading ? 'Deleting...' : 'Delete Permanently'}
                                </button>
                            </div>
                        </motion.div>
                    </div>
                )}
            </AnimatePresence>
        </div>
    );
}
