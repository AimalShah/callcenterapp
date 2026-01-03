# Notification & IVR Architectural Blueprint

This document outlines the proposed schema and architecture for advanced notifications and IVR integration within the Call Center ecosystem.

## 1. Notification Schema Design

We propose a polymorphic notification schema that supports multiple channels (In-App, Push, SMS, Email).

### Data Model (JSON)
```json
{
  "id": "uuid-v4",
  "userId": "agent-123",      // Target recipient
  "type": "TICKET_ASSIGNED", // Enum: TICKET_ASSIGNED, CALL_INCOMING, MISSED_CALL, SYSTEM_ALERT
  "priority": "HIGH",        // Enum: LOW, MEDIUM, HIGH, CRITICAL
  "channels": ["IN_APP", "PUSH"],
  "content": {
    "title": "New High Priority Ticket",
    "body": "Ticket #1024 assigned to you by Admin.",
    "actionUrl": "/workspace?ticketId=1024"
  },
  "metadata": {
    "ticketId": "1024",
    "callId": null,
    "timestamp": "2026-01-03T11:45:00Z"
  },
  "status": "UNREAD"         // Enum: UNREAD, READ, ARCHIVED
}
```

---

## 2. IVR & Phone Integration Architecture

The IVR system acts as the gateway for incoming telephony traffic, converting voice prompts into structured data for the web application.

### High-Level Architecture
```mermaid
graph TD
    User((Customer)) -->|PSTN Call| Carrier[Carrier/Telco]
    Carrier -->|SIP/VOIP| IVR_Engine[IVR Engine / Twilio / Asterisk]
    
    subgraph Cloud Layer
        IVR_Engine -->|Webhook| API_Gateway[Spring Boot / Node.js API]
        IVR_Engine -->|Speech-to-Text| Transcriber[Deepgram / Whisper]
        API_Gateway -->|Pub/Sub| RDS[(PostgreSQL)]
        API_Gateway -->|WebSocket/SignalR| AgentPortal[React Dashboard]
    end

    AgentPortal -->|WebRTC| IVR_Engine
    AgentPortal -->|Push Notification| FCM[Firebase Cloud Messaging]
    FCM -->|Mobile/Socket| User
```

---

## 3. IVR Call Flow (Incoming)

When a customer calls, the system follows this logic to ensure proper routing.

```mermaid
sequenceDiagram
    participant C as Customer
    participant I as IVR System
    participant A as API / Backend
    participant D as Agent Dashboard

    C->>I: Dials Helpline
    I->>C: "Welcome to KP E-Services. Press 1 for Support."
    C->>I: Presses 1
    I->>A: GET /api/ivr/routing?ext=1
    A->>A: Check Active Agent Availability
    A-->>I: Returns Available Agent ID
    I->>D: WebSocket: INCOMING_CALL Event
    D->>D: Show "Accept/Reject" Modal
    I->>C: Playing Hold Music...
    D->>I: Agent Clicks "Accept" (WebRTC)
    I->>C: Connects Voice Bridge
```

---

## 4. Proposed Demo Enhancements

To make the current demo more "World Class," we suggest adding:

1.  **AI Sentiment Analysis**: Use NLP to analyze ticket descriptions and flag "Angry" or "Frustrated" tickets with red glowing indicators.
2.  **Live WebRTC Softphone**: A mini-dialer in the Sidebar that simulates calling (with ringtones and call durations).
3.  **Knowledge Base Integration**: A floating AI assistant for Agents that suggests "Macro Replies" based on the ticket category.
4.  **Agent Heatmap**: A visual map showing where the most complaints are coming from (Geospatial data).
5.  **Voice Recording Playback**: Simulate an IVR recording attached to a ticket.

---

## 5. Notification Logic (Future)

- **Escalation Policy**: If a notification remains `UNREAD` for > 5 minutes, automatically trigger an SMS/Voice Call to the supervisor.
- **Batching**: Aggregate multiple minor alerts into a single "Daily Digest" to prevent notification fatigue.
