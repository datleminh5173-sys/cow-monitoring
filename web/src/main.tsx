import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import App from './App.tsx';
import { registerSW } from 'virtual:pwa-register';

// Kích hoạt Service Worker PWA tự động nạp cache và chạy Offline
registerSW({
  immediate: true,
  onNeedRefresh() {
    console.log('[PWA] Bản cập nhật mới khả dụng, nạp cache nền.');
  },
  onOfflineReady() {
    console.log('[PWA] Hệ thống Cow IOC đã sẵn sàng hoạt động Offline.');
  },
});

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
