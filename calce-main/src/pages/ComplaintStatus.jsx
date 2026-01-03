import React, { useState, useEffect } from 'react';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import { MoreHorizontal, MessageSquare, Clock } from 'lucide-react';
import { useApp } from '../context/AppContext';
import apiClient from '../services/api';
import { toast } from 'sonner';

const ComplaintStatus = () => {
  const { tickets, loadTickets, updateTicket } = useApp();
  const [data, setData] = useState({
    tasks: {},
    columns: {
      'col-1': { id: 'col-1', title: 'Pending', taskIds: [] },
      'col-2': { id: 'col-2', title: 'In Progress', taskIds: [] },
      'col-3': { id: 'col-3', title: 'Resolved', taskIds: [] },
    },
    columnOrder: ['col-1', 'col-2', 'col-3'],
  });

  useEffect(() => {
    loadTickets();
  }, []);

  // Map tickets to tasks when tickets change
  useEffect(() => {
    if (tickets && tickets.length > 0) {
      const tasks = {};
      const pendingIds = [];
      const inProgressIds = [];
      const resolvedIds = [];

      tickets.forEach(ticket => {
        const taskId = `task-${ticket.id}`;
        tasks[taskId] = {
          id: taskId,
          ticketId: ticket.id,
          content: ticket.description || ticket.title,
          customer: ticket.customerName || 'N/A',
          priority: ticket.priority?.toLowerCase() || 'medium',
          type: 'Internet', // Default, could be extracted from ticket
        };

        if (ticket.status === 'Pending' || ticket.status === 'Open') {
          pendingIds.push(taskId);
        } else if (ticket.status === 'InProgress') {
          inProgressIds.push(taskId);
        } else if (ticket.status === 'Resolved' || ticket.status === 'Closed') {
          resolvedIds.push(taskId);
        }
      });

      setData({
        tasks,
        columns: {
          'col-1': { id: 'col-1', title: 'Pending', taskIds: pendingIds },
          'col-2': { id: 'col-2', title: 'In Progress', taskIds: inProgressIds },
          'col-3': { id: 'col-3', title: 'Resolved', taskIds: resolvedIds },
        },
        columnOrder: ['col-1', 'col-2', 'col-3'],
      });
    }
  }, [tickets]);

  const onDragEnd = async (result) => {
    const { destination, source, draggableId } = result;

    if (!destination) return;
    if (destination.droppableId === source.droppableId && destination.index === source.index) return;

    const start = data.columns[source.droppableId];
    const finish = data.columns[destination.droppableId];
    const task = data.tasks[draggableId];

    // Map column titles to status values
    const statusMap = {
      'Pending': 'Pending',
      'In Progress': 'InProgress',
      'Resolved': 'Resolved'
    };

    const newStatus = statusMap[finish.title];

    // Update ticket status via API
    if (task?.ticketId && newStatus) {
      try {
        await updateTicket(task.ticketId, { status: newStatus });
        toast.success(`Ticket status updated to ${newStatus}`);
      } catch (error) {
        toast.error('Failed to update ticket status');
        return; // Don't update UI if API call fails
      }
    }

    if (start === finish) {
      const newTaskIds = Array.from(start.taskIds);
      newTaskIds.splice(source.index, 1);
      newTaskIds.splice(destination.index, 0, draggableId);

      const newColumn = { ...start, taskIds: newTaskIds };
      setData((prev) => ({ ...prev, columns: { ...prev.columns, [newColumn.id]: newColumn } }));
      return;
    }

    // Moving from one list to another
    const startTaskIds = Array.from(start.taskIds);
    startTaskIds.splice(source.index, 1);
    const newStart = { ...start, taskIds: startTaskIds };

    const finishTaskIds = Array.from(finish.taskIds);
    finishTaskIds.splice(destination.index, 0, draggableId);
    const newFinish = { ...finish, taskIds: finishTaskIds };

    setData((prev) => ({
      ...prev,
      columns: { ...prev.columns, [newStart.id]: newStart, [newFinish.id]: newFinish },
    }));
  };

  return (
    <div className="h-[calc(100vh-100px)] flex flex-col">
      <header className="mb-6 flex-none">
        <h2 className="text-3xl font-bold mb-2 text-kp-green">Status Board</h2>
        <p className="text-gray-600">Track and manage support tickets workflow.</p>
      </header>

      <div className="flex-1 overflow-x-auto overflow-y-hidden pb-4">
        <DragDropContext onDragEnd={onDragEnd}>
          <div className="flex gap-6 h-full min-w-max px-2">
            {data.columnOrder.map((columnId) => {
              const column = data.columns[columnId];
              const tasks = column.taskIds.map((taskId) => data.tasks[taskId]);

              return <Column key={column.id} column={column} tasks={tasks} />;
            })}
          </div>
        </DragDropContext>
      </div>
    </div>
  );
};

