import jsPDF from 'jspdf';

/**
 * Draws a single table row with borders.
 * Uses Stroke ('S') only to ensure background remains white/transparent 
 * and avoids the black-fill bug.
 */
const drawRow = (doc, startX, currentY, rowData, colWidths, isHeader = false) => {
    const cellPadding = 3;
    const rowHeight = 10;
    let currentX = startX;

    // Set styles
    doc.setDrawColor(0, 0, 0); // Black borders
    doc.setTextColor(0, 0, 0); // Black text
    doc.setFont('helvetica', isHeader ? 'bold' : 'normal');
    doc.setFontSize(10);

    rowData.forEach((cell, i) => {
        // Draw Border (Stroke only)
        doc.rect(currentX, currentY, colWidths[i], rowHeight, 'S');

        // Draw Text
        doc.text(String(cell), currentX + cellPadding, currentY + 7);

        currentX += colWidths[i];
    });

    return currentY + rowHeight;
};

/**
 * Renders a full table.
 */
const drawTable = (doc, startX, startY, headers, data, colWidths, pageWidth, pageHeight) => {
    let currentY = startY;

    // Header
    currentY = drawRow(doc, startX, currentY, headers, colWidths, true);

    // Rows
    data.forEach((row) => {
        // Page Break Handling
        if (currentY > pageHeight - 30) {
            doc.addPage();
            currentY = 20;
            // Redraw header on new page? Optional, keeping it simple for now.
        }
        currentY = drawRow(doc, startX, currentY, row, colWidths, false);
    });

    return currentY;
};

/**
 * Draws the Report Header.
 */
const drawReportHeader = (doc, pageWidth) => {
    doc.setTextColor(0, 0, 0);
    doc.setFontSize(22);
    doc.setFont('helvetica', 'bold');
    doc.text('Khyber Pakhtunkhwa', pageWidth / 2, 15, { align: 'center' });

    doc.setFontSize(12);
    doc.setFont('helvetica', 'normal');
    doc.text('E-Services Portal - Agent Performance Report', pageWidth / 2, 25, { align: 'center' });

    doc.setFontSize(9);
    doc.text(`Report Date: ${new Date().toLocaleDateString()}`, pageWidth / 2, 32, { align: 'center' });

    doc.setDrawColor(0, 0, 0);
    doc.line(20, 35, pageWidth - 20, 35);

    return 50; // Return next Y position
};

/**
 * Draws the Summary Box.
 */
const drawSummaryBox = (doc, x, y, width, agent) => {
    const performance = agent.performance || {};

    // Box Border
    doc.setDrawColor(0, 0, 0);
    doc.rect(x, y, width, 40, 'S');

    doc.setFontSize(11);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(0, 0, 0);

    const totalTickets = performance.totalCalls || 0;
    const resolvedTickets = performance.resolved || 0;
    const resolutionRate = totalTickets > 0 ? ((resolvedTickets / totalTickets) * 100).toFixed(1) : 0;

    // Column 1
    doc.text(`Total Tickets Handled: ${totalTickets}`, x + 10, y + 12);
    doc.text(`Resolution Rate: ${resolutionRate}%`, x + 10, y + 22);
    doc.text(`Current Status: ${agent.status || 'N/A'}`, x + 10, y + 32);

    // Column 2
    doc.text(`Pending: ${performance.pending || 0}`, x + width - 60, y + 12);
    doc.text(`In Progress: ${performance.progress || 0}`, x + width - 60, y + 22);
    doc.text(`Rating: ${performance.rating || 'N/A'}/5.0`, x + width - 60, y + 32);

    return y + 50;
};

/**
 * Main export function to generate PDF.
 */
