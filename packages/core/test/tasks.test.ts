import { describe, it, expect } from 'vitest';
import { createTask, validateTaskName, addTask, findTask, assignTask } from '../src/tasks.js';

describe('tasks', () => {
  it('validates name', () => {
    expect(validateTaskName(' fix-login-bug ')).toBe('fix-login-bug');
    expect(() => validateTaskName('  ')).toThrow();
  });
  it('creates task with id', () => {
    const t = createTask('fix-login-bug');
    expect(t.id).toBeTruthy();
    expect(t.name).toBe('fix-login-bug');
  });
  it('addTask dedupes by name', () => {
    const { tasks, task } = addTask([], 'a');
    expect(tasks).toHaveLength(1);
    expect(() => addTask(tasks, 'A')).toThrow();
    expect(findTask(tasks, 'a')?.id).toBe(task.id);
  });
  it('assignTask sets/clears taskId', () => {
    const e = assignTask({ content: 'x' }, 'task-1');
    expect(e.taskId).toBe('task-1');
    const cleared = assignTask(e, '');
    expect(cleared.taskId).toBeUndefined();
  });
});
