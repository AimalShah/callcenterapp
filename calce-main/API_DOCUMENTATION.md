# Call Center API Documentation

This document provides comprehensive documentation for the Call Center API to help frontend developers integrate with the backend.

## Table of Contents

1. [Overview](#overview)
2. [Base URL](#base-url)
3. [Authentication](#authentication)
4. [API Endpoints](#api-endpoints)
   - [Authentication Endpoints](#authentication-endpoints)
   - [Ticket Endpoints](#ticket-endpoints)
   - [Agent Endpoints](#agent-endpoints)
   - [Report Endpoints](#report-endpoints)
5. [Data Models](#data-models)
6. [Error Handling](#error-handling)
7. [Examples](#examples)

---

## Overview

The Call Center API is a RESTful API built with ASP.NET Core that provides endpoints for:
- User authentication and authorization
- Ticket management (CRUD operations)
- Agent management
- Performance reporting and metrics

All endpoints (except authentication) require JWT Bearer token authentication.

---

## Base URL

```
Development: http://localhost:5259
Production: [Your Production URL]
```

Swagger UI is available at the root URL when running in development mode.

---

## Authentication

### JWT Bearer Token

The API uses JWT (JSON Web Tokens) for authentication. After successful login, you'll receive a token that must be included in subsequent requests.

### How to Use

1. **Login** to get a token using the `/api/auth/login` endpoint
2. **Include the token** in the Authorization header of all protected requests:
   ```
   Authorization: Bearer <your-token-here>
   ```

### Token Format

```
Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

---

## API Endpoints

### Authentication Endpoints

#### 1. Login

**POST** `/api/auth/login`

Authenticate a user and receive a JWT token.

**Request Body:**
```json
{
  "email": "admin@callcenter.com",
  "password": "Admin@123"
}
```

**Response:** `200 OK`
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "userId": 1,
  "email": "admin@callcenter.com",
  "fullName": "System Administrator",
  "role": "Admin"
}
```

**Error Responses:**
- `401 Unauthorized` - Invalid email or password
- `400 Bad Request` - Validation errors

---

#### 2. Register

**POST** `/api/auth/register`

Register a new user (typically used for creating the first admin).

**Request Body:**
```json
{
  "email": "agent@callcenter.com",
  "password": "Agent@123",
  "fullName": "John Agent",
  "role": "Agent",
  "phoneNumber": "+1234567890"
}
```

**Response:** `200 OK`
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "userId": 2,
  "email": "agent@callcenter.com",
  "fullName": "John Agent",
  "role": "Agent"
}
```

**Error Responses:**
- `400 Bad Request` - User already exists or validation errors

---

#### 3. Get Current User

**GET** `/api/auth/me`

Get information about the currently authenticated user.

**Headers:**
```
Authorization: Bearer <token>
```

**Response:** `200 OK`
```json
{
  "userId": "1",
  "email": "admin@callcenter.com",
  "name": "System Administrator",
  "role": "Admin"
}
```

---

### Ticket Endpoints

All ticket endpoints require authentication. Most operations are available to both Admin and Agent roles.

#### 1. Get All Tickets

**GET** `/api/ticket`

Retrieve all tickets with optional filtering.

**Query Parameters:**
- `status` (optional) - Filter by status: `Open`, `InProgress`, `Pending`, `Resolved`, `Closed`
- `priority` (optional) - Filter by priority: `Low`, `Medium`, `High`, `Critical`
- `agentId` (optional) - Filter by assigned agent ID

**Headers:**
```
Authorization: Bearer <token>
```

**Example Request:**
```
GET /api/ticket?status=Open&priority=High
```

**Response:** `200 OK`
```json
[
  {
    "id": 1,
    "ticketNumber": "TICK-20240102-ABC12345",
    "title": "Customer Support Request",
    "description": "Customer needs assistance with account",
    "status": "Open",
    "priority": "High",
    "customerName": "John Doe",
    "customerEmail": "john@example.com",
    "customerPhone": "+1234567890",
    "assignedToAgentId": 2,
    "assignedToAgentName": "John Agent",
    "createdAt": "2024-01-02T10:00:00Z",
    "updatedAt": "2024-01-02T10:00:00Z",
    "resolvedAt": null,
    "closedAt": null,
    "resolutionNotes": null
  }
]
```

---

#### 2. Get Active Tickets

**GET** `/api/ticket/active`

Get all tickets that are not closed.

**Headers:**
```
Authorization: Bearer <token>
```

**Response:** `200 OK`
```json
[
  {
    "id": 1,
    "ticketNumber": "TICK-20240102-ABC12345",
    ...
  }
]
```

---

#### 3. Get Ticket by ID

**GET** `/api/ticket/{id}`

Retrieve a specific ticket by its ID.

**Headers:**
```
Authorization: Bearer <token>
```

**Response:** `200 OK`
```json
{
  "id": 1,
  "ticketNumber": "TICK-20240102-ABC12345",
  "title": "Customer Support Request",
  ...
}
```

**Error Responses:**
- `404 Not Found` - Ticket not found

---

#### 4. Get Ticket by Number

**GET** `/api/ticket/number/{ticketNumber}`

Retrieve a ticket by its ticket number.

**Example:**
```
GET /api/ticket/number/TICK-20240102-ABC12345
```

**Headers:**
```
Authorization: Bearer <token>
```

**Response:** `200 OK`
```json
{
  "id": 1,
  "ticketNumber": "TICK-20240102-ABC12345",
  ...
}
```

---

#### 5. Create Ticket

**POST** `/api/ticket`

Create a new ticket.

**Headers:**
```
Authorization: Bearer <token>
Content-Type: application/json
```

**Request Body:**
```json
{
  "title": "Customer Support Request",
  "description": "Customer needs assistance with account",
  "priority": "High",
  "customerName": "John Doe",
  "customerEmail": "john@example.com",
  "customerPhone": "+1234567890",
  "assignedToAgentId": 2
}
```

**Note:** `priority` must be one of: `Low`, `Medium`, `High`, `Critical` (default: `Medium`)

**Response:** `201 Created`
```json
{
  "id": 1,
  "ticketNumber": "TICK-20240102-ABC12345",
  "title": "Customer Support Request",
  "status": "Open",
  ...
}
```

**Error Responses:**
- `400 Bad Request` - Validation errors or invalid priority

---

#### 6. Update Ticket

**PUT** `/api/ticket/{id}`

Update an existing ticket. All fields are optional - only provided fields will be updated.

**Headers:**
```
Authorization: Bearer <token>
Content-Type: application/json
```

**Request Body:**
```json
{
  "title": "Updated Title",
  "description": "Updated description",
  "status": "InProgress",
  "priority": "Critical",
  "assignedToAgentId": 3,
  "resolutionNotes": "Working on it"
}
```

**Note:** `status` must be one of: `Open`, `InProgress`, `Pending`, `Resolved`, `Closed`

**Response:** `200 OK`
```json
{
  "id": 1,
  "ticketNumber": "TICK-20240102-ABC12345",
  "title": "Updated Title",
  "status": "InProgress",
  ...
}
```

**Error Responses:**
- `404 Not Found` - Ticket not found
- `400 Bad Request` - Invalid status or priority values

---

#### 7. Assign Ticket

**POST** `/api/ticket/{id}/assign`

Assign a ticket to an agent.

**Headers:**
```
Authorization: Bearer <token>
Content-Type: application/json
```

**Request Body:**
```json
{
  "agentId": 2
}
```

**Response:** `200 OK`
```json
{
  "id": 1,
  "assignedToAgentId": 2,
  "assignedToAgentName": "John Agent",
  ...
}
```

---

#### 8. Resolve Ticket

**POST** `/api/ticket/{id}/resolve`

Mark a ticket as resolved.

**Headers:**
```
Authorization: Bearer <token>
Content-Type: application/json
```

**Request Body:**
```json
{
  "resolutionNotes": "Issue resolved successfully"
}
```

**Response:** `200 OK`
```json
{
  "id": 1,
  "status": "Resolved",
  "resolvedAt": "2024-01-02T15:30:00Z",
  "resolutionNotes": "Issue resolved successfully",
  ...
}
```

---

#### 9. Close Ticket

**POST** `/api/ticket/{id}/close`

Close a ticket.

**Headers:**
```
Authorization: Bearer <token>
Content-Type: application/json
```

**Request Body:**
```json
{
  "resolutionNotes": "Ticket closed after resolution"
}
```

**Response:** `200 OK`
```json
{
  "id": 1,
  "status": "Closed",
  "closedAt": "2024-01-02T16:00:00Z",
  ...
}
```

---

#### 10. Delete Ticket

**DELETE** `/api/ticket/{id}`

Delete a ticket. **Admin only.**

**Headers:**
```
Authorization: Bearer <token>
```

**Response:** `204 No Content`

**Error Responses:**
- `404 Not Found` - Ticket not found
- `403 Forbidden` - Admin role required

---

#### 11. Get Ticket History

**GET** `/api/ticket/{id}/history`

Get the audit trail/history for a ticket.

**Headers:**
```
Authorization: Bearer <token>
```

**Response:** `200 OK`
```json
[
  {
    "id": 1,
    "changeType": "Created",
    "oldValue": null,
    "newValue": "Ticket created: TICK-20240102-ABC12345",
    "comment": "Initial ticket description",
    "changedByUserName": "Admin User",
    "changedAt": "2024-01-02T10:00:00Z"
  },
  {
    "id": 2,
    "changeType": "StatusChanged",
    "oldValue": "Open",
    "newValue": "InProgress",
    "comment": null,
    "changedByUserName": "John Agent",
    "changedAt": "2024-01-02T11:00:00Z"
  }
]
```

**Change Types:**
- `Created` - Ticket was created
- `StatusChanged` - Status was updated
- `Assigned` - Ticket was assigned to an agent
- `Updated` - Other fields were updated
- `Commented` - A comment was added

---

### Agent Endpoints

All agent endpoints require **Admin role**.

#### 1. Get All Agents

**GET** `/api/agent`

Get a list of all agents with their statistics.

**Headers:**
```
Authorization: Bearer <token>
```

**Response:** `200 OK`
```json
[
  {
    "id": 2,
    "fullName": "John Agent",
    "email": "agent@callcenter.com",
    "role": "Agent",
    "isActive": true,
    "phoneNumber": "+1234567890",
    "createdAt": "2024-01-01T00:00:00Z",
    "lastLoginAt": "2024-01-02T09:00:00Z",
    "totalAssignedTickets": 15,
    "openTickets": 5,
    "inProgressTickets": 3,
    "resolvedTickets": 4,
    "closedTickets": 3
  }
]
```

---

#### 2. Get Agent by ID

**GET** `/api/agent/{id}`

Get details of a specific agent.

**Headers:**
```
Authorization: Bearer <token>
```

**Response:** `200 OK`
```json
{
  "id": 2,
  "fullName": "John Agent",
  "email": "agent@callcenter.com",
  "role": "Agent",
  "isActive": true,
  "phoneNumber": "+1234567890",
  "createdAt": "2024-01-01T00:00:00Z",
  "lastLoginAt": "2024-01-02T09:00:00Z",
  "totalAssignedTickets": 15,
  "openTickets": 5,
  "inProgressTickets": 3,
  "resolvedTickets": 4,
  "closedTickets": 3
}
```

---

#### 3. Create Agent

**POST** `/api/agent`

Create a new agent account.

**Headers:**
```
Authorization: Bearer <token>
Content-Type: application/json
```

**Request Body:**
```json
{
  "fullName": "Jane Agent",
  "email": "jane@callcenter.com",
  "password": "SecurePassword123",
  "phoneNumber": "+9876543210"
}
```

**Response:** `201 Created`
```json
{
  "id": 3,
  "fullName": "Jane Agent",
  "email": "jane@callcenter.com",
  "role": "Agent",
  "isActive": true,
  ...
}
```

**Error Responses:**
- `400 Bad Request` - Email already exists or validation errors

---

#### 4. Update Agent

**PUT** `/api/agent/{id}`

Update agent information. All fields are optional.

**Headers:**
```
Authorization: Bearer <token>
Content-Type: application/json
```

**Request Body:**
```json
{
  "fullName": "Jane Smith",
  "phoneNumber": "+1112223333",
  "isActive": true
}
```

**Response:** `200 OK`
```json
{
  "id": 3,
  "fullName": "Jane Smith",
  ...
}
```

---

#### 5. Delete Agent

**DELETE** `/api/agent/{id}`

Delete an agent account.

**Headers:**
```
Authorization: Bearer <token>
```

**Response:** `204 No Content`

---

#### 6. Activate Agent

**POST** `/api/agent/{id}/activate`

Activate an agent account.

**Headers:**
```
Authorization: Bearer <token>
```

**Response:** `200 OK`
```json
{
  "message": "Agent activated successfully"
}
```

---

#### 7. Deactivate Agent

**POST** `/api/agent/{id}/deactivate`

Deactivate an agent account.

**Headers:**
```
Authorization: Bearer <token>
```

**Response:** `200 OK`
```json
{
  "message": "Agent deactivated successfully"
}
```

---

### Report Endpoints

Report endpoints require authentication. Some endpoints are Admin-only.

#### 1. Get Agent Performance Summary (All Agents)

**GET** `/api/report/agents/performance`

Get performance summary for all active agents. **Admin only.**

**Headers:**
```
Authorization: Bearer <token>
```

**Response:** `200 OK`
```json
[
  {
    "agentId": 2,
    "agentName": "John Agent",
    "email": "agent@callcenter.com",
    "openTickets": 5,
    "inProgressTickets": 3,
    "resolvedTickets": 4,
    "closedTickets": 3,
    "totalAssignedTickets": 15,
    "avgResolutionTimeMinutes": 120.50
  }
]
```

---

#### 2. Get Agent Performance by ID

**GET** `/api/report/agents/{agentId}/performance`

Get performance summary for a specific agent.

**Headers:**
```
Authorization: Bearer <token>
```

**Response:** `200 OK`
```json
{
  "agentId": 2,
  "agentName": "John Agent",
  "email": "agent@callcenter.com",
  "openTickets": 5,
  "inProgressTickets": 3,
  "resolvedTickets": 4,
  "closedTickets": 3,
  "totalAssignedTickets": 15,
  "avgResolutionTimeMinutes": 120.50
}
```

---

#### 3. Get Agent Metrics

**GET** `/api/report/agents/{agentId}/metrics`

Get metrics for an agent with optional date filtering.

**Query Parameters:**
- `startDate` (optional) - Filter metrics from this date (format: `YYYY-MM-DD`)
- `endDate` (optional) - Filter metrics until this date (format: `YYYY-MM-DD`)

**Headers:**
```
Authorization: Bearer <token>
```

**Example:**
```
GET /api/report/agents/2/metrics?startDate=2024-01-01&endDate=2024-01-31
```

**Response:** `200 OK`
```json
[
  {
    "id": 1,
    "agentId": 2,
    "agentName": "John Agent",
    "agentEmail": "agent@callcenter.com",
    "metricDate": "2024-01-02",
    "ticketsOpened": 5,
    "ticketsClosed": 3,
    "ticketsInProgress": 2,
    "averageResolutionTimeMinutes": 120.50
  }
]
```

---

#### 4. Get Agent Metrics by Date

**GET** `/api/report/agents/{agentId}/metrics/{date}`

Get metrics for an agent on a specific date.

**Example:**
```
GET /api/report/agents/2/metrics/2024-01-02
```

**Headers:**
```
Authorization: Bearer <token>
```

**Response:** `200 OK`
```json
{
  "id": 1,
  "agentId": 2,
  "agentName": "John Agent",
  "agentEmail": "agent@callcenter.com",
  "metricDate": "2024-01-02",
  "ticketsOpened": 5,
  "ticketsClosed": 3,
  "ticketsInProgress": 2,
  "averageResolutionTimeMinutes": 120.50
}
```

---

#### 5. Calculate Agent Metrics

**POST** `/api/report/agents/{agentId}/metrics/calculate`

Calculate and save metrics for an agent on a specific date. **Admin only.**

**Headers:**
```
Authorization: Bearer <token>
Content-Type: application/json
```

**Request Body:**
```json
{
  "date": "2024-01-02T00:00:00Z"
}
```

**Response:** `200 OK`
```json
{
  "message": "Metrics calculated and saved successfully"
}
```

---

## Data Models

### Ticket Status Values
- `Open` - Ticket is newly created
- `InProgress` - Ticket is being worked on
- `Pending` - Ticket is waiting for something
- `Resolved` - Ticket has been resolved
- `Closed` - Ticket is closed

### Ticket Priority Values
- `Low` - Low priority
- `Medium` - Medium priority (default)
- `High` - High priority
- `Critical` - Critical priority

### User Roles
- `Admin` - Administrator with full access
- `Agent` - Agent with limited access

---

## Error Handling

The API uses standard HTTP status codes:

- `200 OK` - Request succeeded
- `201 Created` - Resource created successfully
- `204 No Content` - Request succeeded, no content to return
- `400 Bad Request` - Invalid request data or validation errors
- `401 Unauthorized` - Authentication required or invalid token
- `403 Forbidden` - Insufficient permissions
- `404 Not Found` - Resource not found
- `500 Internal Server Error` - Server error

### Error Response Format

```json
{
  "message": "Error description",
  "errors": {
    "fieldName": ["Error message 1", "Error message 2"]
  }
}
```

### Common Error Scenarios

1. **Missing or Invalid Token:**
   ```json
   {
     "message": "Unauthorized"
   }
   ```

2. **Validation Error:**
   ```json
   {
     "title": ["The Title field is required."],
     "priority": ["Priority must be: Low, Medium, High, or Critical"]
   }
   ```

3. **Not Found:**
   ```json
   {
     "message": "Ticket with ID 999 not found"
   }
   ```

---

## Examples

### Complete Flow: Creating and Managing a Ticket

#### 1. Login
```javascript
const loginResponse = await fetch('http://localhost:5259/api/auth/login', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
  },
  body: JSON.stringify({
    email: 'admin@callcenter.com',
    password: 'Admin@123'
  })
});

const { token } = await loginResponse.json();
```

#### 2. Create a Ticket
```javascript
const createTicketResponse = await fetch('http://localhost:5259/api/ticket', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`
  },
  body: JSON.stringify({
    title: 'Customer Support Request',
    description: 'Customer needs assistance',
    priority: 'High',
    customerName: 'John Doe',
    customerEmail: 'john@example.com',
    customerPhone: '+1234567890'
  })
});

const ticket = await createTicketResponse.json();
```

#### 3. Assign Ticket to Agent
```javascript
const assignResponse = await fetch(`http://localhost:5259/api/ticket/${ticket.id}/assign`, {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`
  },
  body: JSON.stringify({
    agentId: 2
  })
});
```

#### 4. Update Ticket Status
```javascript
const updateResponse = await fetch(`http://localhost:5259/api/ticket/${ticket.id}`, {
  method: 'PUT',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`
  },
  body: JSON.stringify({
    status: 'InProgress'
  })
});
```

#### 5. Resolve Ticket
```javascript
const resolveResponse = await fetch(`http://localhost:5259/api/ticket/${ticket.id}/resolve`, {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'Authorization': `Bearer ${token}`
  },
  body: JSON.stringify({
    resolutionNotes: 'Issue resolved successfully'
  })
});
```

### Frontend Integration Example (React)

```javascript
// api.js - API client setup
const API_BASE_URL = 'http://localhost:5259/api';

class ApiClient {
  constructor() {
    this.token = localStorage.getItem('authToken');
  }

  setToken(token) {
    this.token = token;
    localStorage.setItem('authToken', token);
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

    const response = await fetch(url, config);
    
    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.message || 'Request failed');
    }

    if (response.status === 204) {
      return null;
    }

    return response.json();
  }

  // Auth methods
  async login(email, password) {
    const data = await this.request('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    this.setToken(data.token);
    return data;
  }

  // Ticket methods
  async getTickets(filters = {}) {
    const params = new URLSearchParams(filters);
    return this.request(`/ticket?${params}`);
  }

  async getTicket(id) {
    return this.request(`/ticket/${id}`);
  }

  async createTicket(ticketData) {
    return this.request('/ticket', {
      method: 'POST',
      body: JSON.stringify(ticketData),
    });
  }

  async updateTicket(id, updates) {
    return this.request(`/ticket/${id}`, {
      method: 'PUT',
      body: JSON.stringify(updates),
    });
  }

  // Agent methods
  async getAgents() {
    return this.request('/agent');
  }

  // Report methods
  async getAgentPerformance(agentId) {
    return this.request(`/report/agents/${agentId}/performance`);
  }
}

export const apiClient = new ApiClient();
```

### Usage in React Component

```javascript
import { apiClient } from './api';
import { useState, useEffect } from 'react';

function TicketsList() {
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadTickets();
  }, []);

  const loadTickets = async () => {
    try {
      const data = await apiClient.getTickets({ status: 'Open' });
      setTickets(data);
    } catch (error) {
      console.error('Error loading tickets:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateTicket = async (ticketData) => {
    try {
      const newTicket = await apiClient.createTicket(ticketData);
      setTickets([...tickets, newTicket]);
    } catch (error) {
      console.error('Error creating ticket:', error);
    }
  };

  if (loading) return <div>Loading...</div>;

  return (
    <div>
      {tickets.map(ticket => (
        <div key={ticket.id}>
          <h3>{ticket.title}</h3>
          <p>Status: {ticket.status}</p>
          <p>Priority: {ticket.priority}</p>
        </div>
      ))}
    </div>
  );
}
```

---

## Notes

1. **Token Storage**: Store JWT tokens securely. Consider using `httpOnly` cookies for production.

2. **Token Expiration**: Tokens expire after 24 hours by default. Implement token refresh logic if needed.

3. **CORS**: The API allows requests from:
   - `http://localhost:3000`
   - `http://localhost:4200`
   - `http://localhost:5173`

   Update CORS settings in `Program.cs` for production.

4. **Date Formats**: The API uses ISO 8601 format for dates (e.g., `2024-01-02T10:00:00Z`).

5. **Pagination**: Currently, all list endpoints return all results. Consider implementing pagination for large datasets.

6. **Rate Limiting**: Consider implementing rate limiting for production use.

---

## Support

For issues or questions, please refer to the Swagger UI documentation available at the base URL when the API is running in development mode.

