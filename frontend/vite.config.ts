import { defineConfig, loadEnv } from "vite"
import react from "@vitejs/plugin-react"
import path from "node:path"

// La URL del backend se fija al compilar. Dokploy la pasa como NEXT_PUBLIC_API_URL
// (nombre heredado del portal anterior); VITE_API_URL tiene prioridad si existe.
export default defineConfig(({ mode }) => {
  const env = { ...loadEnv(mode, process.cwd(), ""), ...process.env }
  const api = (env.VITE_API_URL || env.NEXT_PUBLIC_API_URL || "").replace(/\/+$/, "")
  return {
    plugins: [react()],
    resolve: { alias: { "@": path.resolve(__dirname, "./src") } },
    define: { __API_URL__: JSON.stringify(api) },
    server: { proxy: api ? undefined : { "/api": { target: "http://localhost:4000", changeOrigin: true } } },
  }
})
