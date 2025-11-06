import { useState, useEffect } from 'react';
import { Plus, MoreVertical, Trash2, Edit2, GripVertical } from 'lucide-react';
import { supabase } from '../lib/supabase';

interface Task {
  id: string;
  title: string;
  description: string;
  status: 'todo' | 'doing' | 'done';
  position: number;
}

interface KanbanBoardProps {
  projectId: string;
}

const COLUMNS = [
  { id: 'todo', title: 'A Fazer', color: 'bg-slate-100' },
  { id: 'doing', title: 'Fazendo', color: 'bg-blue-100' },
  { id: 'done', title: 'Feito', color: 'bg-green-100' },
] as const;

export function KanbanBoard({ projectId }: KanbanBoardProps) {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [draggedTask, setDraggedTask] = useState<Task | null>(null);
  const [showModal, setShowModal] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [currentStatus, setCurrentStatus] = useState<'todo' | 'doing' | 'done'>('todo');

  useEffect(() => {
    if (projectId) {
      loadTasks();
    }
  }, [projectId]);

  const loadTasks = async () => {
    const { data, error } = await supabase
      .from('tasks')
      .select('*')
      .eq('project_id', projectId)
      .order('position', { ascending: true });

    if (!error && data) {
      setTasks(data);
    }
  };

  const getTasksByStatus = (status: string) => {
    return tasks.filter((task) => task.status === status);
  };

  const handleDragStart = (task: Task) => {
    setDraggedTask(task);
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = async (status: 'todo' | 'doing' | 'done') => {
    if (!draggedTask || draggedTask.status === status) {
      setDraggedTask(null);
      return;
    }

    const tasksInNewStatus = getTasksByStatus(status);
    const newPosition = tasksInNewStatus.length;

    const { error } = await supabase
      .from('tasks')
      .update({ status, position: newPosition, updated_at: new Date().toISOString() })
      .eq('id', draggedTask.id);

    if (!error) {
      await loadTasks();
    }

    setDraggedTask(null);
  };

  const handleDelete = async (taskId: string) => {
    if (confirm('Tem certeza que deseja excluir esta tarefa?')) {
      const { error } = await supabase.from('tasks').delete().eq('id', taskId);

      if (!error) {
        loadTasks();
      }
    }
  };

  const openModal = (status: 'todo' | 'doing' | 'done', task?: Task) => {
    setCurrentStatus(status);
    setEditingTask(task || null);
    setShowModal(true);
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
      <h2 className="text-xl font-bold text-gray-900 mb-6">Quadro Kanban</h2>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {COLUMNS.map((column) => (
          <div
            key={column.id}
            className="flex flex-col"
            onDragOver={handleDragOver}
            onDrop={() => handleDrop(column.id)}
          >
            <div className={`${column.color} rounded-lg p-4 mb-4`}>
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-gray-900">{column.title}</h3>
                <div className="flex items-center gap-2">
                  <span className="bg-white px-2 py-1 rounded text-sm font-semibold text-gray-700">
                    {getTasksByStatus(column.id).length}
                  </span>
                  <button
                    onClick={() => openModal(column.id)}
                    className="p-1 hover:bg-white rounded transition"
                  >
                    <Plus className="w-5 h-5 text-gray-700" />
                  </button>
                </div>
              </div>
            </div>

            <div className="flex-1 space-y-3 min-h-[400px]">
              {getTasksByStatus(column.id).map((task) => (
                <TaskCard
                  key={task.id}
                  task={task}
                  onDragStart={handleDragStart}
                  onEdit={() => openModal(column.id, task)}
                  onDelete={handleDelete}
                />
              ))}
            </div>
          </div>
        ))}
      </div>

      {showModal && (
        <TaskModal
          projectId={projectId}
          status={currentStatus}
          task={editingTask}
          onClose={() => {
            setShowModal(false);
            setEditingTask(null);
          }}
          onSave={() => {
            loadTasks();
            setShowModal(false);
            setEditingTask(null);
          }}
        />
      )}
    </div>
  );
}

interface TaskCardProps {
  task: Task;
  onDragStart: (task: Task) => void;
  onEdit: () => void;
  onDelete: (id: string) => void;
}

function TaskCard({ task, onDragStart, onEdit, onDelete }: TaskCardProps) {
  const [showMenu, setShowMenu] = useState(false);

  return (
    <div
      draggable
      onDragStart={() => onDragStart(task)}
      className="bg-white border-2 border-gray-200 rounded-lg p-4 cursor-move hover:border-gray-300 transition group"
    >
      <div className="flex items-start gap-2">
        <GripVertical className="w-5 h-5 text-gray-400 flex-shrink-0 mt-0.5 opacity-0 group-hover:opacity-100 transition" />
        <div className="flex-1 min-w-0">
          <h4 className="font-semibold text-gray-900 mb-1">{task.title}</h4>
          {task.description && (
            <p className="text-sm text-gray-600 line-clamp-3">{task.description}</p>
          )}
        </div>
        <div className="relative">
          <button
            onClick={() => setShowMenu(!showMenu)}
            className="p-1 hover:bg-gray-100 rounded transition"
          >
            <MoreVertical className="w-4 h-4 text-gray-500" />
          </button>
          {showMenu && (
            <>
              <div
                className="fixed inset-0 z-10"
                onClick={() => setShowMenu(false)}
              />
              <div className="absolute right-0 mt-1 bg-white border border-gray-200 rounded-lg shadow-lg py-1 z-20 min-w-[120px]">
                <button
                  onClick={() => {
                    onEdit();
                    setShowMenu(false);
                  }}
                  className="w-full px-4 py-2 text-left text-sm hover:bg-gray-50 flex items-center gap-2"
                >
                  <Edit2 className="w-4 h-4" />
                  Editar
                </button>
                <button
                  onClick={() => {
                    onDelete(task.id);
                    setShowMenu(false);
                  }}
                  className="w-full px-4 py-2 text-left text-sm hover:bg-red-50 text-red-600 flex items-center gap-2"
                >
                  <Trash2 className="w-4 h-4" />
                  Excluir
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

interface TaskModalProps {
  projectId: string;
  status: 'todo' | 'doing' | 'done';
  task: Task | null;
  onClose: () => void;
  onSave: () => void;
}

function TaskModal({ projectId, status, task, onClose, onSave }: TaskModalProps) {
  const [title, setTitle] = useState(task?.title || '');
  const [description, setDescription] = useState(task?.description || '');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    if (task) {
      const { error } = await supabase
        .from('tasks')
        .update({ title, description, updated_at: new Date().toISOString() })
        .eq('id', task.id);

      if (!error) {
        onSave();
      }
    } else {
      const { data: existingTasks } = await supabase
        .from('tasks')
        .select('position')
        .eq('project_id', projectId)
        .eq('status', status)
        .order('position', { ascending: false })
        .limit(1);

      const newPosition = existingTasks && existingTasks.length > 0 ? existingTasks[0].position + 1 : 0;

      const { error } = await supabase
        .from('tasks')
        .insert({ project_id: projectId, title, description, status, position: newPosition });

      if (!error) {
        onSave();
      }
    }

    setLoading(false);
  };

  return (
    <>
      <div className="fixed inset-0 bg-black bg-opacity-50 z-40" onClick={onClose} />
      <div className="fixed inset-0 flex items-center justify-center z-50 p-4">
        <div className="bg-white rounded-xl shadow-2xl w-full max-w-lg p-6">
          <h3 className="text-xl font-bold text-gray-900 mb-4">
            {task ? 'Editar Tarefa' : 'Nova Tarefa'}
          </h3>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="taskTitle" className="block text-sm font-medium text-gray-700 mb-2">
                Título
              </label>
              <input
                id="taskTitle"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Digite o título da tarefa"
              />
            </div>

            <div>
              <label htmlFor="taskDescription" className="block text-sm font-medium text-gray-700 mb-2">
                Descrição
              </label>
              <textarea
                id="taskDescription"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                rows={4}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
                placeholder="Descreva a tarefa (opcional)"
              />
            </div>

            <div className="flex gap-3 pt-2">
              <button
                type="submit"
                disabled={loading}
                className="flex-1 bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 transition font-medium disabled:opacity-50"
              >
                {loading ? 'Salvando...' : task ? 'Atualizar' : 'Criar'}
              </button>
              <button
                type="button"
                onClick={onClose}
                className="px-6 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition font-medium"
              >
                Cancelar
              </button>
            </div>
          </form>
        </div>
      </div>
    </>
  );
}
