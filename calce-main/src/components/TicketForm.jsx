import React, { useState } from 'react';
import { useApp } from '../context/AppContext';
import { FileText, PlusCircle } from 'lucide-react';
import { toast } from 'sonner';

const TicketForm = ({ onSuccess, embedded = false }) => {
    const { addTicket, user } = useApp();
    const [loading, setLoading] = useState(false);
    const [formData, setFormData] = useState({
        customerName: '',
        phone: '',
        serviceType: 'Internet',
        priority: 'Low',
        description: ''
    });

    const handleSubmit = async (e) => {
        e.preventDefault();
        if (!formData.customerName || !formData.description) {
            toast.error('Please fill in required fields (Customer Name and Description)');
            return;
        }

        setLoading(true);
        try {
            const ticketData = {
                title: `${formData.serviceType} Service Issue`,
                description: formData.description,
                priority: formData.priority,
                customerName: formData.customerName,
                customerPhone: formData.phone || undefined,
                // Assign to creator if they are an agent, otherwise unassigned
                assignedToAgentId: user?.role?.toLowerCase() === 'agent' ? parseInt(user.id) : undefined
            };

            // Only add email if it exists and is valid
            if (formData.email) {
                ticketData.customerEmail = formData.email;
            }

            const newTicket = await addTicket(ticketData);
            toast.success(`Ticket ${newTicket.ticketNumber || newTicket.id} created successfully`);

            setFormData({
                customerName: '',
                phone: '',
                serviceType: 'Internet',
                priority: 'Low',
                description: ''
            });

            if (onSuccess) onSuccess(newTicket);
        } catch (error) {
            toast.error(error.message || 'Failed to create ticket');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className={`${embedded ? '' : 'p-6 bg-white rounded-xl shadow-lg border border-gray-200'}`}>
            {!embedded && (
                <h3 className="text-xl font-bold mb-4 text-kp-green flex items-center gap-2">
                    <PlusCircle size={20} className="text-kp-gold" />
                    Create New Ticket
                </h3>
            )}

            <form className="space-y-4" onSubmit={handleSubmit}>
                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-1">Customer Name *</label>
                        <input
                            type="text"
                            value={formData.customerName}
                            onChange={(e) => setFormData({ ...formData, customerName: e.target.value })}
                            className="w-full bg-white text-gray-800 border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:border-kp-green placeholder-gray-400"
                            placeholder="Enter customer name"
                            required
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-1">Phone Number</label>
                        <input
                            type="tel"
                            value={formData.phone}
                            onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                            className="w-full bg-white text-gray-800 border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:border-kp-green placeholder-gray-400"
                            placeholder="Enter phone number"
                        />
                    </div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                    <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-1">Service Type</label>
                        <select
                            value={formData.serviceType}
                            onChange={(e) => setFormData({ ...formData, serviceType: e.target.value })}
                            className="w-full bg-white text-gray-800 border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:border-kp-green"
                        >
                            <option value="Internet">Internet</option>
                            <option value="VoIP">VoIP</option>
                            <option value="Hosting">Hosting</option>
                            <option value="Mobile">Mobile</option>
                        </select>
                    </div>
                    <div>
                        <label className="block text-sm font-semibold text-gray-700 mb-1">Priority</label>
                        <select
                            value={formData.priority}
                            onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
                            className="w-full bg-white text-gray-800 border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:border-kp-green"
                        >
                            <option value="Low">Low</option>
                            <option value="Medium">Medium</option>
                            <option value="High">High</option>
                            <option value="Critical">Critical</option>
                        </select>
                    </div>
                </div>
                <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-1">Description *</label>
                    <textarea
                        value={formData.description}
                        onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                        rows={5}
                        className="w-full bg-white text-gray-800 border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:border-kp-green placeholder-gray-400"
                        placeholder="Enter complaint description..."
                        required
                    />
                </div>

                {embedded ? (
                    <button
                        type="submit"
                        disabled={loading}
                        className="w-full py-3 bg-kp-green hover:bg-green-700 text-white border border-green-800 rounded-lg font-bold shadow-md transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed mt-4"
                    >
                        <FileText size={18} />
                        {loading ? 'Creating...' : 'Generate Ticket'}
                    </button>
                ) : (
                    <div className="flex justify-end pt-2">
                        <button
                            type="submit"
                            disabled={loading}
                            className="px-6 py-2 bg-kp-green text-white font-bold rounded-lg shadow-md hover:shadow-lg transition-all flex items-center gap-2 border border-green-800 disabled:opacity-50"
                        >
                            {loading ? 'Processing...' : 'Create Ticket'}
                        </button>
                    </div>
                )}
            </form>
        </div>
    );
};

export default TicketForm;
