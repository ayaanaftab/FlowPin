"use client";

import { useEffect, useRef, useState } from "react";
import { useRealtimeTasks, type Task } from "./useTasks";
import { updateTaskStatus } from "./actions";

const CANVAS_WIDTH = 720;
const CANVAS_HEIGHT = 420;
const CARD_HEIGHT = 46;
const CARD_GAP = 10;
const CARD_START_Y = 46;
const COLUMN_PADDING = 12;

const COLUMNS: { status: string; label: string; x: number; color: string }[] = [
  { status: "todo", label: "To Do", x: 12, color: "#3A4258" },
  { status: "in_progress", label: "In Progress", x: 252, color: "#D8900F" },
  { status: "done", label: "Done", x: 492, color: "#2F9E75" },
];
const COLUMN_WIDTH = 216;

type CardLayout = {
  taskId: string;
  x: number;
  y: number;
  width: number;
  height: number;
  status: string;
};

// Draws rounded rectangles — not all environments have ctx.roundRect, so we
// implement it manually for reliability.
function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number
) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + width, y, x + width, y + height, radius);
  ctx.arcTo(x + width, y + height, x, y + height, radius);
  ctx.arcTo(x, y + height, x, y, radius);
  ctx.arcTo(x, y, x + width, y, radius);
  ctx.closePath();
}

function truncateText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
) {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let truncated = text;
  while (
    truncated.length > 0 &&
    ctx.measureText(truncated + "…").width > maxWidth
  ) {
    truncated = truncated.slice(0, -1);
  }
  return truncated + "…";
}

