import { type RouteConfig, index, route, prefix } from "@react-router/dev/routes";

export default [
  index("routes/auth/login.tsx"),
  route("register", "routes/auth/register.tsx"),

  ...prefix("assistant-management", [
    index("routes/assistant-management/index.tsx"),
    route("create", "routes/assistant-management/create.tsx"),
    route(":id/edit", "routes/assistant-management/$id.edit.tsx"),
  ]),

  route("chat", "routes/chat/index.tsx"),
] satisfies RouteConfig;