export const generateAgentReport = (agent) => {
    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    let yPosition = 20;

    // 1. Header
    yPosition = drawReportHeader(doc, pageWidth);

    // 2. Agent Info Table
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text('Agent Information', 20, yPosition);
    yPosition += 8;

    const agentInfoHeaders = ['Field', 'Value'];
    const agentInfoData = [
        ['Name', agent.name || 'N/A'],
        ['Email', agent.email || 'N/A'],
        ['Department', agent.dept || 'General'],
        ['Status', agent.status ? agent.status.charAt(0).toUpperCase() + agent.status.slice(1) : 'N/A'],
        ['Phone', agent.phoneNumber || 'N/A'],
    ];
    yPosition = drawTable(doc, 20, yPosition, agentInfoHeaders, agentInfoData, [50, pageWidth - 90], pageWidth, pageHeight);
    yPosition += 15;

    // 3. Performance Metrics Table
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text('Performance Metrics', 20, yPosition);
    yPosition += 8;

    const performance = agent.performance || {};
    const performanceHeaders = ['Metric', 'Value', 'Status'];
    const performanceData = [
        ['Total Tickets Assigned', String(performance.totalCalls || 0), performance.totalCalls > 0 ? 'Active' : 'No Data'],
        ['Resolved Tickets', String(performance.resolved || 0), performance.resolved > 0 ? 'Good' : 'Pending'],
        ['Open/Pending Tickets', String(performance.pending || 0), performance.pending > 5 ? 'High' : 'Normal'],
        ['In Progress', String(performance.progress || 0), performance.progress > 0 ? 'Working' : 'Clear'],
        ['Efficiency Rate', String(performance.efficiency || '0%'), parseInt(performance.efficiency) >= 80 ? 'Excellent' : 'Needs Improvement'],
        ['Agent Rating', String(performance.rating || '0.0'), performance.rating >= 4 ? 'Top Performer' : 'Average'],
    ];
    yPosition = drawTable(doc, 20, yPosition, performanceHeaders, performanceData, [70, 40, 60], pageWidth, pageHeight);
    yPosition += 15;

    // 4. Summary Section
    if (yPosition > pageHeight - 60) {
        doc.addPage();
        yPosition = 20;
    }
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text('Performance Summary', 20, yPosition);
    yPosition += 10;

    yPosition = drawSummaryBox(doc, 20, yPosition, pageWidth - 40, agent);

    // 5. Footer
    const totalPages = doc.internal.pages.length - 1;
    for (let i = 1; i <= totalPages; i++) {
        doc.setPage(i);
        doc.setFontSize(8);
        doc.setTextColor(0, 0, 0);
        doc.setDrawColor(0, 0, 0);
        doc.line(20, pageHeight - 15, pageWidth - 20, pageHeight - 15);
        doc.text(
            `Generated on ${new Date().toLocaleString()} | Page ${i} of ${totalPages}`,
            pageWidth / 2,
            pageHeight - 8,
            { align: 'center' }
        );
    }

    // Save
    const fileName = `Agent_Report_${agent.name.replace(/\s+/g, '_')}_${new Date().toISOString().split('T')[0]}.pdf`;
    doc.save(fileName);
};

/**
 * Generates the Agent Workspace Report (Detailed Ticket List).
 */
export const generateWorkspaceReport = (user, assignedTickets, realStats) => {
    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    let yPos = 20;

    // 1. Header (Consistent Black/White Style)
    doc.setTextColor(0, 0, 0);
    doc.setFontSize(20);
    doc.setFont('helvetica', 'bold');
    doc.text('Agent Workspace Report', pageWidth / 2, 15, { align: 'center' });

    doc.setFontSize(11);
    doc.setFont('helvetica', 'normal');
    doc.text(`Generated: ${new Date().toLocaleString()}`, pageWidth / 2, 25, { align: 'center' });
    doc.text(`Agent: ${user?.name || 'N/A'}`, pageWidth / 2, 31, { align: 'center' });

    doc.setDrawColor(0, 0, 0);
    doc.line(20, 35, pageWidth - 20, 35);

    yPos = 50;
    doc.setTextColor(0, 0, 0);

    // 2. Summary Statistics
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text('Summary Statistics', 20, yPos);
    yPos += 10;

    const summaryData = [
        ['Total Tickets', String(realStats.total)],
        ['Pending/Open', String(realStats.pending)],
        ['In Progress', String(realStats.inProgress)],
        ['Resolved/Closed', String(realStats.resolved)],
        ['High Priority', String(realStats.highPriority)],
    ];

    // Reuse drawTable logic indirectly or just simple text loop since it's a small vertical list
    // Let's use a nice horizontal summary box instead for better layout, or a small table.
    // Making it a small table for consistency using our drawRow helper.
    const summaryHeaders = ['Metric', 'Count'];
    // We can transpose summaryData or just keep it as rows.
    yPos = drawTable(doc, 20, yPos, summaryHeaders, summaryData, [80, 40], pageWidth, pageHeight);

    yPos += 15;

    // 3. Tickets Table
    doc.setFontSize(14);
    doc.setFont('helvetica', 'bold');
    doc.text('Assigned Tickets', 20, yPos);
    yPos += 8;

    const headers = ['Ticket ID', 'Customer', 'Priority', 'Status', 'Created'];
    const colWidths = [35, 45, 30, 30, 35];

    // Transform tickets to row data
    const ticketRows = assignedTickets.map(ticket => [
        String(ticket.ticketNumber || ticket.id).substring(0, 15),
        (ticket.customerName || 'N/A').substring(0, 20),
        ticket.priority || 'N/A',
        ticket.status || 'N/A',
        ticket.createdAt ? new Date(ticket.createdAt).toLocaleDateString() : 'N/A'
    ]);

    yPos = drawTable(doc, 20, yPos, headers, ticketRows, colWidths, pageWidth, pageHeight);

    // 4. Footer
    const totalPages = doc.internal.pages.length - 1;
    for (let i = 1; i <= totalPages; i++) {
        doc.setPage(i);
        doc.setFontSize(8);
        doc.setTextColor(0, 0, 0);
        doc.text(`Page ${i} of ${totalPages} | KP E-Services Portal`, pageWidth / 2, pageHeight - 10, { align: 'center' });
    }

    doc.save(`Agent_Workspace_Report_${new Date().toISOString().split('T')[0]}.pdf`);
};
