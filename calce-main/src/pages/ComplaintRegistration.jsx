import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Ticket, User, Phone, Globe, Server, Smartphone, AlertTriangle, CheckCircle, Send } from 'lucide-react';
import { toast } from 'sonner';
import { useApp } from '../context/AppContext';
import apiClient from '../services/api';

const ComplaintRegistration = () => {
  const { addTicket } = useApp();
  const [formData, setFormData] = useState({
    customerName: '',
    phone: '',
    serviceType: 'Internet',
    priority: 'Low',
    description: ''
  });
  const [loading, setLoading] = useState(false);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handlePriorityToggle = () => {
    setFormData(prev => ({ 
      ...prev, 
      priority: prev.priority === 'Low' ? 'High' : prev.priority === 'High' ? 'Medium' : 'Low' 
    }));
  };

  const mapPriority = (priority) => {
    const priorityMap = {
      'low': 'Low',
      'medium': 'Medium',
      'high': 'High',
      'Low': 'Low',
      'Medium': 'Medium',
      'High': 'High',
      'Critical': 'Critical'
    };
    return priorityMap[priority] || 'Medium';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.customerName || !formData.description) {
      toast.error('Please fill in required fields');
      return;
    }
    
    setLoading(true);
    
    try {
      // Map form data to API format
      const ticketData = {
        title: `${formData.serviceType} Service Issue`,
        description: formData.description,
        priority: mapPriority(formData.priority),
        customerName: formData.customerName,
        customerEmail: '',
        customerPhone: formData.phone || undefined
      };

      const newTicket = await addTicket(ticketData);
      
      toast.success(`Ticket ${newTicket.ticketNumber || newTicket.id} Created Successfully`);
      setFormData({ 
        customerName: '', 
        phone: '', 
        serviceType: 'Internet', 
        priority: 'Low', 
        description: '' 
      });
    } catch (error) {
      toast.error(error.message || 'Failed to create ticket');
    } finally {
      setLoading(false);
    }
  };

  const ServiceIcon = ({ type }) => {
    switch(type) {
      case 'Internet': return <Globe size={20} />;
      case 'VoIP': return <Phone size={20} />;
      case 'Hosting': return <Server size={20} />;
      case 'Mobile': return <Smartphone size={20} />;
      default: return <Globe size={20} />;
    }
  };

  return (
    <div className="h-[calc(100vh-100px)] flex flex-col lg:flex-row gap-8">
      {/* Left Side: Form */}
      <div className="flex-1 overflow-y-auto pr-2">
        <header className="mb-8">
          <h2 className="text-3xl font-bold mb-2 text-kp-green">New Complaint</h2>
          <p className="text-gray-400">Log a new service issue for a customer.</p>
        </header>

        <form onSubmit={handleSubmit} className="space-y-6 max-w-xl">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-xs uppercase text-gray-500 font-semibold tracking-wider">Customer Name <span className="text-red-400">*</span></label>
              <div className="relative">
                <User size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
                <input 
                  type="text" 
                  name="customerName"
                  value={formData.customerName}
                  onChange={handleInputChange}
                  placeholder="e.g. Alice Smith"
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-10 py-3 text-white placeholder-gray-600 focus:outline-none focus:border-neon-cyan/50 focus:bg-white/10 transition-all"
                  required
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs uppercase text-gray-500 font-semibold tracking-wider">Phone Number</label>
              <div className="relative">
                <Phone size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
                <input 
                  type="tel" 
                  name="phone"
                  value={formData.phone}
                  onChange={handleInputChange}
                  placeholder="+1 (555) 000-0000"
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-10 py-3 text-white placeholder-gray-600 focus:outline-none focus:border-neon-cyan/50 focus:bg-white/10 transition-all"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-xs uppercase text-gray-500 font-semibold tracking-wider">Service Type</label>
              <div className="relative">
                <div className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500">
                  <ServiceIcon type={formData.serviceType} />
                </div>
                <select 
                  name="serviceType"
                  value={formData.serviceType}
                  onChange={handleInputChange}
                  className="w-full bg-white/5 border border-white/10 rounded-xl px-10 py-3 text-white focus:outline-none focus:border-neon-cyan/50 focus:bg-white/10 appearance-none [&>option]:bg-gray-900 transition-all"
                >
                  <option value="Internet">Internet Service</option>
                  <option value="VoIP">VoIP / Telephony</option>
                  <option value="Hosting">Cloud Hosting</option>
                  <option value="Mobile">Mobile Data</option>
                </select>
              </div>
            </div>

            <div className="space-y-2">
               <label className="text-xs uppercase text-gray-500 font-semibold tracking-wider">Priority Level</label>
               <div 
                 onClick={handlePriorityToggle}
                 className={`w-full h-[46px] rounded-xl border border-white/10 flex items-center px-4 cursor-pointer transition-colors ${
                   formData.priority === 'High' ? 'bg-red-500/10 border-red-500/50' : 
                   formData.priority === 'Medium' ? 'bg-yellow-500/10 border-yellow-500/50' :
                   'bg-green-500/10 border-green-500/50'
                 }`}
               >
                 <div className="flex-1 flex items-center gap-2">
                   {formData.priority === 'High' ? (
                     <AlertTriangle size={18} className="text-red-500" />
                   ) : (
                     <CheckCircle size={18} className={formData.priority === 'Medium' ? 'text-yellow-500' : 'text-green-500'} />
                   )}
                   <span className={`font-semibold ${
                     formData.priority === 'High' ? 'text-red-400' : 
                     formData.priority === 'Medium' ? 'text-yellow-400' :
                     'text-green-400'
                   }`}>
                     {formData.priority} Priority
                   </span>
                 </div>
                 <div className={`w-10 h-6 rounded-full relative transition-colors ${
                   formData.priority === 'High' ? 'bg-red-500' : 
                   formData.priority === 'Medium' ? 'bg-yellow-500' :
                   'bg-gray-600'
                 }`}>
                   <div className={`absolute top-1 w-4 h-4 rounded-full bg-white transition-transform ${
                     formData.priority === 'High' ? 'left-5' : 
                     formData.priority === 'Medium' ? 'left-3' :
                     'left-1'
                   }`}></div>
                 </div>
               </div>
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs uppercase text-gray-500 font-semibold tracking-wider">Issue Description <span className="text-red-400">*</span></label>
            <textarea 
              name="description"
              value={formData.description}
              onChange={handleInputChange}
              placeholder="Describe the customer's issue in detail..."
              rows={5}
              className="w-full bg-white/5 border border-white/10 rounded-xl p-4 text-white placeholder-gray-600 focus:outline-none focus:border-neon-cyan/50 focus:bg-white/10 transition-all resize-none"
              required
            ></textarea>
          </div>

          <button 
            type="submit" 
            disabled={loading}
            className="w-full bg-gradient-to-r from-neon-cyan/20 to-blue-600/20 hover:from-neon-cyan/30 hover:to-blue-600/30 text-neon-cyan border border-neon-cyan/50 font-bold py-4 rounded-xl shadow-[0_0_20px_rgba(0,243,255,0.15)] flex items-center justify-center gap-2 transition-all hover:scale-[1.01] disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? (
              <span className="animate-pulse">Creating Ticket...</span>
            ) : (
              <>
                <Send size={20} />
                <span>Generate Ticket</span>
              </>
            )}
          </button>
        </form>
      </div>

      {/* Right Side: Live Preview */}
      <div className="hidden lg:flex flex-1 items-center justify-center relative">
         <div className="absolute inset-0 bg-gradient-to-br from-neon-cyan/5 to-purple-600/5 rounded-3xl -z-10 blur-xl"></div>
         
         <div className="w-full max-w-md">
           <h3 className="text-sm font-semibold text-gray-500 mb-4 uppercase tracking-widest text-center">Ticket Preview</h3>
           
           <motion.div 
             layout
             className="glass-panel p-8 relative overflow-hidden"
             initial={{ opacity: 0, y: 20 }}
             animate={{ opacity: 1, y: 0 }}
           >
             {/* Decorative Top Line */}
             <div className={`absolute top-0 left-0 w-full h-2 ${formData.priority === 'high' ? 'bg-red-500 shadow-[0_0_15px_rgba(239,68,68,0.5)]' : 'bg-neon-cyan shadow-[0_0_15px_rgba(0,243,255,0.5)]'}`}></div>

             <div className="flex justify-between items-start mb-6">
               <div className="flex items-center gap-3">
                 <div className={`p-3 rounded-lg ${formData.priority === 'high' ? 'bg-red-500/20 text-red-400' : 'bg-neon-cyan/20 text-neon-cyan'}`}>
                   <ServiceIcon type={formData.serviceType} />
                 </div>
                 <div>
                   <h4 className="font-bold text-lg text-white">{formData.serviceType.toUpperCase()}</h4>
                   <p className="text-xs text-gray-400">ID: TKT-####</p>
                 </div>
               </div>
               <span className={`px-3 py-1 rounded text-xs font-bold uppercase tracking-wider ${
                 formData.priority === 'High' ? 'bg-red-500/20 text-red-400 border border-red-500/30' : 
                 formData.priority === 'Medium' ? 'bg-yellow-500/20 text-yellow-400 border border-yellow-500/30' :
                 'bg-green-500/20 text-green-400 border border-green-500/30'
               }`}>
                 {formData.priority}
               </span>
             </div>

             <div className="space-y-4 mb-8">
               <div>
                 <p className="text-xs text-gray-500 uppercase font-semibold">Customer</p>
                 <p className="text-base text-gray-200 font-medium">
                   {formData.customerName || <span className="text-gray-600 italic">Waiting for input...</span>}
                 </p>
                 {formData.phone && <p className="text-sm text-gray-400">{formData.phone}</p>}
               </div>
               
               <div>
                 <p className="text-xs text-gray-500 uppercase font-semibold">Issue Details</p>
                 <p className="text-sm text-gray-300 leading-relaxed mt-1 min-h-[60px]">
                   {formData.description || <span className="text-gray-600 italic">Description will appear here...</span>}
                 </p>
               </div>
             </div>

             <div className="flex justify-between items-center text-xs text-gray-500 border-t border-white/5 pt-4">
               <span>Via: Console</span>
               <span>{new Date().toLocaleTimeString()}</span>
             </div>
           </motion.div>
         </div>
      </div>
    </div>
  );
};

export default ComplaintRegistration;
