import { useEffect, useState } from "react";
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  StyleSheet,
  SafeAreaView,
  ActivityIndicator,
} from "react-native";
import { StatusBar } from "expo-status-bar";
import { supabase } from "./lib/supabase";
import type { Session } from "@supabase/supabase-js";

type Task = {
  id: string;
  title: string;
  status: string;
  is_pinned: boolean;
  created_at: string;
};

const STATUS_LABELS: Record<string, string> = {
  todo: "To Do",
  in_progress: "In Progress",
  done: "Done",
};
const STATUS_ORDER = ["todo", "in_progress", "done"];

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [loadingSession, setLoadingSession] = useState(true);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setLoadingSession(false);
    });

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, newSession) => {
        setSession(newSession);
      }
    );

    return () => listener.subscription.unsubscribe();
  }, []);

  if (loadingSession) {
    return (
      <SafeAreaView style={styles.centered}>
        <ActivityIndicator size="large" color="#3E63DD" />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar style="dark" />
      {session ? <TasksScreen /> : <AuthScreen />}
    </SafeAreaView>
  );
}

function AuthScreen() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isSignUp, setIsSignUp] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function handleSubmit() {
    setError(null);
    setMessage(null);
    setLoading(true);

    const { error } = isSignUp
      ? await supabase.auth.signUp({ email, password })
      : await supabase.auth.signInWithPassword({ email, password });

    setLoading(false);

    if (error) {
      setError(error.message);
      return;
    }

    if (isSignUp) {
      setMessage("Account created. Check your email to confirm, then log in.");
    }
  }

  return (
    <View style={styles.authContainer}>
      <Text style={styles.title}>
        <Text style={styles.titleFlow}>Flow</Text>
        <Text style={styles.titlePin}>Pin</Text>
      </Text>
      <Text style={styles.subtitle}>{isSignUp ? "Sign up" : "Log in"}</Text>

      {error && <Text style={styles.error}>{error}</Text>}
      {message && <Text style={styles.success}>{message}</Text>}

      <TextInput
        style={styles.input}
        placeholder="Email"
        autoCapitalize="none"
        keyboardType="email-address"
        value={email}
        onChangeText={setEmail}
      />
      <TextInput
        style={styles.input}
        placeholder="Password"
        secureTextEntry
        value={password}
        onChangeText={setPassword}
      />

      <TouchableOpacity
        style={styles.primaryButton}
        onPress={handleSubmit}
        disabled={loading}
      >
        <Text style={styles.primaryButtonText}>
          {loading ? "Please wait..." : isSignUp ? "Sign up" : "Log in"}
        </Text>
      </TouchableOpacity>

      <TouchableOpacity onPress={() => setIsSignUp(!isSignUp)}>
        <Text style={styles.link}>
          {isSignUp
            ? "Already have an account? Log in"
            : "No account? Sign up"}
        </Text>
      </TouchableOpacity>
    </View>
  );
}

