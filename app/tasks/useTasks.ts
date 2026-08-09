"use client";

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

export type Task = {
  id: string;
  title: string;
  status: string;
  is_pinned: boolean;
  category: string;
  created_at: string;
  user_id: string;
};

// Encapsulates the Supabase Realtime subscription so any component that needs
// a live-updating task list (the text list, the canvas board, etc.) can just
// call this hook instead of duplicating the subscription logic.
export function useRealtimeTasks(initialTasks: Task[], userId: string) {
  const [tasks, setTasks] = useState<Task[]>(initialTasks);

  // Whenever the server sends a fresh copy of the tasks (e.g. after a
  // server action like addTask/deleteTask calls revalidatePath), sync it in.
  // Without this, this component's local state would only ever reflect
  // whatever it had at first mount, ignoring newer data from the server.
  useEffect(() => {
    setTasks(initialTasks);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialTasks]);

  useEffect(() => {
    const supabase = createClient();

    const channel = supabase
      .channel(`tasks-changes-${Math.random()}`) // unique name per subscriber
      .on(
        "postgres_changes",
        {
          event: "*",
          schema: "public",
          table: "tasks",
          filter: `user_id=eq.${userId}`,
        },
        (payload) => {
          if (payload.eventType === "INSERT") {
            const newTask = payload.new as Task;
            setTasks((current) => {
              if (current.some((t) => t.id === newTask.id)) return current;
              return [newTask, ...current];
            });
          }

          if (payload.eventType === "UPDATE") {
            const updatedTask = payload.new as Task;
            setTasks((current) =>
              current.map((t) => (t.id === updatedTask.id ? updatedTask : t))
            );
          }

          if (payload.eventType === "DELETE") {
            const deletedId = (payload.old as Task).id;
            setTasks((current) => current.filter((t) => t.id !== deletedId));
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [userId]);

  return { tasks, setTasks };
}