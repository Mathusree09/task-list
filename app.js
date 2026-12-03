const STORAGE_KEY = 'practice-tasks';
const VALID_CATEGORIES = new Set(['General', 'Work', 'Personal', 'Study']);

const form = document.getElementById('form');
const input = document.getElementById('text');
const categorySelect = document.getElementById('category');
const list = document.getElementById('list');
const messageEl = document.getElementById('message');
const charCountEl = document.getElementById('char-count');
const totalCountEl = document.getElementById('total-count');
const activeCountEl = document.getElementById('active-count');
const completedCountEl = document.getElementById('completed-count');
const clearCompletedBtn = document.getElementById('clear-completed');
const emptyStateEl = document.getElementById('empty-state');
const emptyTitleEl = document.getElementById('empty-title');
const emptyCopyEl = document.getElementById('empty-copy');
const filterButtons = Array.from(document.querySelectorAll('.filter-btn'));

let currentFilter = 'all';
let tasks = load();

function createTaskId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `task-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function normalizeTask(item) {
  if (typeof item === 'string') {
    const trimmed = item.trim();
    if (!trimmed) return null;
    return {
      id: createTaskId(),
      text: trimmed.slice(0, 200),
      completed: false,
      category: 'General',
    };
  }

  if (item && typeof item === 'object' && typeof item.text === 'string') {
    const trimmed = item.text.trim();
    if (!trimmed) return null;
    return {
      id: typeof item.id === 'string' && item.id ? item.id : createTaskId(),
      text: trimmed.slice(0, 200),
      completed: Boolean(item.completed),
      category: VALID_CATEGORIES.has(item.category) ? item.category : 'General',
    };
  }

  return null;
}

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map(normalizeTask).filter(Boolean);
  } catch {
    setMessage('Could not load previously saved tasks. Starting with an empty list.', 'error');
    return [];
  }
}

function save() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
    return true;
  } catch {
    setMessage('Unable to save tasks to browser storage.', 'error');
    return false;
  }
}

function setMessage(text, tone = 'info') {
  messageEl.textContent = text;
  messageEl.className = text ? `message is-${tone}` : 'message';
}

function updateCharCount() {
  charCountEl.textContent = `${input.value.length} / 200`;
}

function getVisibleTasks() {
  if (currentFilter === 'active') {
    return tasks.filter((task) => !task.completed);
  }
  if (currentFilter === 'completed') {
    return tasks.filter((task) => task.completed);
  }
  return tasks;
}

function updateSummary() {
  const total = tasks.length;
  const completed = tasks.filter((task) => task.completed).length;
  const active = total - completed;

  totalCountEl.textContent = String(total);
  activeCountEl.textContent = String(active);
  completedCountEl.textContent = String(completed);
  clearCompletedBtn.disabled = completed === 0;
}

function updateEmptyState(visibleCount) {
  if (visibleCount > 0) {
    emptyStateEl.hidden = true;
    return;
  }

  emptyStateEl.hidden = false;

  if (tasks.length === 0) {
    emptyTitleEl.textContent = 'No tasks yet';
    emptyCopyEl.textContent = 'Add a task above to get started. Your list stays saved in this browser.';
  } else if (currentFilter === 'active') {
    emptyTitleEl.textContent = 'All caught up';
    emptyCopyEl.textContent = 'There are no active tasks remaining.';
  } else if (currentFilter === 'completed') {
    emptyTitleEl.textContent = 'No completed tasks';
    emptyCopyEl.textContent = 'Check off a task to see it listed here.';
  }
}

function render() {
  list.replaceChildren();
  const visibleTasks = getVisibleTasks();

  visibleTasks.forEach((task) => {
    const row = document.createElement('li');
    row.className = task.completed ? 'task-item is-completed' : 'task-item';

    const main = document.createElement('div');
    main.className = 'task-main';

    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.className = 'task-checkbox';
    checkbox.checked = task.completed;
    checkbox.setAttribute('aria-label', `Mark "${task.text}" as ${task.completed ? 'active' : 'completed'}`);
    checkbox.addEventListener('change', () => {
      task.completed = checkbox.checked;
      save();
      render();
      setMessage(
        task.completed ? `Marked "${task.text}" as completed.` : `Marked "${task.text}" as active.`,
        'info'
      );
    });

    const content = document.createElement('div');
    content.className = 'task-content';

    const textSpan = document.createElement('span');
    textSpan.className = 'task-text';
    textSpan.textContent = task.text;

    const badge = document.createElement('span');
    badge.className = 'category-badge';
    badge.dataset.category = task.category;
    badge.textContent = task.category;

    const deleteButton = document.createElement('button');
    deleteButton.type = 'button';
    deleteButton.className = 'delete-btn';
    deleteButton.textContent = 'Delete';
    deleteButton.setAttribute('aria-label', `Delete "${task.text}"`);
    deleteButton.addEventListener('click', () => {
      tasks = tasks.filter((item) => item.id !== task.id);
      save();
      render();
      setMessage(`Deleted "${task.text}".`, 'info');
    });

    content.append(textSpan, badge);
    main.append(checkbox, content);
    row.append(main, deleteButton);
    list.append(row);
  });

  updateSummary();
  updateEmptyState(visibleTasks.length);
}

form.addEventListener('submit', (event) => {
  event.preventDefault();
  const text = input.value.trim();

  if (!text) {
    setMessage('Please enter a non-blank task before adding.', 'error');
    input.value = '';
    updateCharCount();
    input.focus();
    return;
  }

  const category = VALID_CATEGORIES.has(categorySelect.value) ? categorySelect.value : 'General';
  tasks.push({
    id: createTaskId(),
    text,
    completed: false,
    category,
  });

  if (currentFilter === 'completed') {
    setActiveFilter('all');
  }

  save();
  input.value = '';
  updateCharCount();
  render();
  setMessage(`Added "${text}".`, 'success');
  input.focus();
});

input.addEventListener('input', () => {
  updateCharCount();
  if (messageEl.classList.contains('is-error') && input.value.trim()) {
    setMessage('');
  }
});

function setActiveFilter(filter) {
  currentFilter = filter;
  filterButtons.forEach((button) => {
    const active = button.dataset.filter === filter;
    button.classList.toggle('is-active', active);
    button.setAttribute('aria-pressed', String(active));
  });
}

filterButtons.forEach((button) => {
  button.addEventListener('click', () => {
    setActiveFilter(button.dataset.filter);
    render();
  });
});

clearCompletedBtn.addEventListener('click', () => {
  const beforeCount = tasks.length;
  tasks = tasks.filter((task) => !task.completed);
  const removed = beforeCount - tasks.length;
  if (removed === 0) return;

  save();
  render();
  setMessage(`Cleared ${removed} completed ${removed === 1 ? 'task' : 'tasks'}.`, 'info');
});

updateCharCount();
render();
