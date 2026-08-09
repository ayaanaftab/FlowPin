"use client";

import { useState } from "react";
import { updateTaskStatus, updateTaskTitle, deleteTask, togglePin } from "./actions";
import { categorizeTask } from "./ai-actions";

type Task = {
  id: string;
  title: string;
  status: string;
  is_pinned: boolean;
  category: string;
  created_at: string;
};

const STATUS_LABELS: Record<string, string> = {
  todo: "To Do",
  in_progress: "In Progress",
  done: "Done",
};

// Color-coded badges per category, kept in one place so adding a new
// category (see TASK_CATEGORIES in ai-actions.ts) just needs one more entry.
const CATEGORY_STYLES: Record<string, string> = {
  work: "bg-blue-500/15 text-blue-300",
  personal: "bg-purple-500/15 text-purple-300",
  health: "bg-green-500/15 text-green-300",
  errands: "bg-orange-500/15 text-orange-300",
  learning: "bg-indigo-500/15 text-indigo-300",
  finance: "bg-emerald-500/15 text-emerald-300",
  other: "bg-night-border text-night-muted",
};

export default function TaskItem({ task }: { task: Task }) {
  const [isEditing, setIsEditing] = useState(false);
  const [title, setTitle] = useState(task.title);
  const [isCategorizing, setIsCategorizing] = useState(false);
  const [categorizeError, setCategorizeError] = useState<string | null>(null);

  async function handleTitleSave() {
    if (title.trim() && title !== task.title) {
      await updateTaskTitle(task.id, title);
    }
    setIsEditing(false);
  }

  async function handleCategorize() {
    setIsCategorizing(true);
    setCategorizeError(null);
    const result = await categorizeTask(task.id);
    if (!result.ok) {
      setCategorizeError(result.error);
    }
    // On success, no local state update needed: the realtime subscription
    // (useTasks.ts) picks up the DB change and re-renders this task with
    // its new category automatically.
    setIsCategorizing(false);
  }

  return (
    <li
      className={`flex items-center justify-between gap-3 rounded border p-3 shadow-sm ${
        task.is_pinned
          ? "border-pin-500 bg-pin-500/10"
          : "border-night-border bg-night-surface"
      }`}
    >
      <button
        onClick={() => togglePin(task.id, !task.is_pinned)}
        className={`text-base leading-none ${
          task.is_pinned ? "text-pin-500" : "text-night-muted hover:text-night-text"
        }`}
        aria-label={task.is_pinned ? "Unpin task" : "Pin task"}
        title={task.is_pinned ? "Unpin task" : "Pin task"}
      >
        ★
      </button>

      <div className="flex-1">
        {isEditing ? (
          <input
            autoFocus
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            onBlur={handleTitleSave}
            onKeyDown={(e) => e.key === "Enter" && handleTitleSave()}
            className="w-full rounded border border-night-border bg-night-bg px-2 py-1 text-sm text-night-text focus:outline-none"
          />
        ) : (
          <span
            onClick={() => setIsEditing(true)}
            className={`cursor-pointer text-sm ${
              task.status === "done"
                ? "text-night-muted line-through"
                : "text-night-text"
            }`}
          >
            {task.title}
          </span>
        )}
      </div>

      {task.category && task.category !== "uncategorized" ? (
        <span
          className={`rounded px-2 py-1 text-xs font-medium capitalize ${
            CATEGORY_STYLES[task.category] ?? CATEGORY_STYLES.other
          }`}
        >
          {task.category}
        </span>
      ) : (
        <button
          onClick={handleCategorize}
          disabled={isCategorizing}
          className="rounded border border-pin-500 px-2 py-1 text-xs font-medium text-pin-500 hover:bg-pin-500/10 disabled:cursor-not-allowed disabled:opacity-50"
          title={categorizeError ?? "Ask AI to categorize this task"}
        >
          {isCategorizing ? "..." : "✨ Categorize"}
        </button>
      )}

      <select
        value={task.status}
        onChange={(e) => updateTaskStatus(task.id, e.target.value)}
        className="rounded border border-night-border bg-night-bg px-2 py-1 text-xs text-night-muted focus:outline-none"
      >
        {Object.entries(STATUS_LABELS).map(([value, label]) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </select>

      <button
        onClick={() => deleteTask(task.id)}
        className="text-xs text-red-400 hover:underline"
        aria-label="Delete task"
      >
        Delete
      </button>
    </li>
  );
}