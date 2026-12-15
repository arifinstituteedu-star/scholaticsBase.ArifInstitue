import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: '/',
  plugins: [react()],
  optimizeDeps: {
    // Pre-bundle React first to guarantee a single instance across all modules.
    include: [
      'react',
      'react-dom',
      'react/jsx-runtime',
    ],
  },
  server: {
    host: true, // Exposes the server on local network (0.0.0.0) so it can be accessed via IP address from mobile/other devices
    ...(process.env.VITE_ALLOWED_HOST ? { allowedHosts: [process.env.VITE_ALLOWED_HOST] } : {}),
    headers: {
      'Cache-Control': 'no-store',
    },
    hmr: {
      overlay: true,
    },
    // Exclude release/build output folders from file watching to avoid EBUSY
    // errors on locked .exe files (Windows OS holds an exclusive lock on running executables)
    watch: {
      ignored: [
        '**/release-exe/**',
        '**/release/**',
        '**/dist/**',
        '**/node_modules/**',
      ],
    },
  },
  preview: {
    headers: {
      'Cache-Control': 'no-store',
    },
  },
  build: {
    target: 'es2020',
    cssCodeSplit: true,
    chunkSizeWarningLimit: 600,
    reportCompressedSize: true,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules')) {
            if (id.includes('react') || id.includes('react-dom') || id.includes('react-router-dom')) {
              return 'vendor-react';
            }
            if (id.includes('firebase') || id.includes('@firebase')) {
              return 'vendor-firebase';
            }
            if (id.includes('@capacitor')) {
              return 'vendor-capacitor';
            }
            return 'vendor-misc';
          }
        },
      },
    },
  },
});
