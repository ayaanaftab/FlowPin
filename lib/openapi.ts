// OpenAPI 3.0 spec for FlowPin's REST API. Documents the endpoints in
// app/api/tasks/ (a parallel REST layer built specifically for this --
// the app's own UI uses Next.js Server Actions, see app/tasks/actions.ts).
export const openApiSpec = {
  openapi: "3.0.3",
  info: {
    title: "FlowPin API",
    version: "1.0.0",
    description:
      "REST API for FlowPin's task management. Authenticated via the same " +
      "Supabase session cookie set when you log in through the web app -- " +
      "log in at /login in this browser first, then \"Try it out\" below " +
      "will work automatically (same-origin cookies are sent with the request).",
  },
  servers: [{ url: "/", description: "Current environment" }],
  tags: [{ name: "Tasks", description: "Task CRUD operations" }],
  components: {
    schemas: {
      Task: {
        type: "object",
        properties: {
          id: { type: "string", format: "uuid" },
          user_id: { type: "string", format: "uuid" },
          title: { type: "string", example: "Buy groceries" },
          status: {
            type: "string",
            enum: ["todo", "in_progress", "done"],
            example: "todo",
          },
          is_pinned: { type: "boolean", example: false },
          category: {
            type: "string",
            example: "uncategorized",
            description:
              "One of: uncategorized, work, personal, health, errands, learning, finance, other",
          },
          created_at: { type: "string", format: "date-time" },
        },
      },
      Error: {
        type: "object",
        properties: {
          error: { type: "string", example: "Not authenticated" },
        },
      },
    },
    responses: {
      Unauthorized: {
        description: "Not logged in -- no valid Supabase session cookie",
        content: {
          "application/json": { schema: { $ref: "#/components/schemas/Error" } },
        },
      },
      NotFound: {
        description: "Task not found, or doesn't belong to the current user",
        content: {
          "application/json": { schema: { $ref: "#/components/schemas/Error" } },
        },
      },
      BadRequest: {
        description: "Invalid request body",
        content: {
          "application/json": { schema: { $ref: "#/components/schemas/Error" } },
        },
      },
    },
  },
  paths: {
    "/api/tasks": {
      get: {
        tags: ["Tasks"],
        summary: "List the current user's tasks",
        responses: {
          "200": {
            description: "List of tasks",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: {
                    tasks: {
                      type: "array",
                      items: { $ref: "#/components/schemas/Task" },
                    },
                  },
                },
              },
            },
          },
          "401": { $ref: "#/components/responses/Unauthorized" },
        },
      },
      post: {
        tags: ["Tasks"],
        summary: "Create a new task",
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                required: ["title"],
                properties: {
                  title: { type: "string", example: "Buy groceries" },
                },
              },
            },
          },
        },
        responses: {
          "201": {
            description: "Task created",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: { task: { $ref: "#/components/schemas/Task" } },
                },
              },
            },
          },
          "400": { $ref: "#/components/responses/BadRequest" },
          "401": { $ref: "#/components/responses/Unauthorized" },
        },
      },
    },
    "/api/tasks/{id}": {
      get: {
        tags: ["Tasks"],
        summary: "Get a single task by ID",
        parameters: [
          {
            name: "id",
            in: "path",
            required: true,
            schema: { type: "string", format: "uuid" },
          },
        ],
        responses: {
          "200": {
            description: "The task",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: { task: { $ref: "#/components/schemas/Task" } },
                },
              },
            },
          },
          "401": { $ref: "#/components/responses/Unauthorized" },
          "404": { $ref: "#/components/responses/NotFound" },
        },
      },
      patch: {
        tags: ["Tasks"],
        summary: "Update a task (title, status, and/or pin state)",
        parameters: [
          {
            name: "id",
            in: "path",
            required: true,
            schema: { type: "string", format: "uuid" },
          },
        ],
        requestBody: {
          required: true,
          content: {
            "application/json": {
              schema: {
                type: "object",
                description: "Provide any subset of these fields",
                properties: {
                  title: { type: "string", example: "Buy groceries and milk" },
                  status: {
                    type: "string",
                    enum: ["todo", "in_progress", "done"],
                  },
                  is_pinned: { type: "boolean" },
                },
              },
            },
          },
        },
        responses: {
          "200": {
            description: "Updated task",
            content: {
              "application/json": {
                schema: {
                  type: "object",
                  properties: { task: { $ref: "#/components/schemas/Task" } },
                },
              },
            },
          },
          "400": { $ref: "#/components/responses/BadRequest" },
          "401": { $ref: "#/components/responses/Unauthorized" },
          "404": { $ref: "#/components/responses/NotFound" },
        },
      },
      delete: {
        tags: ["Tasks"],
        summary: "Delete a task",
        parameters: [
          {
            name: "id",
            in: "path",
            required: true,
            schema: { type: "string", format: "uuid" },
          },
        ],
        responses: {
          "204": { description: "Deleted -- no content" },
          "401": { $ref: "#/components/responses/Unauthorized" },
        },
      },
    },
  },
};
