path = 'web/src/components/Header.tsx'
content = open(path, 'r', encoding='utf-8').read()

header_bar_old = '''    <header className="h-14 bg-[#0e0e0e] border-b border-white/[0.08] px-4 flex items-center justify-between z-30 select-none shrink-0 relative">
      {/* LEFT: 3-Bar Hamburger Button + 2 Logos */}
      <div className="flex items-center gap-3">
        {/* Nút 3 gạch (Hamburger) để mở / đóng thanh menu bên trái */}
        <button
          onClick={onToggleMenu}
          className={`p-2.5 rounded-xl text-white transition-all cursor-pointer border-0 ${
            isMenuOpen
              ? 'bg-[#2a2a2a] shadow-[0_6px_18px_rgba(0,0,0,0.85)]'
              : 'bg-[#181818] hover:bg-[#242424] shadow-[0_3px_10px_rgba(0,0,0,0.6)] hover:shadow-[0_8px_20px_rgba(0,0,0,0.85)] hover:-translate-y-0.5 active:translate-y-0'
          }`}
          title="Bật/Tắt thanh menu"
          aria-label="Menu"
        >
          <Menu className="w-4 h-4 text-white" />
        </button>

        {/* Logo 1: Sumo Robotics */}
        <div className="flex items-center gap-2 pl-1">
          <img
            src="/assets/logos/logo-yellow.png"
            alt="Sumo Robotics"
            className="h-7 w-auto object-contain"
          />
          <span className="hidden sm:inline-block text-xs font-semibold text-neutral-300">
            Sumo Robotics
          </span>
        </div>

        {/* Subtle separator */}
        <div className="h-5 w-[1px] bg-white/10 hidden sm:block" />'''

header_bar_new = '''    <header className={`h-14 border-b px-4 flex items-center justify-between z-30 select-none shrink-0 relative transition-colors ${
      theme === 'light' ? 'bg-white border-slate-200 text-slate-900 shadow-2xs' : 'bg-[#0e0e0e] border-white/[0.08] text-white'
    }`}>
      {/* LEFT: 3-Bar Hamburger Button + 2 Logos */}
      <div className="flex items-center gap-3">
        {/* Nút 3 gạch (Hamburger) để mở / đóng thanh menu bên trái */}
        <button
          onClick={onToggleMenu}
          className={`p-2.5 rounded-xl transition-all cursor-pointer border-0 ${
            theme === 'light'
              ? isMenuOpen
                ? 'bg-slate-200 text-slate-900 shadow-xs'
                : 'bg-slate-100 hover:bg-slate-200 text-slate-800 shadow-2xs hover:-translate-y-0.5 active:translate-y-0'
              : isMenuOpen
                ? 'bg-[#2a2a2a] text-white shadow-[0_6px_18px_rgba(0,0,0,0.85)]'
                : 'bg-[#181818] hover:bg-[#242424] text-white shadow-[0_3px_10px_rgba(0,0,0,0.6)] hover:shadow-[0_8px_20px_rgba(0,0,0,0.85)] hover:-translate-y-0.5 active:translate-y-0'
          }`}
          title="Bật/Tắt thanh menu"
          aria-label="Menu"
        >
          <Menu className={`w-4 h-4 ${theme === 'light' ? 'text-slate-800' : 'text-white'}`} />
        </button>

        {/* Logo 1: Sumo Robotics */}
        <div className="flex items-center gap-2 pl-1">
          <img
            src="/assets/logos/logo-yellow.png"
            alt="Sumo Robotics"
            className="h-7 w-auto object-contain"
          />
          <span className={`hidden sm:inline-block text-xs font-semibold ${theme === 'light' ? 'text-slate-800' : 'text-neutral-300'}`}>
            Sumo Robotics
          </span>
        </div>

        {/* Subtle separator */}
        <div className={`h-5 w-[1px] hidden sm:block ${theme === 'light' ? 'bg-slate-300' : 'bg-white/10'}`} />'''

