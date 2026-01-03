/**
 * API Client for Call Center API
 * Base URL: http://localhost:5259/api
 */

const API_BASE_URL = 'https://callcenterapi-production.up.railway.app/api/';

class ApiClient {
  constructor() {
    this.token = localStorage.getItem('token');
  }

  setToken(token) {
    this.token = token;
    if (token) {
      localStorage.setItem('token', token);
    } else {
      localStorage.removeItem('token');
    }
  }

  async request(endpoint, options = {}) {
    const url = `${API_BASE_URL}${endpoint}`;
    const config = {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(this.token && { Authorization: `Bearer ${this.token}` }),
        ...options.headers,
      },
    };

    if (options.body && typeof options.body === 'object') {
      config.body = JSON.stringify(options.body);
    }

    try {
      const response = await fetch(url, config);

      if (!response.ok) {
        const error = await response.json().catch(() => ({ message: 'Request failed' }));
        throw new Error(error.message || `HTTP error! status: ${response.status}`);
      }

      if (response.status === 204) {
        return null;
      }

      return await response.json();
    } catch (error) {
      console.error('API Request Error:', error);
      throw error;
    }
  }

  // ==================== Authentication Endpoints ====================

  /**
   * Login user
   * POST /api/auth/login
   */
  async login(email, password) {
    const data = await this.request('/Auth/login', {
      method: 'POST',
      body: { email, password },
    });
    if (data.token) {
      this.setToken(data.token);
    }
    return data;
  }

  /**
   * Register new user
   * POST /api/auth/register
   */
  async register(userData) {
    const data = await this.request('/Auth/register', {
      method: 'POST',
      body: userData,
    });
    if (data.token) {
      this.setToken(data.token);
    }
    return data;
  }

  /**
   * Get current user
   * GET /api/auth/me
   */
  async getCurrentUser() {
    return this.request('/Auth/me');
  }

  // ==================== Ticket Endpoints ====================

  /**
   * Get all tickets with optional filters
   * GET /api/ticket?status=Open&priority=High&agentId=2
   */
  async getTickets(filters = {}) {
    const params = new URLSearchParams();
    Object.keys(filters).forEach(key => {
      if (filters[key] !== null && filters[key] !== undefined && filters[key] !== '') {
        params.append(key, filters[key]);
      }
    });
    const queryString = params.toString();
    return this.request(`/Ticket${queryString ? `?${queryString}` : ''}`);
  }

  /**
   * Get active tickets (not closed)
   * GET /api/ticket/active
   */
  async getActiveTickets() {
    return this.request('/Ticket/active');
  }

  /**
   * Get ticket by ID
   * GET /api/ticket/{id}
   */
  async getTicket(id) {
    return this.request(`/Ticket/${id}`);
  }

  /**
   * Get ticket by ticket number
   * GET /api/ticket/number/{ticketNumber}
   */
  async getTicketByNumber(ticketNumber) {
    return this.request(`/Ticket/number/${ticketNumber}`);
  }

  /**
   * Create new ticket
   * POST /api/ticket
   */
  async createTicket(ticketData) {
    return this.request('/Ticket', {
      method: 'POST',
      body: ticketData,
    });
  }

  /**
   * Update ticket
   * PUT /api/ticket/{id}
   */
  async updateTicket(id, updates) {
    return this.request(`/Ticket/${id}`, {
      method: 'PUT',
      body: updates,
    });
  }

  /**
   * Assign ticket to agent
   * POST /api/ticket/{id}/assign
   */
  async assignTicket(id, agentId) {
    return this.request(`/Ticket/${id}/assign`, {
      method: 'POST',
      body: { agentId },
    });
  }

  /**
   * Resolve ticket
   * POST /api/ticket/{id}/resolve
   */
  async resolveTicket(id, resolutionNotes) {
    return this.request(`/Ticket/${id}/resolve`, {
      method: 'POST',
      body: { resolutionNotes },
    });
  }

  /**
   * Close ticket
   * POST /api/ticket/{id}/close
   */
  async closeTicket(id, resolutionNotes) {
    return this.request(`/Ticket/${id}/close`, {
      method: 'POST',
      body: { resolutionNotes },
    });
  }

  /**
   * Delete ticket (Admin only)
   * DELETE /api/ticket/{id}
   */
  async deleteTicket(id) {
    return this.request(`/Ticket/${id}`, {
      method: 'DELETE',
    });
  }

  /**
   * Get ticket history
   * GET /api/ticket/{id}/history
   */
  async getTicketHistory(id) {
    return this.request(`/Ticket/${id}/history`);
  }

  // ==================== Agent Endpoints ====================

  /**
   * Get all agents
   * GET /api/agent
   */
  async getAgents() {
    return this.request('/Agent');
  }

  /**
   * Get agent by ID
   * GET /api/agent/{id}
   */
  async getAgent(id) {
    return this.request(`/Agent/${id}`);
  }

  /**
   * Create agent
   * POST /api/agent
   */
  async createAgent(agentData) {
    return this.request('/Agent', {
      method: 'POST',
      body: agentData,
    });
  }

  /**
   * Update agent
   * PUT /api/agent/{id}
   */
  async updateAgent(id, updates) {
    return this.request(`/Agent/${id}`, {
      method: 'PUT',
      body: updates,
    });
  }

  /**
   * Delete agent
   * DELETE /api/agent/{id}
   */
  async deleteAgent(id) {
    return this.request(`/Agent/${id}`, {
      method: 'DELETE',
    });
  }

  /**
   * Activate agent
   * POST /api/agent/{id}/activate
   */
  async activateAgent(id) {
    return this.request(`/Agent/${id}/activate`, {
      method: 'POST',
    });
  }

  /**
   * Deactivate agent
   * POST /api/agent/{id}/deactivate
   */
  async deactivateAgent(id) {
    return this.request(`/Agent/${id}/deactivate`, {
      method: 'POST',
    });
  }

  // ==================== Report Endpoints ====================

  /**
   * Get agent performance summary (all agents) - Admin only
   * GET /api/report/agents/performance
   */
  async getAgentsPerformance() {
    return this.request('/Report/agents/performance');
  }

  /**
   * Get agent performance by ID
   * GET /api/report/agents/{agentId}/performance
   */
  async getAgentPerformance(agentId) {
    return this.request(`/Report/agents/${agentId}/performance`);
  }

  /**
   * Get agent metrics with optional date filtering
   * GET /api/report/agents/{agentId}/metrics?startDate=2024-01-01&endDate=2024-01-31
   */
  async getAgentMetrics(agentId, filters = {}) {
    const params = new URLSearchParams();
    Object.keys(filters).forEach(key => {
      if (filters[key]) {
        params.append(key, filters[key]);
      }
    });
    const queryString = params.toString();
    return this.request(`/Report/agents/${agentId}/metrics${queryString ? `?${queryString}` : ''}`);
  }

  /**
   * Get agent metrics by date
   * GET /api/report/agents/{agentId}/metrics/{date}
   */
  async getAgentMetricsByDate(agentId, date) {
    return this.request(`/Report/agents/${agentId}/metrics/${date}`);
  }

  /**
   * Calculate agent metrics - Admin only
   * POST /api/report/agents/{agentId}/metrics/calculate
   */
  async calculateAgentMetrics(agentId, date) {
    return this.request(`/Report/agents/${agentId}/metrics/calculate`, {
      method: 'POST',
      body: { date },
    });
  }
}

// Export singleton instance
export const apiClient = new ApiClient();
export default apiClient;

