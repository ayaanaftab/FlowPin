"use client";

import SwaggerUI from "swagger-ui-react";
import "swagger-ui-react/swagger-ui.css";

// API docs page (Session 4 requirement). Renders Swagger UI against the
// spec served at /api/openapi.json. Kept as its own route, separate from
// the main app, so it can't affect anything in app/tasks/.
export default function ApiDocsPage() {
  return (
    <div style={{ background: "#fff", minHeight: "100vh" }}>
      <SwaggerUI url="/api/openapi.json" />
    </div>
  );
}
