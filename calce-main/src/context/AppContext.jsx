import React, { createContext, useContext, useState, useEffect } from 'react';
import apiClient from '../services/api';

const AppContext = createContext();

export const AppProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [agents, setAgents] = useState([]);
  const [tickets, setTickets] = useState([]);

  // Function to fetch current user from API
  const fetchCurrentUser = async (token) => {
    try {
      const userData = await apiClient.getCurrentUser();
      // Map API response to our user format
      const mappedUser = {
        id: userData.userId || userData.id,
        role: userData.role,
        name: userData.name || userData.fullName,
        email: userData.email
      };
      localStorage.setItem('user', JSON.stringify(mappedUser));
      setUser(mappedUser);
      return mappedUser;
    } catch (error) {
      console.error('Error fetching user:', error);
      // Token is invalid or expired
      apiClient.setToken(null);
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      setUser(null);
      return null;
    }
  };

  // Load agents from API
  const loadAgents = async () => {
    try {
      const agentsData = await apiClient.getAgents();
      // Map API response to our agent format
      const mappedAgents = agentsData.map(agent => ({
        id: agent.id.toString(),
        name: agent.fullName,
        email: agent.email,
        dept: agent.department || 'General',
        status: agent.isActive ? 'active' : 'offline',
        avatar: agent.fullName ? agent.fullName.split(' ').map(n => n[0]).join('').toUpperCase().substring(0, 2) : 'A',
        canRedirect: true,
        performance: {
          totalCalls: agent.totalAssignedTickets || 0,
          resolved: agent.resolvedTickets || 0,
          pending: agent.openTickets || 0,
          efficiency: agent.totalAssignedTickets > 0 
            ? `${Math.round(((agent.resolvedTickets || 0) / agent.totalAssignedTickets) * 100)}%`
            : '0%',
          rating: 4.5,
          progress: agent.inProgressTickets || 0
        }
      }));
      setAgents(mappedAgents);
    } catch (error) {
      console.error('Error loading agents:', error);
    }
  };

  // Load tickets from API
  const loadTickets = async (filters = {}) => {
    try {
      const ticketsData = await apiClient.getTickets(filters);
      setTickets(ticketsData);
      return ticketsData;
    } catch (error) {
      console.error('Error loading tickets:', error);
      return [];
    }
  };

  // 1. Persist Session: Check for token on mount and validate with API
  useEffect(() => {
    const token = localStorage.getItem('token');
    
    if (token) {
      apiClient.setToken(token);
      // Validate token and fetch current user from API
      fetchCurrentUser(token).then(() => {
        // Load agents and tickets after user is authenticated
        loadAgents();
        loadTickets();
      }).finally(() => {
        setLoading(false);
      });
    } else {
      // No token, ensure clean state
      setUser(null);
      setLoading(false);
    }
  }, []);

  const login = (userData) => {
    // Store user data in localStorage for persistence
    localStorage.setItem('user', JSON.stringify(userData));
    setUser(userData);
  };

  // 2. Updated Logout Function
  const logout = () => {
    // Clear the JWT from localStorage
    localStorage.removeItem('token');
    // Clear the user data
    localStorage.removeItem('user');
    
    // Clear the user state
    setUser(null);
  };

  const addTicket = async (ticketData) => {
    try {
      const newTicket = await apiClient.createTicket(ticketData);
      setTickets([newTicket, ...tickets]);
      return newTicket;
    } catch (error) {
      console.error('Error creating ticket:', error);
      throw error;
    }
  };

  const transferTicket = async (ticketId, targetAgentId) => {
    try {
      await apiClient.assignTicket(ticketId, targetAgentId);
      // Reload tickets to get updated data
      await loadTickets();
      // Update agent status
      setAgents(prev => prev.map(a => 
        a.id === targetAgentId.toString() ? { ...a, status: 'active' } : a
      ));
    } catch (error) {
      console.error('Error transferring ticket:', error);
      throw error;
    }
  };

  const updateTicket = async (ticketId, updates) => {
    try {
      const updatedTicket = await apiClient.updateTicket(ticketId, updates);
      setTickets(prev => prev.map(t => t.id === ticketId ? updatedTicket : t));
      return updatedTicket;
    } catch (error) {
      console.error('Error updating ticket:', error);
      throw error;
    }
  };

  return (
    <AppContext.Provider value={{ 
      user, 
      agents, 
      tickets, 
      login, 
      logout, 
      addTicket, 
      transferTicket, 
      updateTicket,
      loadTickets,
      loadAgents,
      loading 
    }}>
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => useContext(AppContext);