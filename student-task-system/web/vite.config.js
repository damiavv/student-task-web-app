import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { port: 5173, strictPort: true },
  build: {
    // The Firebase SDK alone is ~580 kB (175 kB gzipped); it is split into its own cached chunk.
    chunkSizeWarningLimit: 700,
    rolldownOptions: {
      output: {
        // Firebase is large; keep it in its own long-cached chunk.
        manualChunks(id) {
          if (id.includes('node_modules/firebase') || id.includes('node_modules/@firebase')) return 'firebase'
          if (id.includes('node_modules/react') || id.includes('node_modules/scheduler')) return 'react'
        },
      },
    },
  },
})
