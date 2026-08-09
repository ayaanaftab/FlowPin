import { createClient } from "@/lib/supabase/server";
import { logout } from "./actions";
import TaskList from "./TaskList";
import KanbanCanvas from "./KanbanCanvas";
import TaskSummary from "./TaskSummary";
import TaskChat from "./TaskChat";
import AddTaskForm from "./AddTaskForm";
import Logo from "@/app/components/Logo";

export default async function TasksPage() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Fetch only this user's tasks. RLS on the "tasks" table also enforces this
  // server-side, so even a modified query couldn't return another user's rows.
  const { data: tasks } = await supabase
    .from("tasks")
    .select("*")
    .order("created_at", { ascending: false });

  return (
    <div className="mx-auto max-w-3xl px-4 py-10">
      <div className="mb-6 flex items-center justify-between">
        <div>
          <Logo />
          <p className="mt-1 text-sm text-night-muted">{user?.email}</p>
        </div>
        <form action={logout}>
          <button
            type="submit"
            className="text-sm text-night-muted underline hover:text-night-text"
          >
            Log out
          </button>
        </form>
      </div>

      <AddTaskForm />
      <TaskSummary />
      <TaskChat />

      <KanbanCanvas initialTasks={tasks ?? []} userId={user!.id} />

      <h2 className="mb-2 text-sm font-semibold font-display text-night-text">
        Task List
      </h2>
      <TaskList initialTasks={tasks ?? []} userId={user!.id} />
    </div>
  );
}