# Header action buttons (Intro, Settings, Notifications, User)
buttons_old = '''        {/* NÚT XEM INTRO (Không tự động hiện, chỉ mở khi người dùng muốn xem) */}
        {onOpenIntro && (
          <button
            onClick={onOpenIntro}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#16161a] hover:bg-[#25252c] text-neutral-300 hover:text-white transition-all cursor-pointer border border-white/10 text-xs font-mono shadow-sm"
            title="Xem màn hình giới thiệu hệ thống AI"
          >
            <Play className="w-3.5 h-3.5 fill-current text-emerald-400" />
            <span className="font-medium">Intro</span>
          </button>
        )}

        {/* NÚT MỞ SUMO WEB ADMIN STUDIO */}
        {(onOpenAdminStudio || onNavigateToView) && (
          <button
            onClick={() => {
              if (onOpenAdminStudio) onOpenAdminStudio();
              else if (onNavigateToView) onNavigateToView('admin_studio');
            }}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 hover:text-amber-200 transition-all cursor-pointer border border-amber-500/50 text-xs font-mono shadow-[0_0_12px_rgba(245,158,11,0.2)]"
            title="Mở Web Admin Studio (Cấu hình độ phân giải, độ nhạy, 4-in-1, detect, pose, seg, depth, khám bệnh)"
          >
            <Radio className="w-3.5 h-3.5 text-amber-400 animate-pulse" />
            <span className="font-bold">⚙️ Web Admin</span>
            <span className="hidden sm:inline text-[9px] px-1 py-0.2 rounded bg-black/50 text-amber-300 font-extrabold border border-amber-500/40">
              CHỈNH AI
            </span>
          </button>
        )}

        {/* 5. NÚT BÁNH RĂNG (CÀI ĐẶT THỊ GIÁC AI & HỆ THỐNG) */}
        <button
          onClick={() => togglePopup('settings')}
          className={`p-2 rounded-xl text-white transition-all cursor-pointer border-0 ${
            activePopup === 'settings'
              ? 'bg-white text-black shadow-[0_6px_18px_rgba(255,255,255,0.25)]'
              : 'bg-[#181818] hover:bg-[#242424] shadow-[0_3px_10px_rgba(0,0,0,0.6)] hover:shadow-[0_8px_20px_rgba(0,0,0,0.85)] hover:-translate-y-0.5 active:translate-y-0'
          }`}
          title="Cài đặt mô hình AI & Tham số hệ thống"
          aria-label="Cài đặt"
        >
          <Settings className={`w-4 h-4 ${activePopup === 'settings' ? 'text-black' : 'text-white'}`} />
        </button>

        {/* 6. NÚT CHUÔNG THÔNG BÁO THỜI GIAN THỰC */}
        <div className="relative">
          <button
            onClick={() => togglePopup('notifications')}
            className={`p-2 rounded-xl text-white transition-all cursor-pointer border-0 relative ${
              activePopup === 'notifications'
                ? 'bg-white text-black shadow-[0_6px_18px_rgba(255,255,255,0.25)]'
                : 'bg-[#181818] hover:bg-[#242424] shadow-[0_3px_10px_rgba(0,0,0,0.6)] hover:shadow-[0_8px_20px_rgba(0,0,0,0.85)] hover:-translate-y-0.5 active:translate-y-0'
            }`}
            title="Trung tâm cảnh báo chuồng trại thời gian thực"
            aria-label="Thông báo"
          >
            <Bell className={`w-4 h-4 ${activePopup === 'notifications' ? 'text-black' : 'text-white'}`} />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 px-1.5 py-0.2 min-w-[18px] h-[18px] rounded-full bg-white text-black text-[10px] font-mono font-black flex items-center justify-center border-2 border-[#0e0e0e] shadow-sm animate-pulse">
                {unreadCount}
              </span>
            )}
          </button>
        </div>

        {/* 7. NÚT TÀI KHOẢN & CA TRỰC HÌNH NGƯỜI */}
        <button
          onClick={() => togglePopup('user')}
          className={`p-2 rounded-xl text-white transition-all cursor-pointer border-0 ${
            activePopup === 'user'
              ? 'bg-white text-black shadow-[0_6px_18px_rgba(255,255,255,0.25)]'
              : 'bg-[#181818] hover:bg-[#242424] shadow-[0_3px_10px_rgba(0,0,0,0.6)] hover:shadow-[0_8px_20px_rgba(0,0,0,0.85)] hover:-translate-y-0.5 active:translate-y-0'
          }`}
          title="Thông tin tài khoản & Bàn giao ca trực"
          aria-label="Tài khoản"
        >
          <User className={`w-4 h-4 ${activePopup === 'user' ? 'text-black' : 'text-white'}`} />
        </button>'''