export default function KanbanCanvas({
  initialTasks,
  userId,
}: {
  initialTasks: Task[];
  userId: string;
}) {
  const { tasks, setTasks } = useRealtimeTasks(initialTasks, userId);

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const layoutRef = useRef<CardLayout[]>([]);

  const [draggingTaskId, setDraggingTaskId] = useState<string | null>(null);
  const dragPosRef = useRef<{ x: number; y: number } | null>(null);
  const dragOffsetRef = useRef<{ x: number; y: number }>({ x: 0, y: 0 });

  // Recomputes card positions and draws the whole board. Called on every
  // relevant state change rather than in a continuous animation loop, since
  // nothing here needs to animate on its own.
  function draw() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    const newLayout: CardLayout[] = [];

    // Draw columns
    for (const column of COLUMNS) {
      ctx.fillStyle = "#12141C";
      roundRect(ctx, column.x, 8, COLUMN_WIDTH, CANVAS_HEIGHT - 16, 8);
      ctx.fill();

      ctx.fillStyle = "#E7E9F0";
      ctx.font = "bold 13px sans-serif";
      ctx.fillText(column.label, column.x + COLUMN_PADDING, 28);

      const columnTasks = tasks
        .filter((t) => t.status === column.status)
        .sort((a, b) => {
          if (a.is_pinned !== b.is_pinned) return a.is_pinned ? -1 : 1;
          return (
            new Date(b.created_at).getTime() -
            new Date(a.created_at).getTime()
          );
        });

      columnTasks.forEach((task, index) => {
        const cardX = column.x + COLUMN_PADDING;
        const cardY = CARD_START_Y + index * (CARD_HEIGHT + CARD_GAP);
        const cardWidth = COLUMN_WIDTH - COLUMN_PADDING * 2;

        newLayout.push({
          taskId: task.id,
          x: cardX,
          y: cardY,
          width: cardWidth,
          height: CARD_HEIGHT,
          status: column.status,
        });

        // Skip drawing the card here if it's currently being dragged —
        // it gets drawn last, on top, following the pointer instead.
        if (task.id === draggingTaskId) return;

        ctx.fillStyle = "#1B1E29";
        ctx.strokeStyle = task.is_pinned ? "#F5A623" : column.color;
        ctx.lineWidth = task.is_pinned ? 3 : 2;
        roundRect(ctx, cardX, cardY, cardWidth, CARD_HEIGHT, 6);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = "#E7E9F0";
        ctx.font = "12px sans-serif";
        const prefix = task.is_pinned ? "★ " : "";
        const label = truncateText(ctx, prefix + task.title, cardWidth - 16);
        ctx.fillText(label, cardX + 8, cardY + CARD_HEIGHT / 2 + 4);
      });
    }

    layoutRef.current = newLayout;

    // Draw the dragged card last, following the pointer, so it renders on top.
    if (draggingTaskId && dragPosRef.current) {
      const dragged = tasks.find((t) => t.id === draggingTaskId);
      const layout = layoutRef.current.find(
        (l) => l.taskId === draggingTaskId
      );
      if (dragged && layout) {
        const x = dragPosRef.current.x - dragOffsetRef.current.x;
        const y = dragPosRef.current.y - dragOffsetRef.current.y;

        ctx.globalAlpha = 0.9;
        ctx.fillStyle = "#1B1E29";
        ctx.strokeStyle = "#7B93EE";
        ctx.lineWidth = 2;
        roundRect(ctx, x, y, layout.width, layout.height, 6);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = "#E7E9F0";
        ctx.font = "12px sans-serif";
        const label = truncateText(ctx, dragged.title, layout.width - 16);
        ctx.fillText(label, x + 8, y + layout.height / 2 + 4);
        ctx.globalAlpha = 1;
      }
    }
  }

  useEffect(() => {
    draw();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tasks, draggingTaskId]);

  function getCanvasCoords(e: React.MouseEvent<HTMLCanvasElement>) {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * CANVAS_WIDTH,
      y: ((e.clientY - rect.top) / rect.height) * CANVAS_HEIGHT,
    };
  }

  function handleMouseDown(e: React.MouseEvent<HTMLCanvasElement>) {
    const { x, y } = getCanvasCoords(e);
    const hit = layoutRef.current.find(
      (l) =>
        x >= l.x && x <= l.x + l.width && y >= l.y && y <= l.y + l.height
    );
    if (!hit) return;

    setDraggingTaskId(hit.taskId);
    dragOffsetRef.current = { x: x - hit.x, y: y - hit.y };
    dragPosRef.current = { x, y };
  }

  function handleMouseMove(e: React.MouseEvent<HTMLCanvasElement>) {
    if (!draggingTaskId) return;
    dragPosRef.current = getCanvasCoords(e);
    draw();
  }

  async function handleMouseUp(e: React.MouseEvent<HTMLCanvasElement>) {
    if (!draggingTaskId) return;

    const { x } = getCanvasCoords(e);

    // Figure out which column the drop point falls into.
    const targetColumn = COLUMNS.find(
      (c) => x >= c.x && x <= c.x + COLUMN_WIDTH
    );

    const taskId = draggingTaskId;
    setDraggingTaskId(null);
    dragPosRef.current = null;

    if (targetColumn) {
      // Optimistic update so the board feels instant; the Realtime event
      // that follows will confirm (or correct) this for every open tab.
      setTasks((current) =>
        current.map((t) =>
          t.id === taskId ? { ...t, status: targetColumn.status } : t
        )
      );
      await updateTaskStatus(taskId, targetColumn.status);
    }
  }

  return (
    <div className="mb-8">
      <h2 className="mb-2 text-sm font-semibold font-display text-night-text">
        Kanban Board (drag a card between columns)
      </h2>
      <canvas
        ref={canvasRef}
        width={CANVAS_WIDTH}
        height={CANVAS_HEIGHT}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={() => {
          setDraggingTaskId(null);
          dragPosRef.current = null;
        }}
        style={{
          width: "100%",
          maxWidth: `${CANVAS_WIDTH}px`,
          cursor: draggingTaskId ? "grabbing" : "grab",
          border: "1px solid #2A2E3D",
          borderRadius: "8px",
        }}
      />
    </div>
  );
}