const Column = ({ column, tasks }) => {
  return (
    <div className="w-[350px] flex flex-col bg-gray-100 rounded-xl border border-gray-200 max-h-full">
      <div className="p-4 border-b border-gray-200 flex items-center justify-between sticky top-0 bg-gray-100 rounded-t-xl z-10">
        <div className="flex items-center gap-2">
          <div className={`w-3 h-3 rounded-full ${
            column.title === 'Pending' ? 'bg-yellow-500' : 
            column.title === 'In Progress' ? 'bg-blue-500' : 'bg-green-500'
          }`}></div>
          <h3 className="font-bold text-gray-800">{column.title}</h3>
          <span className="bg-white border border-gray-200 text-xs px-2 py-0.5 rounded-full text-gray-500 font-bold shadow-sm">{tasks.length}</span>
        </div>
        <button className="text-gray-400 hover:text-gray-600"><MoreHorizontal size={18} /></button>
      </div>
      
      <Droppable droppableId={column.id}>
        {(provided, snapshot) => (
          <div
            {...provided.droppableProps}
            ref={provided.innerRef}
            className={`flex-1 p-3 overflow-y-auto space-y-3 transition-colors ${snapshot.isDraggingOver ? 'bg-gray-200' : ''}`}
          >
            {tasks.map((task, index) => (
              <Draggable key={task.id} draggableId={task.id} index={index}>
                {(provided, snapshot) => (
                  <div
                    ref={provided.innerRef}
                    {...provided.draggableProps}
                    {...provided.dragHandleProps}
                    className={`bg-white p-4 rounded-lg border border-gray-200 hover:border-kp-green group transition-all shadow-sm ${snapshot.isDragging ? 'shadow-xl rotate-2 z-50' : ''}`}
                    style={provided.draggableProps.style}
                  >
                    <div className="flex justify-between items-start mb-2">
                      <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded ${
                        task.priority === 'high' ? 'bg-red-50 text-red-600 border border-red-100' :
                        task.priority === 'medium' ? 'bg-yellow-50 text-yellow-600 border border-yellow-100' :
                        'bg-blue-50 text-blue-600 border border-blue-100'
                      }`}>
                        {task.priority}
                      </span>
                      <span className="text-xs text-gray-400 font-medium">{task.type}</span>
                    </div>
                    
                    <p className="text-sm font-bold text-gray-800 mb-3">{task.content}</p>
                    
                    <div className="flex items-center justify-between pt-3 border-t border-gray-100">
                      <div className="flex items-center gap-2">
                        <div className="w-5 h-5 rounded-full bg-gray-100 flex items-center justify-center text-[10px] font-bold text-gray-600 border border-gray-200">
                          {task.customer.charAt(0)}
                        </div>
                        <span className="text-xs text-gray-500">{task.customer}</span>
                      </div>
                      <div className="flex items-center gap-1 text-gray-400 text-xs">
                        <Clock size={12} />
                        <span>2h</span>
                      </div>
                    </div>
                  </div>
                )}
              </Draggable>
            ))}
            {provided.placeholder}
          </div>
        )}
      </Droppable>
    </div>
  );
};

export default ComplaintStatus;
