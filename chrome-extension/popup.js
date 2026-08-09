// Fill these in with your Supabase project's values (same ones from .env.local).
const SUPABASE_URL = "https://howqbwnbqkjzsjmxpyhm.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imhvd3Fid25icWtqenNqbXhweWhtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODQ4MjQ0NjUsImV4cCI6MjEwMDQwMDQ2NX0.qLSYPLFI6HDOK721ZFVdkKPv5b5r6s8_yCKdwaRIjso";

const loginView = document.getElementById("login-view");
const addView = document.getElementById("add-view");
const loginError = document.getElementById("login-error");
const addError = document.getElementById("add-error");
const addSuccess = document.getElementById("add-success");
const userEmailLabel = document.getElementById("user-email");

function showError(el, message) {
  el.textContent = message;
  el.classList.remove("hidden");
}

function clearMessages() {
  loginError.classList.add("hidden");
  addError.classList.add("hidden");
  addSuccess.classList.add("hidden");
}

// Chrome extension storage persists the session between popup opens,
// since the extension has no access to the web app's browser cookies
// (different origin/storage context entirely).
function getSession() {
  return new Promise((resolve) => {
    chrome.storage.local.get(["session"], (result) => {
      resolve(result.session || null);
    });
  });
}

function setSession(session) {
  return new Promise((resolve) => {
    chrome.storage.local.set({ session }, resolve);
  });
}

function clearSession() {
  return new Promise((resolve) => {
    chrome.storage.local.remove(["session"], resolve);
  });
}

async function login(email, password) {
  // This hits Supabase's Auth API directly — the same endpoint
  // supabase-js's signInWithPassword() calls under the hood.
  const response = await fetch(
    `${SUPABASE_URL}/auth/v1/token?grant_type=password`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        apikey: SUPABASE_ANON_KEY,
      },
      body: JSON.stringify({ email, password }),
    }
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error_description || data.msg || "Login failed");
  }

  return {
    access_token: data.access_token,
    user: data.user,
  };
}

async function addTask(session, title) {
  // Direct call to Supabase's auto-generated REST API (PostgREST).
  // The Authorization header carries the user's access token, so
  // Row Level Security evaluates auth.uid() against this same user —
  // the insert is only allowed because the RLS policy checks
  // auth.uid() = user_id, exactly like it does from the web app.
  const response = await fetch(`${SUPABASE_URL}/rest/v1/tasks`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${session.access_token}`,
      Prefer: "return=minimal",
    },
    body: JSON.stringify({
      title,
      user_id: session.user.id,
      status: "todo",
    }),
  });

  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new Error(data.message || "Failed to add task");
  }
}

async function fetchRecentTasks(session, limit = 10) {
  // Pinned tasks first, then most recent — same ordering as the web app.
  const url =
    `${SUPABASE_URL}/rest/v1/tasks` +
    `?select=id,title,status,is_pinned` +
    `&order=is_pinned.desc,created_at.desc` +
    `&limit=${limit}`;

  const response = await fetch(url, {
    headers: {
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${session.access_token}`,
    },
  });

  if (!response.ok) {
    throw new Error("Failed to load tasks");
  }

  return response.json();
}

async function togglePin(session, taskId, isPinned) {
  const response = await fetch(
    `${SUPABASE_URL}/rest/v1/tasks?id=eq.${taskId}`,
    {
      method: "PATCH",
      headers: {
        "Content-Type": "application/json",
        apikey: SUPABASE_ANON_KEY,
        Authorization: `Bearer ${session.access_token}`,
        Prefer: "return=minimal",
      },
      body: JSON.stringify({ is_pinned: isPinned }),
    }
  );

  if (!response.ok) {
    throw new Error("Failed to update pin");
  }
}

function showAddView(session) {
  loginView.classList.add("hidden");
  addView.classList.remove("hidden");
  userEmailLabel.textContent = session.user.email;
  loadTaskList(session);
}

const STATUS_LABELS = { todo: "To Do", in_progress: "In Progress", done: "Done" };

async function loadTaskList(session) {
  const listEl = document.getElementById("task-list");
  try {
    const tasks = await fetchRecentTasks(session);
    renderTaskList(session, tasks);
  } catch (err) {
    listEl.innerHTML = "";
    showError(addError, err.message);
  }
}

function renderTaskList(session, tasks) {
  const listEl = document.getElementById("task-list");
  listEl.innerHTML = "";

  if (tasks.length === 0) {
    const li = document.createElement("li");
    li.id = "task-list-empty";
    li.textContent = "No tasks yet.";
    li.style.border = "none";
    li.style.background = "transparent";
    listEl.appendChild(li);
    return;
  }

  for (const task of tasks) {
    const li = document.createElement("li");
    if (task.is_pinned) li.classList.add("pinned");

    const pinButton = document.createElement("button");
    pinButton.className = "pin-toggle";
    pinButton.textContent = "★";
    pinButton.title = task.is_pinned ? "Unpin task" : "Pin task";
    pinButton.addEventListener("click", async () => {
      try {
        await togglePin(session, task.id, !task.is_pinned);
        await loadTaskList(session);
      } catch (err) {
        showError(addError, err.message);
      }
    });

    const titleSpan = document.createElement("span");
    titleSpan.className = "task-title";
    titleSpan.textContent = task.title;

    const statusSpan = document.createElement("span");
    statusSpan.className = "task-status";
    statusSpan.textContent = STATUS_LABELS[task.status] || task.status;

    li.appendChild(pinButton);
    li.appendChild(titleSpan);
    li.appendChild(statusSpan);
    listEl.appendChild(li);
  }
}

function showLoginView() {
  addView.classList.add("hidden");
  loginView.classList.remove("hidden");
}

// On popup open: check if we already have a session saved.
(async function init() {
  const session = await getSession();
  if (session) {
    showAddView(session);
  } else {
    showLoginView();
  }
})();

document.getElementById("login-button").addEventListener("click", async () => {
  clearMessages();
  const email = document.getElementById("login-email").value.trim();
  const password = document.getElementById("login-password").value;

  if (!email || !password) {
    showError(loginError, "Enter both email and password.");
    return;
  }

  try {
    const session = await login(email, password);
    await setSession(session);
    showAddView(session);
  } catch (err) {
    showError(loginError, err.message);
  }
});

document.getElementById("add-button").addEventListener("click", async () => {
  clearMessages();
  const titleInput = document.getElementById("task-title");
  const title = titleInput.value.trim();

  if (!title) {
    showError(addError, "Enter a task title.");
    return;
  }

  const session = await getSession();
  if (!session) {
    showLoginView();
    return;
  }

  try {
    await addTask(session, title);
    titleInput.value = "";
    addSuccess.textContent = "Task added!";
    addSuccess.classList.remove("hidden");
    await loadTaskList(session);
  } catch (err) {
    showError(addError, err.message);
  }
});

document.getElementById("logout-button").addEventListener("click", async () => {
  await clearSession();
  showLoginView();
});