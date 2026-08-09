"use client";

import { useRealtimeTasks, type Task } from "./useTasks";
import TaskItem from "./TaskItem";

// Pinned tasks always render first, regardless of when they were created.
function sortTasks(tasks: Task[]) {
  return [...tasks].sort((a, b) => {
    if (a.is_pinned !== b.is_pinned) return a.is_pinned ? -1 : 1;
    return (
      new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
  });
}

export default function TaskList({
  initialTasks,
  userId,
}: {
  initialTasks: Task[];
  userId: string;
}) {
  const { tasks } = useRealtimeTasks(initialTasks, userId);
  const sortedTasks = sortTasks(tasks);

  if (sortedTasks.length === 0) {
    return (
      <p className="text-sm text-night-muted">
        No tasks yet — add one above to get started.
      </p>
    );
  }

  return (
    <ul className="space-y-2">
      {sortedTasks.map((task) => (
        <TaskItem key={task.id} task={task} />
      ))}
    </ul>
  );
}