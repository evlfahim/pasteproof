export interface Task {
  id: string;
  name: string;
  createdAt: string;
}

export function validateTaskName(name: unknown): string {
  if (typeof name !== 'string') throw new Error('Task name must be a string');
  const trimmed = name.trim();
  if (!trimmed) throw new Error('Task name is required');
  if (trimmed.length > 120) throw new Error('Task name too long (max 120 chars)');
  return trimmed;
}

export function createTask(name: string, id?: string, createdAt?: string): Task {
  return {
    id: id ?? crypto.randomUUID(),
    name: validateTaskName(name),
    createdAt: createdAt ?? new Date().toISOString(),
  };
}

export function findTask(tasks: Task[], idOrName: string): Task | undefined {
  const q = idOrName.trim().toLowerCase();
  return tasks.find(t => t.id === idOrName || t.name.toLowerCase() === q);
}

export function addTask(tasks: Task[], name: string): { tasks: Task[]; task: Task } {
  const task = createTask(name);
  if (tasks.some(t => t.name.toLowerCase() === task.name.toLowerCase())) {
    throw new Error(`Task "${task.name}" already exists`);
  }
  return { tasks: [...tasks, task], task };
}

export function assignTask<T extends { taskId?: string }>(entry: T, taskId: string | undefined): T {
  if (taskId === undefined || taskId === null || String(taskId).trim() === '') {
    const { taskId: _omit, ...rest } = entry as T & { taskId?: string };
    return rest as T;
  }
  return { ...entry, taskId: String(taskId).trim() };
}