function TasksScreen() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [newTitle, setNewTitle] = useState("");
  const [loading, setLoading] = useState(true);
  const [userEmail, setUserEmail] = useState("");
  const [userId, setUserId] = useState<string | null>(null);

  async function loadTasks() {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    setUserEmail(user?.email ?? "");
    setUserId(user?.id ?? null);

    const { data } = await supabase
      .from("tasks")
      .select("*")
      .order("is_pinned", { ascending: false })
      .order("created_at", { ascending: false });

    setTasks(data ?? []);
    setLoading(false);
  }

  useEffect(() => {
    loadTasks();
  }, []);

  // Same Supabase Realtime pattern as the web app: subscribe to Postgres
  // changes on this user's rows, so edits made from the web app or the
  // Chrome extension show up here live too, without pulling to refresh.
  useEffect(() => {
    if (!userId) return;

    const channel = supabase
      .channel(`mobile-tasks-changes-${userId}`)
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
              return sortTasks([newTask, ...current]);
            });
          }

          if (payload.eventType === "UPDATE") {
            const updatedTask = payload.new as Task;
            setTasks((current) =>
              sortTasks(
                current.map((t) => (t.id === updatedTask.id ? updatedTask : t))
              )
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

  function sortTasks(list: Task[]) {
    return [...list].sort((a, b) => {
      if (a.is_pinned !== b.is_pinned) return a.is_pinned ? -1 : 1;
      return (
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );
    });
  }

  async function handleAdd() {
    if (!newTitle.trim()) return;
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    await supabase.from("tasks").insert({
      title: newTitle.trim(),
      user_id: user.id,
      status: "todo",
    });

    setNewTitle("");
  }

  async function cycleStatus(task: Task) {
    const currentIndex = STATUS_ORDER.indexOf(task.status);
    const nextStatus = STATUS_ORDER[(currentIndex + 1) % STATUS_ORDER.length];
    await supabase.from("tasks").update({ status: nextStatus }).eq("id", task.id);
  }

  async function togglePin(task: Task) {
    await supabase
      .from("tasks")
      .update({ is_pinned: !task.is_pinned })
      .eq("id", task.id);
  }

  async function deleteTask(task: Task) {
    await supabase.from("tasks").delete().eq("id", task.id);
  }

  async function handleLogout() {
    await supabase.auth.signOut();
  }

  return (
    <View style={styles.tasksContainer}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>
            <Text style={styles.titleFlow}>Flow</Text>
            <Text style={styles.titlePin}>Pin</Text>
          </Text>
          <Text style={styles.subtitle}>{userEmail}</Text>
        </View>
        <TouchableOpacity onPress={handleLogout}>
          <Text style={styles.link}>Log out</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.addRow}>
        <TextInput
          style={[styles.input, styles.addInput]}
          placeholder="Add a new task..."
          value={newTitle}
          onChangeText={setNewTitle}
          onSubmitEditing={handleAdd}
        />
        <TouchableOpacity style={styles.addButton} onPress={handleAdd}>
          <Text style={styles.primaryButtonText}>Add</Text>
        </TouchableOpacity>
      </View>

      {loading ? (
        <ActivityIndicator style={{ marginTop: 20 }} color="#3E63DD" />
      ) : (
        <FlatList
          data={tasks}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ paddingBottom: 20 }}
          ListEmptyComponent={
            <Text style={styles.emptyText}>
              No tasks yet — add one above to get started.
            </Text>
          }
          renderItem={({ item }) => (
            <View
              style={[
                styles.taskRow,
                item.is_pinned && styles.taskRowPinned,
              ]}
            >
              <TouchableOpacity onPress={() => togglePin(item)}>
                <Text
                  style={[
                    styles.pinIcon,
                    item.is_pinned && styles.pinIconActive,
                  ]}
                >
                  ★
                </Text>
              </TouchableOpacity>

              <Text
                style={[
                  styles.taskTitle,
                  item.status === "done" && styles.taskTitleDone,
                ]}
              >
                {item.title}
              </Text>

              <TouchableOpacity
                style={styles.statusPill}
                onPress={() => cycleStatus(item)}
              >
                <Text style={styles.statusPillText}>
                  {STATUS_LABELS[item.status]}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity onPress={() => deleteTask(item)}>
                <Text style={styles.deleteText}>Delete</Text>
              </TouchableOpacity>
            </View>
          )}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F4F6FB" },
  centered: { flex: 1, justifyContent: "center", alignItems: "center" },

  authContainer: { flex: 1, justifyContent: "center", padding: 24 },
  title: { fontSize: 20, fontWeight: "700", color: "#1C2333" },
  titleFlow: { color: "#1C2333" },
  titlePin: { color: "#F5A623" },
  subtitle: { fontSize: 13, color: "#626B85", marginBottom: 12 },

  input: {
    borderWidth: 1,
    borderColor: "#E4E8F1",
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 10,
    fontSize: 14,
    backgroundColor: "white",
  },

  primaryButton: {
    backgroundColor: "#3E63DD",
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: "center",
    marginTop: 4,
  },
  primaryButtonText: { color: "white", fontWeight: "600", fontSize: 14 },

  link: { color: "#3E63DD", textAlign: "center", marginTop: 14, fontSize: 13 },

  error: {
    color: "#b91c1c",
    backgroundColor: "#fef2f2",
    padding: 8,
    borderRadius: 6,
    marginBottom: 10,
    fontSize: 12,
  },
  success: {
    color: "#3E63DD",
    backgroundColor: "#EEF1FE",
    padding: 8,
    borderRadius: 6,
    marginBottom: 10,
    fontSize: 12,
  },

  tasksContainer: { flex: 1, padding: 16 },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    marginBottom: 16,
  },

  addRow: { flexDirection: "row", gap: 8, marginBottom: 16 },
  addInput: { flex: 1, marginBottom: 0 },
  addButton: {
    backgroundColor: "#3E63DD",
    borderRadius: 8,
    paddingHorizontal: 16,
    justifyContent: "center",
  },

  taskRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "white",
    borderWidth: 1,
    borderColor: "#E4E8F1",
    borderRadius: 8,
    padding: 10,
    marginBottom: 8,
  },
  taskRowPinned: { borderColor: "#F5A623", backgroundColor: "#FFF7E8" },

  pinIcon: { fontSize: 16, color: "#9AA3B8" },
  pinIconActive: { color: "#F5A623" },

  taskTitle: { flex: 1, fontSize: 14, color: "#1C2333" },
  taskTitleDone: { color: "#9AA3B8", textDecorationLine: "line-through" },

  statusPill: {
    backgroundColor: "#E4E8F1",
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  statusPillText: { fontSize: 11, color: "#626B85" },

  deleteText: { fontSize: 12, color: "#dc2626" },

  emptyText: { textAlign: "center", color: "#9AA3B8", marginTop: 20, fontSize: 13 },
});
