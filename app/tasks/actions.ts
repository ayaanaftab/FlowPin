"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

// Server actions run on the server, so they can safely talk to Supabase
// using the logged-in user's session (read from cookies).

export async function addTask(formData: FormData) {
  const title = formData.get("title") as string;
  if (!title?.trim()) return;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;

  // RLS also enforces user_id = auth.uid(), but we set it explicitly here too
  // so the insert has the correct owner from the start.
  await supabase.from("tasks").insert({
    title: title.trim(),
    user_id: user.id,
    status: "todo",
  });

  revalidatePath("/tasks");
}

export async function updateTaskStatus(taskId: string, status: string) {
  const supabase = await createClient();
  await supabase.from("tasks").update({ status }).eq("id", taskId);
  revalidatePath("/tasks");
}

export async function updateTaskTitle(taskId: string, title: string) {
  if (!title?.trim()) return;
  const supabase = await createClient();
  await supabase.from("tasks").update({ title: title.trim() }).eq("id", taskId);
  revalidatePath("/tasks");
}

export async function deleteTask(taskId: string) {
  const supabase = await createClient();
  await supabase.from("tasks").delete().eq("id", taskId);
  revalidatePath("/tasks");
}

export async function togglePin(taskId: string, isPinned: boolean) {
  const supabase = await createClient();
  await supabase.from("tasks").update({ is_pinned: isPinned }).eq("id", taskId);
  revalidatePath("/tasks");
}

export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  revalidatePath("/", "layout");
}
