import { useState, useEffect } from 'react';
import { ArrowRight } from 'lucide-react';

interface IntroScreenProps {
  onComplete: () => void;
}

export default function IntroScreen({ onComplete }: IntroScreenProps) {
  const [phase, setPhase] = useState<'intro' | 'dispersing'>('intro');

  // Auto transition after 6 seconds if not clicked
  useEffect(() => {
    const timer = setTimeout(() => {
      triggerDisperse();
    }, 6000);

    return () => clearTimeout(timer);
  }, []);

  const triggerDisperse = () => {
    setPhase('dispersing');
    setTimeout(() => {
      onComplete();
    }, 850);
  };

  return (
    <div 
      className={`fixed inset-0 z-50 flex items-center justify-center overflow-hidden transition-opacity duration-700 select-none ${
        phase === 'dispersing' ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* 1. Moving Green Pasture, Blue Sky & Cows Grazing */}
      <div className="absolute inset-0 z-0">
        <video
          src="/media/intro_pasture.mp4"
          autoPlay
          loop
          muted
          playsInline
          className="w-full h-full object-cover scale-105 filter brightness-[0.88] contrast-[1.05]"
        />
        <div 
          className="absolute inset-0 bg-cover bg-center -z-10"
          style={{ backgroundImage: 'url(/assets/cow_pasture.jpg)' }}
        />
        <div className="absolute inset-0 bg-black/45 backdrop-blur-[1px]" />
      </div>

      {/* 2. Center Stage: The 2 Big Clean Logos Side by Side */}
      <div className="relative z-10 flex flex-col items-center justify-center max-w-5xl px-6 text-center">
        {/* Logos Container */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-10 sm:gap-16 my-8">
          {/* Sumo Robotic Big Logo (Glides to Top-Left on exit) */}
          <div 
            className={`transition-all duration-700 ease-in-out transform flex items-center justify-center ${
              phase === 'dispersing' 
                ? '-translate-x-[42vw] -translate-y-[40vh] scale-40 opacity-0' 
                : 'translate-x-0 translate-y-0 scale-100 opacity-100'
            }`}
          >
            <img 
              src="/assets/logos/logo-yellow.png" 
              alt="Sumo Robotics" 
              className="h-24 sm:h-32 w-auto object-contain drop-shadow-[0_10px_30px_rgba(0,0,0,0.6)]"
            />
          </div>

          {/* Clean elegant divider line */}
          <div 
            className={`h-16 w-[1.5px] bg-white/30 hidden sm:block transition-all duration-500 ${
              phase === 'dispersing' ? 'scale-0 opacity-0' : 'scale-100 opacity-100'
            }`}
          />

          {/* TH True Milk Big Logo on Pure White Background Card (Glides to Top-Right on exit) */}
          <div 
            className={`transition-all duration-700 ease-in-out transform flex items-center justify-center ${
              phase === 'dispersing' 
                ? 'translate-x-[42vw] -translate-y-[40vh] scale-40 opacity-0' 
                : 'translate-x-0 translate-y-0 scale-100 opacity-100'
            }`}
          >
            <div className="bg-white rounded-2xl px-6 py-4 shadow-2xl shadow-black/50 flex items-center justify-center">
              <img 
                src="/assets/logos/th_milk_clean.png" 
                alt="TH True Milk" 
                className="h-20 sm:h-26 w-auto object-contain"
              />
            </div>
          </div>
        </div>

        {/* Title & Slogan */}
        <div 
          className={`space-y-3 transition-all duration-500 ${
            phase === 'dispersing' ? 'translate-y-8 opacity-0' : 'translate-y-0 opacity-100'
          }`}
        >
          <h1 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight drop-shadow-lg">
            HỆ THỐNG ĐIỀU KHIỂN & GIÁM SÁT TRANG TRẠI THÔNG MINH
          </h1>
          <p className="text-sm sm:text-base text-neutral-100 max-w-2xl mx-auto font-medium drop-shadow-md">
            Thị giác máy tính AI nhận diện cá thể, phân tích tư thế khung xương, dáng đi tật nguyền & giám sát máng cỏ
          </p>
        </div>

        {/* Main Action Button (Centered) */}
        <div 
          className={`mt-8 flex items-center justify-center transition-all duration-500 ${
            phase === 'dispersing' ? 'scale-90 opacity-0' : 'scale-100 opacity-100'
          }`}
        >
          <button
            onClick={triggerDisperse}
            className="px-9 py-3.5 bg-amber-500 hover:bg-amber-400 text-black font-bold text-sm rounded-xl flex items-center gap-2.5 shadow-2xl shadow-amber-500/40 hover:scale-105 active:scale-95 transition-all cursor-pointer"
          >
            <span>VÀO BẢNG ĐIỀU KHIỂN TRUNG TÂM</span>
            <ArrowRight className="w-4 h-4 stroke-[2.5]" />
          </button>
        </div>
      </div>
    </div>
  );
}
