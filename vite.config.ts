import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * Tự động xóa cache module và reload trình duyệt ngay khi lưu (Ctrl + S)
 * file `weddingConfig.ts` hoặc thêm/sửa ảnh & nhạc trong thư mục `public/`.
 * Các file React (.tsx) và CSS vẫn dùng HMR / Fast Refresh tức thì.
 */
function autoReloadOnConfigAndPublic(): Plugin {
  return {
    name: 'auto-reload-config-and-public',
    handleHotUpdate({ file, modules, server }) {
      const normalized = file.replace(/\\/g, '/');
      if (normalized.endsWith('/src/config/weddingConfig.ts')) {
        // Bắt buộc invalidate moduleGraph trước khi full-reload để Vite không trả về bản cache cũ
        for (const mod of modules) {
          server.moduleGraph.invalidateModule(mod);
        }
        server.ws.send({ type: 'full-reload', path: '*' });
        return [];
      }
    },
    configureServer(server) {
      const reloadIfPublic = (file: string) => {
        if (file.replace(/\\/g, '/').includes('/public/')) {
          server.ws.send({ type: 'full-reload', path: '*' });
        }
      };

      server.watcher.on('change', reloadIfPublic);
      server.watcher.on('add', reloadIfPublic);
      server.watcher.on('unlink', reloadIfPublic);
    },
  };
}

export default defineConfig(({ command }) => ({
  // Dev dùng '/' để HMR WebSocket ổn định tuyệt đối; Build dùng './' cho cả Docker lẫn GitHub Pages
  base: command === 'build' ? './' : '/',
  plugins: [react(), autoReloadOnConfigAndPublic()],
  server: {
    host: true,
    port: 5173,
    strictPort: false,
    hmr: {
      overlay: true,
    },
    watch: {
      // Đảm bảo bắt sự kiện Ctrl + S ổn định trên ổ đĩa ngoài Windows (H:\) và Docker volume
      usePolling: true,
      interval: 100,
      awaitWriteFinish: {
        stabilityThreshold: 80,
        pollInterval: 50,
      },
      ignored: ['**/node_modules/**', '**/dist/**', '**/.git/**'],
    },
  },
  build: {
    target: 'es2020',
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom'],
          motion: ['framer-motion'],
          icons: ['lucide-react'],
        },
      },
    },
  },
}));
