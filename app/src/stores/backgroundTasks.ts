import { create, type StoreApi } from 'zustand';
import { setDownloadTaskStoreGate } from '../services/download';
import { BACKGROUND_TASKS } from '../lib/zmninja-ng-constants';

export type TaskType = 'download' | 'upload' | 'sync' | 'export';

/** `handed_off`: the app could not finish the task itself and passed it to the
 *  browser (a web download opened in a new tab), so it cannot claim success. */
export type TaskStatus = 'pending' | 'in_progress' | 'completed' | 'failed' | 'cancelled' | 'handed_off';

export interface BackgroundTask {
  id: string;
  type: TaskType;
  status: TaskStatus;
  progress: number; // 0-100
  metadata: {
    title: string;
    description?: string;
    fileSize?: number;
    bytesProcessed?: number;
    /** Assistant model download tasks (`lib/assistant/model-download.ts`) tag
     *  their task with the model id so `AssistantSection` can match a task
     *  back to the currently selected model without relying on `description`
     *  (which is also the model id today, but isn't guaranteed to stay that
     *  way). */
    modelId?: string;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    [key: string]: any; // Allow type-specific metadata
  };
  error?: Error;
  createdAt: number;
  completedAt?: number;
  // For cancellable tasks
  cancelFn?: () => void;
}

export interface BackgroundTasksState {
  tasks: BackgroundTask[];
  drawerState: 'hidden' | 'badge' | 'collapsed' | 'expanded';

  // Actions
  addTask: (task: Omit<BackgroundTask, 'id' | 'createdAt' | 'status' | 'progress'>) => string;
  updateProgress: (taskId: string, progress: number, bytesProcessed?: number) => void;
  updateTaskMetadata: (taskId: string, metadata: Partial<BackgroundTask['metadata']>) => void;
  completeTask: (taskId: string) => void;
  handOffTask: (taskId: string) => void;
  failTask: (taskId: string, error: Error) => void;
  cancelTask: (taskId: string) => void;
  removeTask: (taskId: string) => void;
  clearCompleted: () => void;
  setDrawerState: (state: 'hidden' | 'badge' | 'collapsed' | 'expanded') => void;

  // Computed
  activeTasks: () => BackgroundTask[];
  completedTasks: () => BackgroundTask[];
  hasActiveTasks: () => boolean;
}

let taskIdCounter = 0;

const TERMINAL_STATUSES: ReadonlySet<TaskStatus> = new Set(['completed', 'failed', 'cancelled', 'handed_off']);

export const isTerminal = (task: BackgroundTask) => TERMINAL_STATUSES.has(task.status);

// Evict the oldest terminal tasks beyond the retention cap. Tasks are stored
// in creation order, so the first terminal entries are the oldest. Active
// (pending/in_progress) tasks are never evicted.
function trimTerminalTasks(tasks: BackgroundTask[]): BackgroundTask[] {
  let excess = tasks.filter(isTerminal).length - BACKGROUND_TASKS.maxRetainedTerminalTasks;
  if (excess <= 0) {
    return tasks;
  }
  return tasks.filter((task) => {
    if (excess > 0 && isTerminal(task)) {
      excess--;
      return false;
    }
    return true;
  });
}

// Ends a task the app finished (completed) or passed to the browser
// (handed_off), then minimizes the drawer to its badge when nothing is left running.
function finishTask(
  set: StoreApi<BackgroundTasksState>['setState'],
  get: StoreApi<BackgroundTasksState>['getState'],
  taskId: string,
  status: 'completed' | 'handed_off'
) {
  set((state) => ({
    tasks: trimTerminalTasks(
      state.tasks.map((task) =>
        task.id === taskId ? { ...task, status, progress: 100, completedAt: Date.now() } : task
      )
    ),
  }));

  if (get().activeTasks().length === 0) {
    set({ drawerState: 'badge' });
  }
}

export const useBackgroundTasks = create<BackgroundTasksState>((set, get) => ({
  tasks: [],
  drawerState: 'hidden',

  addTask: (task) => {
    const id = `task-${Date.now()}-${taskIdCounter++}`;
    const newTask: BackgroundTask = {
      ...task,
      id,
      status: 'pending',
      progress: 0,
      createdAt: Date.now(),
    };

    set((state) => ({
      tasks: trimTerminalTasks([...state.tasks, newTask]),
      drawerState: 'expanded', // Auto-expand when task is added
    }));

    return id;
  },

  updateProgress: (taskId, progress, bytesProcessed) => {
    set((state) => ({
      tasks: state.tasks.map((task) =>
        task.id === taskId
          ? {
              ...task,
              status: 'in_progress',
              progress: Math.min(100, Math.max(0, progress)),
              metadata: bytesProcessed
                ? { ...task.metadata, bytesProcessed }
                : task.metadata,
            }
          : task
      ),
    }));
  },

  updateTaskMetadata: (taskId, metadata) => {
    set((state) => ({
      tasks: state.tasks.map((task) =>
        task.id === taskId
          ? { ...task, metadata: { ...task.metadata, ...metadata } }
          : task
      ),
    }));
  },

  completeTask: (taskId) => finishTask(set, get, taskId, 'completed'),

  handOffTask: (taskId) => finishTask(set, get, taskId, 'handed_off'),

  failTask: (taskId, error) => {
    set((state) => ({
      tasks: trimTerminalTasks(
        state.tasks.map((task) =>
          task.id === taskId
            ? {
                ...task,
                status: 'failed' as const,
                error,
                completedAt: Date.now(),
              }
            : task
        )
      ),
    }));
  },

  cancelTask: (taskId) => {
    const task = get().tasks.find((t) => t.id === taskId);
    if (task?.cancelFn) {
      task.cancelFn();
    }

    set((state) => ({
      tasks: trimTerminalTasks(
        state.tasks.map((t) =>
          t.id === taskId
            ? {
                ...t,
                status: 'cancelled' as const,
                completedAt: Date.now(),
              }
            : t
        )
      ),
    }));
  },

  removeTask: (taskId) => {
    set((state) => ({
      tasks: state.tasks.filter((task) => task.id !== taskId),
    }));

    // Hide drawer if no tasks remain
    if (get().tasks.length === 0) {
      set({ drawerState: 'hidden' });
    }
  },

  clearCompleted: () => {
    set((state) => ({
      tasks: state.tasks.filter((task) => !isTerminal(task)),
    }));

    // Hide drawer if no tasks remain
    if (get().tasks.length === 0) {
      set({ drawerState: 'hidden' });
    }
  },

  setDrawerState: (drawerState) => {
    set({ drawerState });
  },

  // Computed getters
  activeTasks: () => {
    return get().tasks.filter(
      (task) => task.status === 'pending' || task.status === 'in_progress'
    );
  },

  completedTasks: () => {
    return get().tasks.filter(isTerminal);
  },

  hasActiveTasks: () => {
    return get().activeTasks().length > 0;
  },
}));

// Service boundary: services/download.ts may not statically import a store, so
// it takes the accessor instead. Injected here, the same direction as
// stores/notifications.ts injecting the push service's gates. AppLayout mounts
// BackgroundTaskDrawer, which keeps this module loaded for the whole session.
setDownloadTaskStoreGate(() => useBackgroundTasks.getState());
