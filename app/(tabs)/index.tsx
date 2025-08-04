import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  RefreshControl,
  Alert,
} from 'react-native';
import { Task, TaskFormData, TaskFilter, TaskSort } from '../../types/task';
import { TaskService } from '../../services/taskService';
import { TaskCard } from '../../components/TaskCard';
import { TaskModal } from '../../components/TaskModal';

export default function HomeScreen() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [filteredTasks, setFilteredTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [modalMode, setModalMode] = useState<'add' | 'edit'>('add');
  const [filter, setFilter] = useState<TaskFilter>('all');
  const [sortBy, setSortBy] = useState<TaskSort>('created');

  // Charger les tâches au démarrage
  useEffect(() => {
    loadTasks();
  }, []);

  // Filtrer et trier les tâches quand les données changent
  useEffect(() => {
    let filtered = TaskService.filterTasks(tasks, filter);
    filtered = TaskService.sortTasks(filtered, sortBy);
    setFilteredTasks(filtered);
  }, [tasks, filter, sortBy]);

  const loadTasks = async () => {
    try {
      setLoading(true);
      const loadedTasks = await TaskService.getAllTasks();
      setTasks(loadedTasks);
    } catch (error) {
      Alert.alert('Erreur', 'Impossible de charger les tâches');
    } finally {
      setLoading(false);
    }
  };

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await loadTasks();
    setRefreshing(false);
  }, []);

  const handleAddTask = () => {
    setEditingTask(null);
    setModalMode('add');
    setModalVisible(true);
  };

  const handleEditTask = (task: Task) => {
    setEditingTask(task);
    setModalMode('edit');
    setModalVisible(true);
  };

  const handleSaveTask = async (taskData: TaskFormData) => {
    try {
      if (modalMode === 'add') {
        const newTask = await TaskService.addTask(taskData);
        setTasks(prev => [...prev, newTask]);
      } else if (editingTask) {
        const updatedTask = await TaskService.updateTask(editingTask.id, taskData);
        if (updatedTask) {
          setTasks(prev => prev.map(task =>
            task.id === editingTask.id ? updatedTask : task
          ));
        }
      }
    } catch (error) {
      Alert.alert('Erreur', 'Impossible de sauvegarder la tâche');
    }
  };

  const handleToggleComplete = async (id: string) => {
    try {
      const updatedTask = await TaskService.toggleTaskCompletion(id);
      if (updatedTask) {
        setTasks(prev => prev.map(task =>
          task.id === id ? updatedTask : task
        ));
      }
    } catch (error) {
      Alert.alert('Erreur', 'Impossible de modifier la tâche');
    }
  };

  const handleDeleteTask = async (id: string) => {
    try {
      const success = await TaskService.deleteTask(id);
      if (success) {
        setTasks(prev => prev.filter(task => task.id !== id));
      }
    } catch (error) {
      Alert.alert('Erreur', 'Impossible de supprimer la tâche');
    }
  };

  const getFilterButtonStyle = (filterType: TaskFilter) => [
    styles.filterButton,
    filter === filterType && styles.filterButtonActive,
  ];

  const getFilterTextStyle = (filterType: TaskFilter) => [
    styles.filterText,
    filter === filterType && styles.filterTextActive,
  ];

  const renderEmptyState = () => (
    <View style={styles.emptyState}>
      <Text style={styles.emptyStateIcon}>📝</Text>
      <Text style={styles.emptyStateTitle}>Aucune tâche</Text>
      <Text style={styles.emptyStateText}>
        {filter === 'all'
          ? 'Commencez par ajouter votre première tâche !'
          : `Aucune tâche ${filter === 'active' ? 'active' : 'terminée'}`}
      </Text>
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#FFFFFF" />

      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.headerTitle}>Mes Tâches</Text>
          <Text style={styles.headerSubtitle}>
            {tasks.length} tâche{tasks.length !== 1 ? 's' : ''} au total
          </Text>
        </View>
        <TouchableOpacity style={styles.addButton} onPress={handleAddTask}>
          <Text style={styles.addButtonText}>+</Text>
        </TouchableOpacity>
      </View>

      {/* Filtres */}
      <View style={styles.filtersContainer}>
        <TouchableOpacity
          style={getFilterButtonStyle('all')}
          onPress={() => setFilter('all')}
        >
          <Text style={getFilterTextStyle('all')}>Toutes</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={getFilterButtonStyle('active')}
          onPress={() => setFilter('active')}
        >
          <Text style={getFilterTextStyle('active')}>Actives</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={getFilterButtonStyle('completed')}
          onPress={() => setFilter('completed')}
        >
          <Text style={getFilterTextStyle('completed')}>Terminées</Text>
        </TouchableOpacity>
      </View>

      {/* Liste des tâches */}
      <FlatList
        data={filteredTasks}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <TaskCard
            task={item}
            onToggleComplete={handleToggleComplete}
            onEdit={handleEditTask}
            onDelete={handleDeleteTask}
          />
        )}
        contentContainerStyle={filteredTasks.length === 0 ? styles.emptyContainer : styles.listContainer}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        ListEmptyComponent={renderEmptyState}
      />

      {/* Modal d'ajout/édition */}
      <TaskModal
        visible={modalVisible}
        onClose={() => setModalVisible(false)}
        onSave={handleSaveTask}
        task={editingTask}
        mode={modalMode}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8F9FA',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E9ECEF',
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#2C3E50',
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#7F8C8D',
    marginTop: 2,
  },
  addButton: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#007AFF',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#007AFF',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  addButtonText: {
    fontSize: 24,
    color: '#FFFFFF',
    fontWeight: 'bold',
  },
  filtersContainer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E9ECEF',
  },
  filterButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    marginRight: 12,
    backgroundColor: '#F8F9FA',
    borderWidth: 1,
    borderColor: '#E9ECEF',
  },
  filterButtonActive: {
    backgroundColor: '#007AFF',
    borderColor: '#007AFF',
  },
  filterText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6C757D',
  },
  filterTextActive: {
    color: '#FFFFFF',
  },
  listContainer: {
    paddingVertical: 8,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyState: {
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  emptyStateIcon: {
    fontSize: 64,
    marginBottom: 16,
  },
  emptyStateTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#2C3E50',
    marginBottom: 8,
  },
  emptyStateText: {
    fontSize: 16,
    color: '#7F8C8D',
    textAlign: 'center',
    lineHeight: 24,
  },
});
