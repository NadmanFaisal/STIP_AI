import { type RouteConfig, index, route } from "@react-router/dev/routes";

// Export a list of routes for the app
export default [
  index("routes/home.tsx"),
  route("login", "routes/login.tsx"),
  route("register", "routes/register.tsx"),
    route("user", "routes/user.tsx"),
    route("admin", "routes/admin.tsx"),
] satisfies RouteConfig;
// satifies RouteConfig --> "Make sure this array matches the RouteConfig shape"
