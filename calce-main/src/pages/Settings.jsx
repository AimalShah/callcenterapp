import React, { useState } from 'react';
import { Save, User, Lock, Shield } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { toast } from 'sonner';

const Settings = () => {
  const { agents } = useApp();
  const [selectedAgent, setSelectedAgent] = useState('');
  const [formData, setFormData] = useState({
    username: '',
    password: '',
    confirmPassword: '',
    role: 'Agent'
  });

  const handleAgentChange = (e) => {
    const agentId = e.target.value;
    setSelectedAgent(agentId);
    if (agentId) {
      const agent = agents.find(a => a.id === agentId);
      setFormData({
        ...formData,
        username: agent ? agent.name.toLowerCase().replace(/\s/g, '') : '',
        password: '',
        confirmPassword: '' 
      });
    }
  };

  const handleSave = () => {
    if (!selectedAgent) return toast.error('Please select an agent');
    if (formData.password && formData.password !== formData.confirmPassword) {
      return toast.error('Passwords do not match');
    }
    
    // Logic to update agent credentials would go here
    toast.success('Agent credentials updated successfully!');
    setFormData(prev => ({ ...prev, password: '', confirmPassword: '' }));
  };

  return (
    <div className="flex-1 bg-gray-50 min-h-screen p-8">
      <div className="max-w-4xl mx-auto">
        <h1 className="text-3xl font-bold text-gray-900 mb-8">System Settings</h1>
        
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="p-6 border-b border-gray-100 bg-gray-50 flex items-center gap-3">
             <div className="p-2 bg-blue-100 rounded-lg text-blue-600">
               <Shield size={24} />
             </div>
             <div>
               <h2 className="text-lg font-bold text-gray-900">Agent Credential Management</h2>
               <p className="text-sm text-gray-500">Modify login access and security settings for staff.</p>
             </div>
          </div>

          <div className="p-8 space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
               <div className="col-span-2">
                 <label className="block text-sm font-semibold text-gray-700 mb-2">Select Agent</label>
                 <select 
                   value={selectedAgent}
                   onChange={handleAgentChange}
                   className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-kp-green focus:border-kp-green outline-none transition-all text-gray-900"
                 >
                   <option value="">-- Choose an Agent --</option>
                   {agents.map(agent => (
                     <option key={agent.id} value={agent.id}>{agent.name} ({agent.dept})</option>
                   ))}
                 </select>
               </div>

               {selectedAgent && (
                 <>
                   <div>
                     <label className="block text-sm font-semibold text-gray-700 mb-2">Username / Login ID</label>
                     <div className="relative">
                       <User size={18} className="absolute left-3 top-3.5 text-gray-400" />
                       <input 
                         type="text" 
                         value={formData.username}
                         onChange={(e) => setFormData({...formData, username: e.target.value})}
                         className="w-full pl-10 p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-kp-green focus:border-kp-green outline-none text-gray-900"
                       />
                     </div>
                   </div>
                   
                   <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">Role</label>
                      <select 
                        value={formData.role}
                        onChange={(e) => setFormData({...formData, role: e.target.value})}
                        className="w-full p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-kp-green focus:border-kp-green outline-none bg-gray-50 text-gray-900"
                      >
                        <option>Agent</option>
                        <option>Supervisor</option>
                        <option>Admin</option>
                      </select>
                   </div>

                   <div>
                     <label className="block text-sm font-semibold text-gray-700 mb-2">New Password</label>
                     <div className="relative">
                       <Lock size={18} className="absolute left-3 top-3.5 text-gray-400" />
                       <input 
                         type="password" 
                         placeholder="Enter new password"
                         value={formData.password}
                         onChange={(e) => setFormData({...formData, password: e.target.value})}
                         className="w-full pl-10 p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-kp-green focus:border-kp-green outline-none text-gray-900"
                       />
                     </div>
                   </div>

                   <div>
                     <label className="block text-sm font-semibold text-gray-700 mb-2">Confirm Password</label>
                     <div className="relative">
                       <Lock size={18} className="absolute left-3 top-3.5 text-gray-400" />
                       <input 
                         type="password" 
                         placeholder="Confirm new password"
                         value={formData.confirmPassword}
                         onChange={(e) => setFormData({...formData, confirmPassword: e.target.value})}
                         className="w-full pl-10 p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-kp-green focus:border-kp-green outline-none text-gray-900"
                       />
                     </div>
                   </div>
                 </>
               )}
            </div>

            <div className="pt-6 border-t border-gray-100 flex justify-end">
              <button 
                onClick={handleSave}
                disabled={!selectedAgent}
                className={`px-8 py-3 rounded-lg font-bold flex items-center gap-2 shadow-lg transition-all transform hover:scale-105 ${!selectedAgent ? 'bg-gray-300 text-gray-500 cursor-not-allowed' : 'bg-kp-green text-white hover:bg-green-700'}`}
              >
                <Save size={20} />
                Save Changes
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Settings;
