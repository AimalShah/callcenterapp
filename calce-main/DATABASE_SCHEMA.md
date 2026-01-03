# Database Schema Documentation
## KP E-Services Portal - Complaint Management System

This document outlines the database schema for the KP E-Services Portal, excluding authentication-related tables.

---

## Table of Contents
1. [Agents](#agents)
2. [Tickets/Complaints](#ticketscomplaints)
3. [Ticket Transfers](#ticket-transfers)
4. [Notifications](#notifications)
5. [Alerts](#alerts)
6. [Agent Performance](#agent-performance)
7. [Call Sessions](#call-sessions)
8. [Departments](#departments)
9. [Service Types](#service-types)
10. [Ticket Status History](#ticket-status-history)
11. [Ticket Comments/Notes](#ticket-commentsnotes)

---

## Agents

**Table Name:** `agents`

**Description:** Stores information about system agents/employees who handle complaints and tickets.

| Column Name | Data Type | Constraints | Description |
|------------|----------|-------------|-------------|
| `id` | VARCHAR(50) | PRIMARY KEY, NOT NULL | Unique agent identifier (e.g., 'AGT-001') |
| `name` | VARCHAR(255) | NOT NULL | Full name of the agent |
| `email` | VARCHAR(255) | UNIQUE, NOT NULL | Email address (used for login) |
| `department_id` | INT | FOREIGN KEY, NULL | Reference to departments table |
| `status` | ENUM('active', 'on-call', 'offline', 'busy') | NOT NULL, DEFAULT 'offline' | Current availability status |
| `can_redirect` | BOOLEAN | NOT NULL, DEFAULT false | Whether agent can receive transferred calls/tickets |
| `avatar` | VARCHAR(10) | NULL | Avatar initials (e.g., 'A', 'AB') |
| `current_complaint_id` | VARCHAR(50) | FOREIGN KEY, NULL | ID of currently active complaint being handled |
| `created_at` | TIMESTAMP | NOT NULL, DEFAULT CURRENT_TIMESTAMP | Account creation timestamp |
| `updated_at` | TIMESTAMP | NOT NULL, DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP | Last update timestamp |
| `is_active` | BOOLEAN | NOT NULL, DEFAULT true | Soft delete flag |

**Indexes:**
- `idx_agents_status` on `status`
- `idx_agents_department` on `department_id`
- `idx_agents_email` on `email`

---

## Tickets/Complaints

**Table Name:** `tickets`

**Description:** Main table for storing customer complaints and service requests.

| Column Name | Data Type | Constraints | Description |
|------------|----------|-------------|-------------|
| `id` | VARCHAR(50) | PRIMARY KEY, NOT NULL | Unique ticket identifier (e.g., 'TKT-921', 'CPT-4421') |
| `ticket_number` | VARCHAR(50) | UNIQUE, NOT NULL | Human-readable ticket number |
| `customer_name` | VARCHAR(255) | NOT NULL | Name of the complainant/customer |
| `customer_phone` | VARCHAR(20) | NULL | Contact phone number |
| `customer_email` | VARCHAR(255) | NULL | Contact email address |
| `service_type_id` | INT | FOREIGN KEY, NOT NULL | Reference to service_types table |
| `priority` | ENUM('low', 'medium', 'high') | NOT NULL, DEFAULT 'low' | Priority level of the complaint |
| `status` | ENUM('Pending', 'Active', 'In Progress', 'Review', 'Resolved', 'Closed') | NOT NULL, DEFAULT 'Pending' | Current status of the ticket |
| `description` | TEXT | NOT NULL | Detailed description of the issue |
| `assigned_to_agent_id` | VARCHAR(50) | FOREIGN KEY, NULL | Agent currently assigned to handle this ticket |
| `created_by_agent_id` | VARCHAR(50) | FOREIGN KEY, NULL | Agent who created/registered the ticket |
| `created_at` | TIMESTAMP | NOT NULL, DEFAULT CURRENT_TIMESTAMP | Ticket creation timestamp |
| `updated_at` | TIMESTAMP | NOT NULL, DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP | Last update timestamp |
| `resolved_at` | TIMESTAMP | NULL | When the ticket was marked as resolved |
| `closed_at` | TIMESTAMP | NULL | When the ticket was closed |
| `resolution_notes` | TEXT | NULL | Notes about how the issue was resolved |

**Indexes:**
- `idx_tickets_status` on `status`
- `idx_tickets_priority` on `priority`
- `idx_tickets_assigned_to` on `assigned_to_agent_id`
- `idx_tickets_created_at` on `created_at`
- `idx_tickets_service_type` on `service_type_id`
- `idx_tickets_customer_name` on `customer_name`

**Relationships:**
- `assigned_to_agent_id` → `agents.id`
- `created_by_agent_id` → `agents.id`
- `service_type_id` → `service_types.id`

---

## Ticket Transfers

**Table Name:** `ticket_transfers`

**Description:** Tracks when tickets are transferred between agents.

| Column Name | Data Type | Constraints | Description |
|------------|----------|-------------|-------------|
| `id` | INT | PRIMARY KEY, AUTO_INCREMENT | Unique transfer record ID |
| `ticket_id` | VARCHAR(50) | FOREIGN KEY, NOT NULL | Reference to tickets table |
| `from_agent_id` | VARCHAR(50) | FOREIGN KEY, NOT NULL | Agent transferring the ticket |
| `to_agent_id` | VARCHAR(50) | FOREIGN KEY, NOT NULL | Agent receiving the ticket |
| `transfer_note` | TEXT | NULL | Reason or notes for the transfer |
| `transferred_at` | TIMESTAMP | NOT NULL, DEFAULT CURRENT_TIMESTAMP | Transfer timestamp |

**Indexes:**
- `idx_transfers_ticket` on `ticket_id`
- `idx_transfers_from_agent` on `from_agent_id`
- `idx_transfers_to_agent` on `to_agent_id`
- `idx_transfers_transferred_at` on `transferred_at`

**Relationships:**
- `ticket_id` → `tickets.id`
- `from_agent_id` → `agents.id`
- `to_agent_id` → `agents.id`

---

## Notifications

**Table Name:** `notifications`

**Description:** System notifications for agents and admins.

| Column Name | Data Type | Constraints | Description |
|------------|----------|-------------|-------------|
| `id` | INT | PRIMARY KEY, AUTO_INCREMENT | Unique notification ID |
| `recipient_agent_id` | VARCHAR(50) | FOREIGN KEY, NULL | Agent who should receive this notification (NULL for broadcast) |
| `sender` | VARCHAR(255) | NOT NULL | Name/identifier of the sender (e.g., 'Admin', 'System', 'Agent A') |
| `message` | TEXT | NOT NULL | Notification message content |
| `is_read` | BOOLEAN | NOT NULL, DEFAULT false | Whether the notification has been read |
| `notification_type` | ENUM('system', 'agent', 'admin', 'ticket') | NOT NULL, DEFAULT 'system' | Type of notification |
| `related_ticket_id` | VARCHAR(50) | FOREIGN KEY, NULL | Related ticket if applicable |
| `created_at` | TIMESTAMP | NOT NULL, DEFAULT CURRENT_TIMESTAMP | Notification creation timestamp |
| `read_at` | TIMESTAMP | NULL | When the notification was read |

**Indexes:**
- `idx_notifications_recipient` on `recipient_agent_id`
- `idx_notifications_is_read` on `is_read`
- `idx_notifications_created_at` on `created_at`
- `idx_notifications_type` on `notification_type`

**Relationships:**
- `recipient_agent_id` → `agents.id`
- `related_ticket_id` → `tickets.id`

---

## Alerts

**Table Name:** `alerts`

**Description:** High-priority system alerts and critical events.

| Column Name | Data Type | Constraints | Description |
|------------|----------|-------------|-------------|
| `id` | INT | PRIMARY KEY, AUTO_INCREMENT | Unique alert ID |
| `alert_id` | VARCHAR(50) | UNIQUE, NOT NULL | Human-readable alert identifier (e.g., 'TKT-9921') |
| `severity` | ENUM('CRITICAL', 'HIGH', 'MEDIUM', 'LOW') | NOT NULL, DEFAULT 'MEDIUM' | Alert severity level |
| `issue` | VARCHAR(255) | NOT NULL | Brief description of the issue |
| `source` | VARCHAR(255) | NOT NULL | Source of the alert (e.g., 'System Monitor', 'Admin', 'Transaction Log') |
| `details` | TEXT | NULL | Detailed information about the alert |
| `related_ticket_id` | VARCHAR(50) | FOREIGN KEY, NULL | Related ticket if applicable |
| `is_resolved` | BOOLEAN | NOT NULL, DEFAULT false | Whether the alert has been resolved |
| `created_at` | TIMESTAMP | NOT NULL, DEFAULT CURRENT_TIMESTAMP | Alert creation timestamp |
| `resolved_at` | TIMESTAMP | NULL | When the alert was resolved |

**Indexes:**
- `idx_alerts_severity` on `severity`
- `idx_alerts_is_resolved` on `is_resolved`
- `idx_alerts_created_at` on `created_at`
- `idx_alerts_alert_id` on `alert_id`

**Relationships:**
- `related_ticket_id` → `tickets.id`

---

## Agent Performance

**Table Name:** `agent_performance`

**Description:** Tracks performance metrics for agents over time.

| Column Name | Data Type | Constraints | Description |
|------------|----------|-------------|-------------|
| `id` | INT | PRIMARY KEY, AUTO_INCREMENT | Unique performance record ID |
| `agent_id` | VARCHAR(50) | FOREIGN KEY, NOT NULL | Reference to agents table |
| `date` | DATE | NOT NULL | Date of the performance record |
| `total_calls` | INT | NOT NULL, DEFAULT 0 | Total calls attended on this date |
| `calls_resolved` | INT | NOT NULL, DEFAULT 0 | Number of calls/tickets resolved |
| `calls_pending` | INT | NOT NULL, DEFAULT 0 | Number of pending calls/tickets |
| `efficiency_percentage` | DECIMAL(5,2) | NULL | Calculated efficiency percentage |
| `rating` | DECIMAL(3,2) | NULL | Average rating (0.00 to 5.00) |
| `progress_count` | INT | NOT NULL, DEFAULT 0 | Number of tickets in progress |
| `created_at` | TIMESTAMP | NOT NULL, DEFAULT CURRENT_TIMESTAMP | Record creation timestamp |
| `updated_at` | TIMESTAMP | NOT NULL, DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP | Last update timestamp |

**Indexes:**
- `idx_performance_agent_date` on `agent_id`, `date` (composite unique)
- `idx_performance_date` on `date`

**Relationships:**
- `agent_id` → `agents.id`

**Unique Constraint:**
- One record per agent per date

---

## Call Sessions

**Table Name:** `call_sessions`

**Description:** Tracks active and historical call sessions.

| Column Name | Data Type | Constraints | Description |
|------------|----------|-------------|-------------|
| `id` | INT | PRIMARY KEY, AUTO_INCREMENT | Unique session ID |
| `session_id` | VARCHAR(100) | UNIQUE, NOT NULL | Unique session identifier |
| `agent_id` | VARCHAR(50) | FOREIGN KEY, NOT NULL | Agent handling the call |
| `caller_name` | VARCHAR(255) | NULL | Name of the caller |
| `caller_phone` | VARCHAR(20) | NULL | Phone number of the caller |
| `caller_id` | VARCHAR(100) | NULL | Caller identifier |
| `is_verified` | BOOLEAN | NOT NULL, DEFAULT false | Whether the caller is verified |
| `status` | ENUM('active', 'ended', 'transferred') | NOT NULL, DEFAULT 'active' | Current status of the call |
| `started_at` | TIMESTAMP | NOT NULL, DEFAULT CURRENT_TIMESTAMP | Call start timestamp |
| `ended_at` | TIMESTAMP | NULL | Call end timestamp |
| `duration_seconds` | INT | NULL | Calculated call duration |
| `resulting_ticket_id` | VARCHAR(50) | FOREIGN KEY, NULL | Ticket created from this call session |

**Indexes:**
- `idx_sessions_agent` on `agent_id`
- `idx_sessions_status` on `status`
- `idx_sessions_started_at` on `started_at`
- `idx_sessions_session_id` on `session_id`

**Relationships:**
- `agent_id` → `agents.id`
- `resulting_ticket_id` → `tickets.id`

---

## Departments

**Table Name:** `departments`

**Description:** Organizational departments for agents.

| Column Name | Data Type | Constraints | Description |
|------------|----------|-------------|-------------|
| `id` | INT | PRIMARY KEY, AUTO_INCREMENT | Unique department ID |
| `name` | VARCHAR(255) | UNIQUE, NOT NULL | Department name (e.g., 'Support & Inquiries', 'Technical & IT', 'Billing & Accounts') |
| `description` | TEXT | NULL | Department description |
| `is_active` | BOOLEAN | NOT NULL, DEFAULT true | Whether the department is active |
| `created_at` | TIMESTAMP | NOT NULL, DEFAULT CURRENT_TIMESTAMP | Creation timestamp |

**Indexes:**
- `idx_departments_name` on `name`

---

## Service Types

**Table Name:** `service_types`

**Description:** Types of services that can have complaints.

| Column Name | Data Type | Constraints | Description |
|------------|----------|-------------|-------------|
| `id` | INT | PRIMARY KEY, AUTO_INCREMENT | Unique service type ID |
| `name` | VARCHAR(100) | UNIQUE, NOT NULL | Service type name (e.g., 'Internet', 'VoIP', 'Hosting', 'Mobile') |
| `icon_name` | VARCHAR(50) | NULL | Icon identifier for UI display |
| `description` | TEXT | NULL | Service type description |
| `is_active` | BOOLEAN | NOT NULL, DEFAULT true | Whether the service type is active |
| `created_at` | TIMESTAMP | NOT NULL, DEFAULT CURRENT_TIMESTAMP | Creation timestamp |

**Indexes:**
- `idx_service_types_name` on `name`

---

## Ticket Status History

**Table Name:** `ticket_status_history`

**Description:** Audit trail of ticket status changes.

| Column Name | Data Type | Constraints | Description |
|------------|----------|-------------|-------------|
| `id` | INT | PRIMARY KEY, AUTO_INCREMENT | Unique history record ID |
| `ticket_id` | VARCHAR(50) | FOREIGN KEY, NOT NULL | Reference to tickets table |
| `old_status` | VARCHAR(50) | NULL | Previous status |
| `new_status` | VARCHAR(50) | NOT NULL | New status |
| `changed_by_agent_id` | VARCHAR(50) | FOREIGN KEY, NULL | Agent who made the change |
| `change_reason` | TEXT | NULL | Reason for the status change |
| `changed_at` | TIMESTAMP | NOT NULL, DEFAULT CURRENT_TIMESTAMP | Timestamp of the change |

**Indexes:**
- `idx_status_history_ticket` on `ticket_id`
- `idx_status_history_changed_at` on `changed_at`
- `idx_status_history_changed_by` on `changed_by_agent_id`

**Relationships:**
- `ticket_id` → `tickets.id`
- `changed_by_agent_id` → `agents.id`

---

## Ticket Comments/Notes

**Table Name:** `ticket_comments`

**Description:** Comments and notes added to tickets by agents.

| Column Name | Data Type | Constraints | Description |
|------------|----------|-------------|-------------|
| `id` | INT | PRIMARY KEY, AUTO_INCREMENT | Unique comment ID |
| `ticket_id` | VARCHAR(50) | FOREIGN KEY, NOT NULL | Reference to tickets table |
| `agent_id` | VARCHAR(50) | FOREIGN KEY, NOT NULL | Agent who added the comment |
| `comment_text` | TEXT | NOT NULL | Comment/note content |
| `is_internal` | BOOLEAN | NOT NULL, DEFAULT false | Whether this is an internal note (not visible to customer) |
| `created_at` | TIMESTAMP | NOT NULL, DEFAULT CURRENT_TIMESTAMP | Comment creation timestamp |
| `updated_at` | TIMESTAMP | NOT NULL, DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP | Last update timestamp |

**Indexes:**
- `idx_comments_ticket` on `ticket_id`
- `idx_comments_agent` on `agent_id`
- `idx_comments_created_at` on `created_at`

**Relationships:**
- `ticket_id` → `tickets.id`
- `agent_id` → `agents.id`

---

## Entity Relationship Summary

```
agents
  ├── department_id → departments.id
  ├── current_complaint_id → tickets.id
  │
tickets
  ├── service_type_id → service_types.id
  ├── assigned_to_agent_id → agents.id
  ├── created_by_agent_id → agents.id
  │
ticket_transfers
  ├── ticket_id → tickets.id
  ├── from_agent_id → agents.id
  └── to_agent_id → agents.id
  │
notifications
  ├── recipient_agent_id → agents.id
  └── related_ticket_id → tickets.id
  │
alerts
  └── related_ticket_id → tickets.id
  │
agent_performance
  └── agent_id → agents.id
  │
call_sessions
  ├── agent_id → agents.id
  └── resulting_ticket_id → tickets.id
  │
ticket_status_history
  ├── ticket_id → tickets.id
  └── changed_by_agent_id → agents.id
  │
ticket_comments
  ├── ticket_id → tickets.id
  └── agent_id → agents.id
```

---

## Notes for Implementation

1. **ID Generation**: Ticket IDs and Agent IDs use custom formats (e.g., 'TKT-921', 'AGT-001'). Consider using a sequence or trigger to generate these automatically.

2. **Soft Deletes**: The `agents` table includes an `is_active` flag for soft deletes. Consider adding similar flags to other tables if needed.

3. **Timestamps**: All tables include `created_at` and `updated_at` timestamps for audit purposes.

4. **Status Enums**: Status values are defined as ENUMs. Ensure your database supports ENUMs or use VARCHAR with CHECK constraints.

5. **Performance Metrics**: The `agent_performance` table can be populated daily via a scheduled job that aggregates ticket and call data.

6. **Notifications**: Consider implementing a notification queue system if real-time notifications are required.

7. **Indexes**: All foreign keys and frequently queried columns are indexed. Adjust based on your query patterns.

8. **Data Types**: Adjust VARCHAR lengths and data types based on your specific requirements and database system.

---

## Sample Data

### Departments
- Support & Inquiries
- Technical & IT
- Billing & Accounts

### Service Types
- Internet
- VoIP
- Hosting
- Mobile

### Ticket Statuses
- Pending
- Active
- In Progress
- Review
- Resolved
- Closed

### Agent Statuses
- active
- on-call
- offline
- busy

### Priority Levels
- low
- medium
- high

### Alert Severities
- CRITICAL
- HIGH
- MEDIUM
- LOW

---

## Additional Considerations

1. **Audit Logging**: Consider adding an audit log table to track all data changes for compliance.

2. **File Attachments**: If tickets can have file attachments, create a `ticket_attachments` table.

3. **Customer Management**: If you need to track customer history, consider creating a separate `customers` table and linking tickets via `customer_id`.

4. **Reporting**: Consider creating materialized views or summary tables for dashboard reporting.

5. **Search**: For full-text search on ticket descriptions, consider adding full-text indexes.

6. **Cascading Deletes**: Define appropriate CASCADE or RESTRICT rules for foreign key relationships based on your business logic.

