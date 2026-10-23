import fs from 'fs';
import path from 'path';

const SRC = 'd:\\DU_AN_DAT\\cow-monitoring\\presentation-app\\src';

const files = {
  'App.tsx': `import { useState } from 'react';
import Navigation from './components/Navigation';
import Presentation from './components/Presentation';
import LiveCommandCenter from './components/LiveCommandCenter';
import TechnicalBenchmark from './components/TechnicalBenchmark';
import Infrastructure from './components/Infrastructure';

function App() {
  const [activeTab, setActiveTab] = useState('presentation');
  const [isFullscreen, setIsFullscreen] = useState(false);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().catch(err => console.log(err));
      setIsFullscreen(true);
    } else {
      document.exitFullscreen();
      setIsFullscreen(false);
    }
  };

  return (
    <div className="bg-[#030303] text-zinc-200 min-h-screen font-mono selection:bg-zinc-800 selection:text-white">
      <Navigation activeTab={activeTab} setActiveTab={setActiveTab} toggleFullscreen={toggleFullscreen} isFullscreen={isFullscreen} />
      
      <main className="pt-16 pb-10">
        {activeTab === 'presentation' && <Presentation />}
        {activeTab === 'command-center' && <LiveCommandCenter />}
        {activeTab === 'technical' && <TechnicalBenchmark />}
        {activeTab === 'infrastructure' && <Infrastructure />}
      </main>
      
      <footer className="py-6 text-center text-xs text-zinc-600 border-t border-white/5 bg-black/80 backdrop-blur-xl">
        SYSTEM: TH TRUE MILK AI MONITORING INITIATIVE | STATUS: ONLINE | DATETIME: 2026-10-10
      </footer>
    </div>
  );
}

export default App;
`,

  'components/Navigation.tsx': `import { MonitorPlay, LayoutDashboard, BarChart3, Network, Maximize, Minimize } from 'lucide-react';

interface Props {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  toggleFullscreen: () => void;
  isFullscreen: boolean;
}

export default function Navigation({ activeTab, setActiveTab, toggleFullscreen, isFullscreen }: Props) {
  const tabs = [
    { id: 'presentation', label: 'Presentation', icon: MonitorPlay },
    { id: 'command-center', label: 'Live Command Center', icon: LayoutDashboard },
    { id: 'technical', label: 'Technical & ROI', icon: BarChart3 },
    { id: 'infrastructure', label: 'Infrastructure', icon: Network },
  ];

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-black/60 backdrop-blur-xl border-b border-white/10 px-6 py-3 flex items-center justify-between">
      <div className="flex items-center gap-4">
        <div className="font-bold text-white tracking-widest text-lg">TH TRUE MILK <span className="text-zinc-500 font-light">AI</span></div>
      </div>
      
      <nav className="flex items-center gap-2">
        {tabs.map(tab => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={\`flex items-center gap-2 px-4 py-2 text-sm transition-colors \${isActive ? 'bg-white/10 text-white' : 'text-zinc-400 hover:text-zinc-200 hover:bg-white/5'}\`}
            >
              <Icon size={16} />
              {tab.label}
            </button>
          );
        })}
      </nav>

      <button onClick={toggleFullscreen} className="text-zinc-400 hover:text-white p-2">
        {isFullscreen ? <Minimize size={18} /> : <Maximize size={18} />}
      </button>
    </header>
  );
}
`,

  'components/Presentation.tsx': `import ScrollyVideo from './ScrollyVideo';

export default function Presentation() {
  return (
    <div className="flex flex-col">
      <section className="min-h-screen flex flex-col items-center justify-center text-center px-4">
        <h1 className="text-5xl md:text-7xl font-bold tracking-tight mb-6 text-white">
          COW MONITORING <span className="text-zinc-600">SYSTEM</span>
        </h1>
        <p className="text-xl text-zinc-400 max-w-3xl mb-12">
          Chương 1: Bài toán thực tế tại Đại trang trại TH True Milk Nghĩa Đàn. Quy mô 70,000+ cá thể, chi phí thức ăn TMR chiếm 60-70%.
        </p>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full max-w-5xl">
          {[
             { t: "70k+", d: "Cá thể quản lý" },
             { t: "60-70%", d: "Chi phí TMR" },
             { t: "Tỷ VNĐ", d: "Thiệt hại/năm nếu trễ bệnh" }
          ].map((s, i) => (
             <div key={i} className="border border-white/10 bg-black/40 p-8 flex flex-col items-center justify-center">
               <div className="text-4xl text-white font-semibold mb-2">{s.t}</div>
               <div className="text-sm text-zinc-500 uppercase tracking-widest">{s.d}</div>
             </div>
          ))}
        </div>
        <div className="mt-20 animate-bounce text-zinc-500">
          ↓ SCROLL TO EXPLORE ↓
        </div>
      </section>

      <ScrollyVideo />
    </div>
  );
}
`,

  'components/ScrollyVideo.tsx': `import { useRef, useEffect, useState } from 'react';

export default function ScrollyVideo() {
  const videoRef = useRef<HTMLVideoElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const handleScroll = () => {
      if (!containerRef.current) return;
      const { top, height } = containerRef.current.getBoundingClientRect();
      const windowHeight = window.innerHeight;
      
      const scrollProgress = Math.max(0, Math.min(1, (windowHeight - top) / (height + windowHeight)));
      setProgress(scrollProgress);
      
      if (videoRef.current && videoRef.current.duration) {
        // Scrub video based on progress
        videoRef.current.currentTime = scrollProgress * videoRef.current.duration;
      }
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <div ref={containerRef} className="relative h-[300vh] w-full bg-black">
      <div className="sticky top-0 h-screen w-full flex items-center justify-center overflow-hidden">
        <video 
          ref={videoRef}
          src="/media/media1.mp4"
          muted 
          playsInline
          className="absolute min-w-full min-h-full object-cover opacity-60"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black via-transparent to-black" />
        
        <div className="relative z-10 p-12 max-w-4xl border border-white/10 bg-black/60 backdrop-blur-xl">
          <h2 className="text-3xl font-bold text-white mb-4">Chương 2: Kiến trúc Hệ thống 4 Tầng AI</h2>
          <ul className="space-y-4 text-zinc-300">
            <li className="flex items-start gap-4 border-b border-white/5 pb-4">
              <span className="text-white font-bold">TẦNG 1</span>
              <span>YOLO26m Detection trên 53,076 ảnh, tracking ID cá thể.</span>
            </li>
            <li className="flex items-start gap-4 border-b border-white/5 pb-4">
              <span className="text-white font-bold">TẦNG 2</span>
              <span>Segmentation máng cỏ & Bunk Score.</span>
            </li>
            <li className="flex items-start gap-4 border-b border-white/5 pb-4">
              <span className="text-white font-bold">TẦNG 3</span>
              <span>Pose Estimation 16 keypoints (28-35 FPS thời gian thực trên RTX 5060 Ti).</span>
            </li>
            <li className="flex items-start gap-4">
              <span className="text-white font-bold">TẦNG 4</span>
              <span>Phân tích dáng đi Lameness & Nhận diện thẻ tai (Ear Tag OCR v1).</span>
            </li>
          </ul>
        </div>
      </div>
    </div>
  );
}
`,

  'components/LiveCommandCenter.tsx': `import { useState } from 'react';
import { Camera, Activity, AlertTriangle, ShieldCheck } from 'lucide-react';

export default function LiveCommandCenter() {
  const [selectedBarn, setSelectedBarn] = useState<number | null>(null);

  const generateBarns = (count: number) => {
    return Array.from({ length: count }, (_, i) => {
      const status = Math.random();
      let state = 'normal';
      if (status > 0.9) state = 'emergency';
      else if (status > 0.7) state = 'feed';
      
      return { id: i + 1, state };
    });
  };

  const barns = generateBarns(120);

  return (
    <div className="p-8 max-w-[1600px] mx-auto">
      <div className="flex justify-between items-end mb-8">
        <div>
          <h2 className="text-3xl font-bold text-white mb-2">LIVE COMMAND CENTER</h2>
          <p className="text-zinc-500">Giám sát 1,200 chuồng bò theo thời gian thực</p>
        </div>
        <div className="flex gap-2">
          {['Cụm TH #1', 'Cụm #2', 'Cụm #3', 'Cụm #4'].map((c, i) => (
            <button key={i} className={\`px-4 py-2 text-sm border \${i === 0 ? 'border-white text-white bg-white/10' : 'border-zinc-800 text-zinc-500 hover:text-white'}\`}>
              {c}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        <div className="lg:col-span-3">
          <div className="grid grid-cols-10 gap-2 mb-6">
            {barns.map(barn => {
              let borderClass = 'border-white/10 hover:border-white/30';
              let textClass = 'text-zinc-600';
              
              if (barn.state === 'feed') {
                borderClass = 'border-amber-500/50 bg-amber-500/5';
                textClass = 'text-amber-500';
              } else if (barn.state === 'emergency') {
                borderClass = 'border-red-500 bg-red-500/10 shadow-[0_0_10px_rgba(239,68,68,0.2)]';
                textClass = 'text-red-500';
              }

              if (selectedBarn === barn.id) {
                borderClass += ' ring-2 ring-white';
              }

              return (
                <button 
                  key={barn.id}
                  onClick={() => setSelectedBarn(barn.id)}
                  className={\`aspect-square border \${borderClass} flex items-center justify-center text-xs \${textClass} transition-all\`}
                >
                  #{barn.id.toString().padStart(3, '0')}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex flex-col gap-4">
          <div className="border border-zinc-800 bg-black/40 p-6 flex-1">
            {selectedBarn ? (
              <>
                <h3 className="text-xl font-bold text-white mb-4 border-b border-zinc-800 pb-2">CHUỒNG #{selectedBarn.toString().padStart(3, '0')}</h3>
                
                <div className="aspect-video bg-zinc-900 border border-zinc-800 mb-4 relative overflow-hidden flex items-center justify-center">
                  <video src="/media/media2.mp4" autoPlay loop muted className="absolute inset-0 w-full h-full object-cover opacity-50" />
                  <div className="absolute inset-0 border border-white/20 m-4 flex flex-col justify-between p-2">
                     <div className="text-[10px] text-green-500 font-mono flex items-center gap-1"><span className="w-2 h-2 bg-green-500 animate-pulse rounded-full"></span> LIVE STREAM REC-01</div>
                     <div className="flex justify-between">
                       <span className="text-[10px] bg-black/80 px-1 border border-white/10">BUNK SCORE: 2</span>
                       <span className="text-[10px] bg-black/80 px-1 border border-white/10">YOLO: 45 DETECTED</span>
                     </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-zinc-500">Tình trạng thức ăn</span>
                    <span className="text-amber-500 font-bold">Vơi 40%</span>
                  </div>
                  <div className="flex justify-between items-center text-sm">
                    <span className="text-zinc-500">Số lượng cá thể</span>
                    <span className="text-white font-bold">124</span>
                  </div>
                  <div className="flex justify-between items-center text-sm border-t border-zinc-800 pt-2">
                    <span className="text-zinc-500">Cảnh báo</span>
                    <span className="text-red-500 font-bold flex items-center gap-1"><AlertTriangle size={14}/> ID: TH-892 (Què)</span>
                  </div>
                </div>

                <div className="mt-8 flex flex-col gap-2">
                  <button className="bg-white text-black text-sm font-bold py-3 hover:bg-zinc-200 transition-colors uppercase tracking-widest">
                    Kích hoạt Robot đẩy thức ăn
                  </button>
                  <button className="border border-zinc-700 text-white text-sm py-3 hover:bg-zinc-900 transition-colors uppercase tracking-widest">
                    Gửi lệnh kiểm tra Thú y
                  </button>
                </div>
              </>
            ) : (
              <div className="h-full flex flex-col items-center justify-center text-zinc-600">
                <Camera size={48} className="mb-4 opacity-20" />
                <p>Chọn một chuồng để xem chi tiết</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
`,

  'components/TechnicalBenchmark.tsx': `import { Activity } from 'lucide-react';

export default function TechnicalBenchmark() {
  return (
    <div className="p-8 max-w-5xl mx-auto">
      <h2 className="text-3xl font-bold text-white mb-8">CHƯƠNG 3: SO SÁNH & ĐỐI CHIẾU CHUẨN QUỐC TẾ AI-GOKE</h2>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        <div className="border border-zinc-800 bg-black/40 p-8">
          <h3 className="text-xl font-bold text-white mb-6 flex items-center gap-2">
            <Activity className="text-blue-500" /> RGB-D Residual Feed Volume
          </h3>
          <ul className="space-y-4 text-zinc-400">
            <li className="flex justify-between border-b border-zinc-800 pb-2">
              <span>Mật độ thức ăn ước tính</span>
              <span className="text-white font-mono">85.44 kg/m³</span>
            </li>
            <li className="flex justify-between border-b border-zinc-800 pb-2">
              <span>Sai số (So với cân điện tử)</span>
              <span className="text-blue-400 font-mono">1.8% - 10.5%</span>
            </li>
            <li className="flex justify-between border-b border-zinc-800 pb-2">
              <span>Hiệu quả kinh tế (ROI)</span>
              <span className="text-green-500 font-mono">Tiết kiệm 3-5%</span>
            </li>
            <li className="flex justify-between border-b border-zinc-800 pb-2">
              <span>Chi phí y tế giảm</span>
              <span className="text-green-500 font-mono">40%</span>
            </li>
          </ul>
        </div>

        <div className="border border-zinc-800 bg-black/40 p-8">
          <h3 className="text-xl font-bold text-white mb-6">Bunk Score Matrix</h3>
          <div className="space-y-3">
            {[
              { s: 0, t: 'Trống trơn', a: 'Bổ sung ngay', c: 'bg-red-500/20 text-red-500 border-red-500/30' },
              { s: 1, t: 'Vơi nhiều', a: 'Thu gom & Bổ sung', c: 'bg-amber-500/20 text-amber-500 border-amber-500/30' },
              { s: 2, t: 'Còn ít, phân tán', a: 'Đẩy cỏ sát vào', c: 'bg-blue-500/20 text-blue-500 border-blue-500/30' },
              { s: '3-4', t: 'Đầy đặn', a: 'Đạt chuẩn', c: 'bg-green-500/20 text-green-500 border-green-500/30' }
            ].map(row => (
              <div key={row.s} className={\`border p-4 flex items-center justify-between \${row.c}\`}>
                <div className="font-mono font-bold text-lg">Score {row.s}</div>
                <div className="text-sm">{row.t} &rarr; <span className="font-bold">{row.a}</span></div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
`,

  'components/Infrastructure.tsx': `import { Server, Router, Camera, Cpu } from 'lucide-react';

export default function Infrastructure() {
  return (
    <div className="p-8 max-w-5xl mx-auto">
      <h2 className="text-3xl font-bold text-white mb-8">CHƯƠNG 4: HẠ TẦNG PHẦN CỨNG THỰC CHIẾN</h2>
      
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {[
          { icon: Camera, title: 'Hikvision IP67', desc: 'Camera chống chịu môi trường khắc nghiệt chuồng trại, độ phân giải cao' },
          { icon: Router, title: 'Switch PoE & RUT200', desc: 'Router công nghiệp cấp nguồn và kết nối mạng ổn định' },
          { icon: Cpu, title: 'Edge AI Nodes', desc: 'Trạm tính toán biên RTX 5060 Ti xử lý 28-35 FPS thời gian thực' },
          { icon: Server, title: 'Central Command Server', desc: 'Máy chủ lưu trữ và đồng bộ hóa báo cáo cho 1,200 chuồng' },
        ].map((item, i) => {
          const Icon = item.icon;
          return (
            <div key={i} className="border border-zinc-800 bg-black/40 p-6 flex gap-6 hover:border-zinc-600 transition-colors">
              <div className="text-zinc-500">
                <Icon size={48} strokeWidth={1} />
              </div>
              <div>
                <h3 className="text-xl font-bold text-white mb-2">{item.title}</h3>
                <p className="text-zinc-400 text-sm">{item.desc}</p>
              </div>
            </div>
          );
        })}
      </div>
      
      <div className="mt-12 border border-zinc-800 bg-zinc-900/50 p-8 text-center text-zinc-500 font-mono text-sm">
        [SƠ ĐỒ BẢN VẼ ĐẤU NỐI HẠ TẦNG ĐANG ĐƯỢC MÃ HÓA BẢO MẬT]
      </div>
    </div>
  );
}
`
};

for (const [filepath, content] of Object.entries(files)) {
  const fullpath = path.join(SRC, filepath);
  fs.mkdirSync(path.dirname(fullpath), { recursive: true });
  fs.writeFileSync(fullpath, content);
  console.log('Wrote', filepath);
}
