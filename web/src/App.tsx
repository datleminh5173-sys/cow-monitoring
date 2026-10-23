import { useState, useEffect } from 'react';
import Header from './components/Header';
import Sidebar, { ActiveModule } from './components/Sidebar';
import MultiBarnView from './components/MultiBarnView';
import StandardCameraView from './components/StandardCameraView';
import SmartCoolingView from './components/SmartCoolingView';
import FeedingAGVView from './components/FeedingAGVView';
import DraftingGateView from './components/DraftingGateView';
import ClosedLoopProcessView from './components/ClosedLoopProcessView';
import PlcTicker from './components/PlcTicker';
import FooterTelemetry from './components/FooterTelemetry';
import AddDeviceModal from './components/AddDeviceModal';
import CommandPalette from './components/CommandPalette';
import IntroScreen from './components/IntroScreen';
import { 
  clusters, 
  initialDevices, 
  initialAlerts 
} from './data/mockData';
import { Device, CowAlert } from './types';

export default function App() {
  // Always active on start as requested by the user
  const [isIntroActive, setIsIntroActive] = useState(true);
  const [selectedClusterId, setSelectedClusterId] = useState<string>('C1');
  const [activeModule, setActiveModule] = useState<ActiveModule>('multi_barn');
  const [targetBarnForCamera, setTargetBarnForCamera] = useState<string>('B-01');
  
  const [devices, setDevices] = useState<Device[]>(initialDevices);
  const [alerts, setAlerts] = useState<CowAlert[]>(initialAlerts);
  const [isAddDeviceOpen, setIsAddDeviceOpen] = useState(false);
  const [isCommandPaletteOpen, setIsCommandPaletteOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    // Clear any previous skip setting so intro plays smoothly
    localStorage.removeItem('skip_intro_screen');
  }, []);

  const handleDispatchAction = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(prev => prev === msg ? null : prev);
    }, 4500);
  };

  const handleUpdateAlert = (updatedAlert: CowAlert) => {
    setAlerts(prev => prev.map(a => a.id === updatedAlert.id ? updatedAlert : a));
  };

  const handleAddDevice = (newDevice: Device) => {
    setDevices(prev => [newDevice, ...prev]);
    handleDispatchAction(`Đã thêm thiết bị "${newDevice.name}" (${newDevice.ipAddress}) vào ô chuồng ${newDevice.barnId}!`);
  };

  const criticalAlertsCount = alerts.filter(a => a.severity === 'critical').length;
  const onlineDevicesCount = devices.filter(d => d.status === 'online').length;

  return (
    <div className="h-screen w-screen flex flex-col bg-[#080a0f] text-[#f1f5f9] overflow-hidden select-none relative font-sans">
      {/* 🎬 Cinematic Intro Screen (Moving green pasture, cows grazing with 2 large logos) */}
      {isIntroActive && (
        <IntroScreen onComplete={() => setIsIntroActive(false)} />
      )}

      {/* 1. TOP HEADER (FULL 100% WIDTH): 2 Large Logos on both sides */}
      <Header
        clusters={clusters}
        selectedClusterId={selectedClusterId}
        onSelectCluster={setSelectedClusterId}
        onOpenAddDevice={() => setIsAddDeviceOpen(true)}
        onOpenCommandPalette={() => setIsCommandPaletteOpen(true)}
        criticalAlertsCount={criticalAlertsCount}
        onlineDevicesCount={onlineDevicesCount}
        totalDevicesCount={devices.length}
      />

      {/* 2. BODY AREA (BENEATH TOP HEADER): Left Sidebar + Right Workspace */}
      <div className="flex-1 flex overflow-hidden relative">
        {/* Standalone Left Sidebar Navigation (SumoLab Proposal Modules) */}
        <Sidebar
          activeModule={activeModule}
          onSelectModule={setActiveModule}
          alertsCount={alerts.length}
        />

        {/* Right Main Content Area */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Main Viewport Content */}
          <main className="flex-1 flex overflow-hidden relative">
            
            {/* Phân hệ 1: 🏢 Quản Lý Đa Chuồng (Ma Trận 12 Chuồng 60m × 24m) */}
            {activeModule === 'multi_barn' && (
              <MultiBarnView
                alerts={alerts}
                onNavigateToModule={(mod: string, barnId?: string) => {
                  if (barnId) setTargetBarnForCamera(barnId);
                  if (mod === 'standard_cameras') setActiveModule('standard_cameras');
                  else if (mod === 'smart_cooling') setActiveModule('smart_cooling');
                  else if (mod === 'feed_agv') setActiveModule('feed_agv');
                  else if (mod === 'drafting_gate') setActiveModule('drafting_gate');
                  else if (mod === 'closed_loop') setActiveModule('closed_loop');
                }}
                onDispatchAction={handleDispatchAction}
              />
            )}

            {/* Phân hệ 2: 🎥 Hệ Thống 6 Camera Chuẩn SumoLab (Mặt Bằng 60m × 24m Slide 04) */}
            {activeModule === 'standard_cameras' && (
              <StandardCameraView
                initialBarnId={targetBarnForCamera}
                onDispatchAction={handleDispatchAction}
              />
            )}

            {/* Phân hệ 3: ❄️ Làm Mát Thông Minh (Tiết Kiệm 50% Nước - Slide 14) */}
            {activeModule === 'smart_cooling' && (
              <SmartCoolingView
                onDispatchAction={handleDispatchAction}
              />
            )}

            {/* Phân hệ 4: 🤖 Robot AGV Máng Cỏ (Giảm 70% Nhân Công - Slide 14) */}
            {activeModule === 'feed_agv' && (
              <FeedingAGVView
                onDispatchAction={handleDispatchAction}
              />
            )}

            {/* Phân hệ 5: 🚪 Cổng Tách Đàn & Bệnh Xá Thú Y (Slide 06 & 08) */}
            {activeModule === 'drafting_gate' && (
              <DraftingGateView
                alerts={alerts}
                onDispatchAction={handleDispatchAction}
              />
            )}

            {/* Phân hệ 6: 🔄 Quy Trình 6 Bước O&M & Đánh Giá AI 20.717 Cá Thể (Slide 07 & 12) */}
            {activeModule === 'closed_loop' && (
              <ClosedLoopProcessView
                onDispatchAction={handleDispatchAction}
              />
            )}
          </main>

          {/* Bottom PLC Telemetry & Event Ticker (36px) */}
          <PlcTicker />

          {/* Bottom Telemetry Footer */}
          <FooterTelemetry toastMessage={toastMessage} />
        </div>
      </div>

      {/* Add Device Modal */}
      <AddDeviceModal
        isOpen={isAddDeviceOpen}
        onClose={() => setIsAddDeviceOpen(false)}
        onAddDevice={handleAddDevice}
      />

      {/* Command Palette (Ctrl+K) */}
      <CommandPalette
        isOpen={isCommandPaletteOpen}
        onClose={() => setIsCommandPaletteOpen(false)}
        onSelectAction={action => {
          if (action === 'tab_multi_barn') setActiveModule('multi_barn');
          if (action === 'tab_standard_cameras') setActiveModule('standard_cameras');
          if (action === 'tab_smart_cooling') setActiveModule('smart_cooling');
          if (action === 'tab_feed_agv') setActiveModule('feed_agv');
          if (action === 'tab_drafting_gate') setActiveModule('drafting_gate');
          if (action === 'tab_closed_loop') setActiveModule('closed_loop');
          
          if (action === 'action_heat_stress') {
            setActiveModule('smart_cooling');
            handleDispatchAction('⚡ Đã kích hoạt chế độ làm mát cấp tốc trước giờ vắt sữa!');
          }
          if (action === 'action_start_agv') {
            setActiveModule('feed_agv');
            handleDispatchAction('🚀 Khởi động Robot AGV SumoLab #01 vun cỏ máng ăn!');
          }
          if (action === 'action_route_cow') {
            setActiveModule('drafting_gate');
            handleDispatchAction('⚡ Cổng phân đàn PLC đã kích hoạt lệnh gạt cho bò #VN-8842 sang Ô Bệnh Xá T-02!');
          }
        }}
        onOpenAddDevice={() => setIsAddDeviceOpen(true)}
      />
    </div>
  );
}
