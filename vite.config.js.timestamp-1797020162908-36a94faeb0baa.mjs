// vite.config.js
import { defineConfig } from "file:///sessions/rcw-01uyxj2uynbsgpapatk3ym26/mnt/xtmcon/fixit-web/node_modules/vite/dist/node/index.js";
import react from "file:///sessions/rcw-01uyxj2uynbsgpapatk3ym26/mnt/xtmcon/fixit-web/node_modules/@vitejs/plugin-react/dist/index.js";
var vite_config_default = defineConfig({
  plugins: [react()],
  server: { port: 3e3, open: false },
  build: {
    rollupOptions: {
      output: {
        // Same split as the Water Boy site: vendors cache separately from app
        // code, so a copy change doesn't make returning visitors re-download React.
        manualChunks(id) {
          if (!id.includes("node_modules")) return void 0;
          if (/node_modules\/(firebase|@firebase|idb|lenis)\//.test(id)) return void 0;
          if (id.includes("framer-motion") || id.includes("motion-dom") || id.includes("motion-utils"))
            return "motion";
          if (id.includes("react-router")) return "router";
          if (id.includes("/react-dom/") || id.includes("/react/") || id.includes("scheduler"))
            return "react";
          return "vendor";
        }
      }
    }
  }
});
export {
  vite_config_default as default
};
//# sourceMappingURL=data:application/json;base64,ewogICJ2ZXJzaW9uIjogMywKICAic291cmNlcyI6IFsidml0ZS5jb25maWcuanMiXSwKICAic291cmNlc0NvbnRlbnQiOiBbImNvbnN0IF9fdml0ZV9pbmplY3RlZF9vcmlnaW5hbF9kaXJuYW1lID0gXCIvc2Vzc2lvbnMvcmN3LTAxdXl4ajJ1eW5ic2dwYXBhdGszeW0yNi9tbnQveHRtY29uL2ZpeGl0LXdlYlwiO2NvbnN0IF9fdml0ZV9pbmplY3RlZF9vcmlnaW5hbF9maWxlbmFtZSA9IFwiL3Nlc3Npb25zL3Jjdy0wMXV5eGoydXluYnNncGFwYXRrM3ltMjYvbW50L3h0bWNvbi9maXhpdC13ZWIvdml0ZS5jb25maWcuanNcIjtjb25zdCBfX3ZpdGVfaW5qZWN0ZWRfb3JpZ2luYWxfaW1wb3J0X21ldGFfdXJsID0gXCJmaWxlOi8vL3Nlc3Npb25zL3Jjdy0wMXV5eGoydXluYnNncGFwYXRrM3ltMjYvbW50L3h0bWNvbi9maXhpdC13ZWIvdml0ZS5jb25maWcuanNcIjtpbXBvcnQgeyBkZWZpbmVDb25maWcgfSBmcm9tICd2aXRlJztcbmltcG9ydCByZWFjdCBmcm9tICdAdml0ZWpzL3BsdWdpbi1yZWFjdCc7XG5cbmV4cG9ydCBkZWZhdWx0IGRlZmluZUNvbmZpZyh7XG4gIHBsdWdpbnM6IFtyZWFjdCgpXSxcbiAgc2VydmVyOiB7IHBvcnQ6IDMwMDAsIG9wZW46IGZhbHNlIH0sXG4gIGJ1aWxkOiB7XG4gICAgcm9sbHVwT3B0aW9uczoge1xuICAgICAgb3V0cHV0OiB7XG4gICAgICAgIC8vIFNhbWUgc3BsaXQgYXMgdGhlIFdhdGVyIEJveSBzaXRlOiB2ZW5kb3JzIGNhY2hlIHNlcGFyYXRlbHkgZnJvbSBhcHBcbiAgICAgICAgLy8gY29kZSwgc28gYSBjb3B5IGNoYW5nZSBkb2Vzbid0IG1ha2UgcmV0dXJuaW5nIHZpc2l0b3JzIHJlLWRvd25sb2FkIFJlYWN0LlxuICAgICAgICBtYW51YWxDaHVua3MoaWQpIHtcbiAgICAgICAgICBpZiAoIWlkLmluY2x1ZGVzKCdub2RlX21vZHVsZXMnKSkgcmV0dXJuIHVuZGVmaW5lZDtcbiAgICAgICAgICAvLyBMb2FkZWQgb24gZGVtYW5kIChGaXJlYmFzZSBvbiAvYWNjb3VudCwgTGVuaXMgYWZ0ZXIgbW91bnQpOiBsZWZ0IHRvXG4gICAgICAgICAgLy8gUm9sbHVwIHNvIHRoZXkgc3RheSBvdXQgb2YgdGhlIGJ1bmRsZSBldmVyeSBwYWdlIHByZWxvYWRzLlxuICAgICAgICAgIGlmICgvbm9kZV9tb2R1bGVzXFwvKGZpcmViYXNlfEBmaXJlYmFzZXxpZGJ8bGVuaXMpXFwvLy50ZXN0KGlkKSkgcmV0dXJuIHVuZGVmaW5lZDtcbiAgICAgICAgICBpZiAoaWQuaW5jbHVkZXMoJ2ZyYW1lci1tb3Rpb24nKSB8fCBpZC5pbmNsdWRlcygnbW90aW9uLWRvbScpIHx8IGlkLmluY2x1ZGVzKCdtb3Rpb24tdXRpbHMnKSlcbiAgICAgICAgICAgIHJldHVybiAnbW90aW9uJztcbiAgICAgICAgICBpZiAoaWQuaW5jbHVkZXMoJ3JlYWN0LXJvdXRlcicpKSByZXR1cm4gJ3JvdXRlcic7XG4gICAgICAgICAgaWYgKGlkLmluY2x1ZGVzKCcvcmVhY3QtZG9tLycpIHx8IGlkLmluY2x1ZGVzKCcvcmVhY3QvJykgfHwgaWQuaW5jbHVkZXMoJ3NjaGVkdWxlcicpKVxuICAgICAgICAgICAgcmV0dXJuICdyZWFjdCc7XG4gICAgICAgICAgcmV0dXJuICd2ZW5kb3InO1xuICAgICAgICB9LFxuICAgICAgfSxcbiAgICB9LFxuICB9LFxufSk7XG4iXSwKICAibWFwcGluZ3MiOiAiO0FBQW1XLFNBQVMsb0JBQW9CO0FBQ2hZLE9BQU8sV0FBVztBQUVsQixJQUFPLHNCQUFRLGFBQWE7QUFBQSxFQUMxQixTQUFTLENBQUMsTUFBTSxDQUFDO0FBQUEsRUFDakIsUUFBUSxFQUFFLE1BQU0sS0FBTSxNQUFNLE1BQU07QUFBQSxFQUNsQyxPQUFPO0FBQUEsSUFDTCxlQUFlO0FBQUEsTUFDYixRQUFRO0FBQUE7QUFBQTtBQUFBLFFBR04sYUFBYSxJQUFJO0FBQ2YsY0FBSSxDQUFDLEdBQUcsU0FBUyxjQUFjLEVBQUcsUUFBTztBQUd6QyxjQUFJLGlEQUFpRCxLQUFLLEVBQUUsRUFBRyxRQUFPO0FBQ3RFLGNBQUksR0FBRyxTQUFTLGVBQWUsS0FBSyxHQUFHLFNBQVMsWUFBWSxLQUFLLEdBQUcsU0FBUyxjQUFjO0FBQ3pGLG1CQUFPO0FBQ1QsY0FBSSxHQUFHLFNBQVMsY0FBYyxFQUFHLFFBQU87QUFDeEMsY0FBSSxHQUFHLFNBQVMsYUFBYSxLQUFLLEdBQUcsU0FBUyxTQUFTLEtBQUssR0FBRyxTQUFTLFdBQVc7QUFDakYsbUJBQU87QUFDVCxpQkFBTztBQUFBLFFBQ1Q7QUFBQSxNQUNGO0FBQUEsSUFDRjtBQUFBLEVBQ0Y7QUFDRixDQUFDOyIsCiAgIm5hbWVzIjogW10KfQo=
