import { supabase } from './supabaseClient';
import type { OrbitEvent, Project, Task, TaskStatus } from '../domain/models';
import type { RecurrenceRule } from '../domain/reminders';

export interface NewProject {
  name: string;
  description: string;
  color: string;
}

export interface NewTask {
  project_id: string;
  title: string;
  description: string;
  priority: Task['priority'];
  status: TaskStatus;
  estimated_due_at: string | null;
}

export interface NewEvent {
  reminder_override_minutes: number[] | null;
  recurrence_rule: RecurrenceRule | null;
  reminder_at: string | null;
  title: string;
  description: string;
  starts_at: string;
  project_id: string | null;
}

export interface OrbitRepository {
  listProjects(): Promise<Project[]>;
  createProject(userId: string, input: NewProject): Promise<Project>;
  updateProject(projectId: string, userId: string, input: Pick<NewProject, 'name' | 'description'>): Promise<void>;
  deleteProject(projectId: string): Promise<void>;
  restoreProject(projectId: string): Promise<void>;
  deleteProjectPermanently(projectId: string): Promise<void>;
  listTasks(): Promise<Task[]>;
  createTask(userId: string, input: NewTask): Promise<Task>;
  updateTaskStatus(taskId: string, status: TaskStatus, resolution: string): Promise<void>;
  deleteTask(taskId: string): Promise<void>;
  restoreTask(taskId: string): Promise<void>;
  deleteTaskPermanently(taskId: string): Promise<void>;
  updateTask(taskId: string, input: NewTask): Promise<void>;
  deleteTasks(projectId: string): Promise<void>;
  listEvents(): Promise<OrbitEvent[]>;
  createEvent(userId: string, input: NewEvent): Promise<OrbitEvent>;
  updateEvent(eventId: string, userId: string, input: NewEvent): Promise<OrbitEvent>;
  deleteEvent(eventId: string): Promise<void>;
  restoreEvent(eventId: string): Promise<void>;
  deleteEventPermanently(eventId: string): Promise<void>;
}

function throwOnError(error: { message: string } | null): void {
  if (error) throw new Error(error.message);
}

export const orbitRepository: OrbitRepository = {
  async listProjects() {
    const { data, error } = await supabase.from('projects').select('*').order('created_at');
    throwOnError(error);
    return (data ?? []) as Project[];
  },

  async createProject(userId, input) {
    const { data, error } = await supabase
      .from('projects')
      .insert({ ...input, owner_id: userId })
      .select('*')
      .single();
    throwOnError(error);
    return data as Project;
  },

  async updateProject(projectId, userId, input) {
    const { error } = await supabase.from('projects').update(input).eq('id', projectId).eq('owner_id', userId).is('deleted_at', null).select('id').single();
    throwOnError(error);
  },

  async deleteProject(projectId) {
    const { error } = await supabase.from('projects').update({ deleted_at: new Date().toISOString() }).eq('id', projectId).is('deleted_at', null);
    throwOnError(error);
  },

  async restoreProject(projectId) {
    const { error } = await supabase.from('projects').update({ deleted_at: null }).eq('id', projectId).not('deleted_at', 'is', null);
    throwOnError(error);
  },

  async deleteProjectPermanently(projectId) {
    const { error } = await supabase.from('projects').delete().eq('id', projectId).not('deleted_at', 'is', null);
    throwOnError(error);
  },

  async listTasks() {
    const { data, error } = await supabase.from('tasks').select('*').order('created_at', { ascending: false });
    throwOnError(error);
    return (data ?? []) as Task[];
  },

  async createTask(userId, input) {
    const { data, error } = await supabase
      .from('tasks')
      .insert({ ...input, owner_id: userId })
      .select('*')
      .single();
    throwOnError(error);
    return data as Task;
  },

  async updateTaskStatus(taskId, status, resolution) {
    if ((status === 'Finalizado' || status === 'En revisión') && !resolution.trim()) {
      throw new Error('Debes registrar una resolución o motivo del impedimento.');
    }
    const { error } = await supabase.from('tasks').update({
      status,
      resolution: resolution.trim(),
      completed_at: status === 'Finalizado' ? new Date().toISOString() : null,
    }).eq('id', taskId);
    throwOnError(error);
  },

  async deleteTask(taskId) {
    const { error } = await supabase.from('tasks').update({ deleted_at: new Date().toISOString() }).eq('id', taskId);
    throwOnError(error);
  },

  async restoreTask(taskId) {
    const { error } = await supabase.from('tasks').update({ deleted_at: null }).eq('id', taskId);
    throwOnError(error);
  },

  async deleteTaskPermanently(taskId) {
    const { error } = await supabase.from('tasks').delete().eq('id', taskId).not('deleted_at', 'is', null);
    throwOnError(error);
  },

  async updateTask(taskId, input) {
    const { error } = await supabase.from('tasks').update({ ...input, updated_at: new Date().toISOString() }).eq('id', taskId).is('deleted_at', null);
    throwOnError(error);
  },

  async deleteTasks(projectId) {
    const { error } = await supabase.from('tasks').update({ deleted_at: new Date().toISOString() }).eq('project_id', projectId).is('deleted_at', null);
    throwOnError(error);
  },

  async listEvents() {
    const { data, error } = await supabase.from('events').select('*').order('starts_at');
    throwOnError(error);
    return (data ?? []) as OrbitEvent[];
  },

  async createEvent(userId, input) {
    const { data, error } = await supabase
      .from('events')
      .insert({ ...input, owner_id: userId })
      .select('*')
      .single();
    throwOnError(error);
    return data as OrbitEvent;
  },

  async updateEvent(eventId, userId, input) {
    const { data, error } = await supabase
      .from('events')
      .update({ ...input, updated_at: new Date().toISOString() })
      .eq('id', eventId)
      .eq('owner_id', userId)
      .select('*')
      .single();
    throwOnError(error);
    return data as OrbitEvent;
  },

  async deleteEvent(eventId) {
    const { error } = await supabase.from('events').update({ deleted_at: new Date().toISOString() }).eq('id', eventId).is('deleted_at', null);
    throwOnError(error);
  },

  async restoreEvent(eventId) {
    const { error } = await supabase.from('events').update({ deleted_at: null }).eq('id', eventId).not('deleted_at', 'is', null);
    throwOnError(error);
  },

  async deleteEventPermanently(eventId) {
    const { error } = await supabase.from('events').delete().eq('id', eventId).not('deleted_at', 'is', null);
    throwOnError(error);
  },
};