buttons_new = '''        {/* NÚT XEM INTRO (Không tự động hiện, chỉ mở khi người dùng muốn xem) */}
        {onOpenIntro && (
          <button
            onClick={onOpenIntro}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl transition-all cursor-pointer border text-xs font-mono shadow-2xs ${
              theme === 'light'
                ? 'bg-slate-100 hover:bg-slate-200 text-slate-700 hover:text-slate-900 border-slate-200'
                : 'bg-[#16161a] hover:bg-[#25252c] text-neutral-300 hover:text-white border-white/10'
            }`}
            title="Xem màn hình giới thiệu hệ thống AI"
          >
            <Play className="w-3.5 h-3.5 fill-current text-emerald-500" />
            <span className="font-medium">Intro</span>
          </button>
        )}

        {/* NÚT MỞ SUMO WEB ADMIN STUDIO */}
        {(onOpenAdminStudio || onNavigateToView) && (
          <button
            onClick={() => {
              if (onOpenAdminStudio) onOpenAdminStudio();
              else if (onNavigateToView) onNavigateToView('admin_studio');
            }}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl transition-all cursor-pointer border text-xs font-mono ${
              theme === 'light'
                ? 'bg-amber-100 hover:bg-amber-200 text-amber-900 border-amber-300 shadow-2xs'
                : 'bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 hover:text-amber-200 border-amber-500/50 shadow-[0_0_12px_rgba(245,158,11,0.2)]'
            }`}
            title="Mở Web Admin Studio (Cấu hình độ phân giải, độ nhạy, 4-in-1, detect, pose, seg, depth, khám bệnh)"
          >
            <Radio className="w-3.5 h-3.5 text-amber-500 animate-pulse" />
            <span className="font-bold">⚙️ Web Admin</span>
            <span className={`hidden sm:inline text-[9px] px-1 py-0.2 rounded font-extrabold border ${
              theme === 'light' ? 'bg-amber-200 text-amber-950 border-amber-400' : 'bg-black/50 text-amber-300 border-amber-500/40'
            }`}>
              CHỈNH AI
            </span>
          </button>
        )}

        {/* 5. NÚT BÁNH RĂNG (CÀI ĐẶT THỊ GIÁC AI & HỆ THỐNG) */}
        <button
          onClick={() => togglePopup('settings')}
          className={`p-2 rounded-xl transition-all cursor-pointer border-0 ${
            activePopup === 'settings'
              ? (theme === 'light' ? 'bg-slate-900 text-white shadow-sm' : 'bg-white text-black shadow-[0_6px_18px_rgba(255,255,255,0.25)]')
              : (theme === 'light' ? 'bg-slate-100 hover:bg-slate-200 text-slate-700 shadow-2xs hover:-translate-y-0.5 active:translate-y-0' : 'bg-[#181818] hover:bg-[#242424] text-white shadow-[0_3px_10px_rgba(0,0,0,0.6)] hover:shadow-[0_8px_20px_rgba(0,0,0,0.85)] hover:-translate-y-0.5 active:translate-y-0')
          }`}
          title="Cài đặt mô hình AI & Tham số hệ thống"
          aria-label="Cài đặt"
        >
          <Settings className={`w-4 h-4 ${activePopup === 'settings' ? (theme === 'light' ? 'text-white' : 'text-black') : (theme === 'light' ? 'text-slate-700' : 'text-white')}`} />
        </button>

        {/* 6. NÚT CHUÔNG THÔNG BÁO THỜI GIAN THỰC */}
        <div className="relative">
          <button
            onClick={() => togglePopup('notifications')}
            className={`p-2 rounded-xl transition-all cursor-pointer border-0 relative ${
              activePopup === 'notifications'
                ? (theme === 'light' ? 'bg-slate-900 text-white shadow-sm' : 'bg-white text-black shadow-[0_6px_18px_rgba(255,255,255,0.25)]')
                : (theme === 'light' ? 'bg-slate-100 hover:bg-slate-200 text-slate-700 shadow-2xs hover:-translate-y-0.5 active:translate-y-0' : 'bg-[#181818] hover:bg-[#242424] text-white shadow-[0_3px_10px_rgba(0,0,0,0.6)] hover:shadow-[0_8px_20px_rgba(0,0,0,0.85)] hover:-translate-y-0.5 active:translate-y-0')
            }`}
            title="Trung tâm cảnh báo chuồng trại thời gian thực"
            aria-label="Thông báo"
          >
            <Bell className={`w-4 h-4 ${activePopup === 'notifications' ? (theme === 'light' ? 'text-white' : 'text-black') : (theme === 'light' ? 'text-slate-700' : 'text-white')}`} />
            {unreadCount > 0 && (
              <span className={`absolute -top-1 -right-1 px-1.5 py-0.2 min-w-[18px] h-[18px] rounded-full text-[10px] font-mono font-black flex items-center justify-center border-2 shadow-sm animate-pulse ${
                theme === 'light' ? 'bg-rose-500 text-white border-white' : 'bg-white text-black border-[#0e0e0e]'
              }`}>
                {unreadCount}
              </span>
            )}
          </button>
        </div>

        {/* 7. NÚT TÀI KHOẢN & CA TRỰC HÌNH NGƯỜI */}
        <button
          onClick={() => togglePopup('user')}
          className={`p-2 rounded-xl transition-all cursor-pointer border-0 ${
            activePopup === 'user'
              ? (theme === 'light' ? 'bg-slate-900 text-white shadow-sm' : 'bg-white text-black shadow-[0_6px_18px_rgba(255,255,255,0.25)]')
              : (theme === 'light' ? 'bg-slate-100 hover:bg-slate-200 text-slate-700 shadow-2xs hover:-translate-y-0.5 active:translate-y-0' : 'bg-[#181818] hover:bg-[#242424] text-white shadow-[0_3px_10px_rgba(0,0,0,0.6)] hover:shadow-[0_8px_20px_rgba(0,0,0,0.85)] hover:-translate-y-0.5 active:translate-y-0')
          }`}
          title="Thông tin tài khoản & Bàn giao ca trực"
          aria-label="Tài khoản"
        >
          <User className={`w-4 h-4 ${activePopup === 'user' ? (theme === 'light' ? 'text-white' : 'text-black') : (theme === 'light' ? 'text-slate-700' : 'text-white')}`} />
        </button>'''

# 3 Popups Containers
popups_old = '<div className="absolute right-4 top-14 w-[380px] sm:w-[420px] bg-[#121216] border border-white/20 rounded-2xl shadow-[0_24px_64px_rgba(0,0,0,0.95)] p-4 z-50 text-xs text-neutral-300 max-h-[85vh] overflow-y-auto scrollbar-thin animate-fadeIn">'
popups_new = '<div className={`absolute right-4 top-14 w-[380px] sm:w-[420px] rounded-2xl shadow-2xl p-4 z-50 text-xs max-h-[85vh] overflow-y-auto scrollbar-thin animate-fadeIn border ${theme === "light" ? "bg-white border-slate-200 text-slate-800" : "bg-[#121216] border-white/20 text-neutral-300"}`}'

content = content.replace(header_bar_old, header_bar_new)
content = content.replace(buttons_old, buttons_new)
content = content.replace(popups_old, popups_new)

open(path, 'w', encoding='utf-8').write(content)
print("Finished updating Header.tsx")

