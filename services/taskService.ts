import AsyncStorage from '@react-native-async-storage/async-storage';
import { Task, TaskFormData } from '../types/task';

const TASKS_STORAGE_KEY = '@tasks';

export class TaskService {
  // Récupérer toutes les tâches
  static async getAllTasks(): Promise<Task[]> {
    try {
      const tasksJson = await AsyncStorage.getItem(TASKS_STORAGE_KEY);
      if (tasksJson) {
        const tasks = JSON.parse(tasksJson);
        // Convertir les dates string en objets Date
        return tasks.map((task: any) => ({
          ...task,
          createdAt: new Date(task.createdAt),
          updatedAt: new Date(task.updatedAt),
          dueDate: task.dueDate ? new Date(task.dueDate) : undefined,
        }));
      }
      return [];
    } catch (error) {
      console.error('Erreur lors de la récupération des tâches:', error);
      return [];
    }
  }

  // Sauvegarder toutes les tâches
  static async saveTasks(tasks: Task[]): Promise<void> {
    try {
      const tasksJson = JSON.stringify(tasks);
      await AsyncStorage.setItem(TASKS_STORAGE_KEY, tasksJson);
    } catch (error) {
      console.error('Erreur lors de la sauvegarde des tâches:', error);
      throw error;
    }
  }

  // Ajouter une nouvelle tâche
  static async addTask(taskData: TaskFormData): Promise<Task> {
    try {
      const tasks = await this.getAllTasks();
      const newTask: Task = {
        id: this.generateId(),
        ...taskData,
        completed: false,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
      
      tasks.push(newTask);
      await this.saveTasks(tasks);
      return newTask;
    } catch (error) {
      console.error('Erreur lors de l\'ajout de la tâche:', error);
      throw error;
    }
  }

  // Mettre à jour une tâche
  static async updateTask(id: string, updates: Partial<TaskFormData>): Promise<Task | null> {
    try {
      const tasks = await this.getAllTasks();
      const taskIndex = tasks.findIndex(task => task.id === id);
      
      if (taskIndex === -1) {
        return null;
      }

      tasks[taskIndex] = {
        ...tasks[taskIndex],
        ...updates,
        updatedAt: new Date(),
      };

      await this.saveTasks(tasks);
      return tasks[taskIndex];
    } catch (error) {
      console.error('Erreur lors de la mise à jour de la tâche:', error);
      throw error;
    }
  }

  // Basculer le statut de completion d'une tâche
  static async toggleTaskCompletion(id: string): Promise<Task | null> {
    try {
      const tasks = await this.getAllTasks();
      const taskIndex = tasks.findIndex(task => task.id === id);
      
      if (taskIndex === -1) {
        return null;
      }

      tasks[taskIndex].completed = !tasks[taskIndex].completed;
      tasks[taskIndex].updatedAt = new Date();

      await this.saveTasks(tasks);
      return tasks[taskIndex];
    } catch (error) {
      console.error('Erreur lors du basculement du statut:', error);
      throw error;
    }
  }

  // Supprimer une tâche
  static async deleteTask(id: string): Promise<boolean> {
    try {
      const tasks = await this.getAllTasks();
      const filteredTasks = tasks.filter(task => task.id !== id);
      
      if (filteredTasks.length === tasks.length) {
        return false; // Tâche non trouvée
      }

      await this.saveTasks(filteredTasks);
      return true;
    } catch (error) {
      console.error('Erreur lors de la suppression de la tâche:', error);
      throw error;
    }
  }

  // Générer un ID unique
  private static generateId(): string {
    return Date.now().toString(36) + Math.random().toString(36).substr(2);
  }

  // Filtrer les tâches
  static filterTasks(tasks: Task[], filter: 'all' | 'active' | 'completed'): Task[] {
    switch (filter) {
      case 'active':
        return tasks.filter(task => !task.completed);
      case 'completed':
        return tasks.filter(task => task.completed);
      default:
        return tasks;
    }
  }

  // Trier les tâches
  static sortTasks(tasks: Task[], sortBy: 'created' | 'priority' | 'dueDate' | 'alphabetical'): Task[] {
    const sortedTasks = [...tasks];
    
    switch (sortBy) {
      case 'created':
        return sortedTasks.sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
      case 'priority':
        const priorityOrder = { high: 3, medium: 2, low: 1 };
        return sortedTasks.sort((a, b) => priorityOrder[b.priority] - priorityOrder[a.priority]);
      case 'dueDate':
        return sortedTasks.sort((a, b) => {
          if (!a.dueDate && !b.dueDate) return 0;
          if (!a.dueDate) return 1;
          if (!b.dueDate) return -1;
          return a.dueDate.getTime() - b.dueDate.getTime();
        });
      case 'alphabetical':
        return sortedTasks.sort((a, b) => a.title.localeCompare(b.title));
      default:
        return sortedTasks;
    }
  }
}
