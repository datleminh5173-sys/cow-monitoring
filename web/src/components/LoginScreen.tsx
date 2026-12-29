import React, { useState } from 'react';
import {
  Lock,
  User,
  Eye,
  EyeOff,
  ArrowRight,
  AlertCircle,
  CheckCircle2,
  ShieldCheck,
} from 'lucide-react';
import { login, AuthUser } from '../lib/authStore';

interface LoginScreenProps {
  onLoginSuccess: (user: AuthUser) => void;
}

export default function LoginScreen({ onLoginSuccess }: LoginScreenProps) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [usernameInvalid, setUsernameInvalid] = useState(false);
  const [passwordInvalid, setPasswordInvalid] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setUsernameInvalid(false);
    setPasswordInvalid(false);

    if (!username.trim()) {
      setUsernameInvalid(true);
      setErrorMsg('Vui lòng nhập tên tài khoản.');
      return;
    }
    if (!password) {
      setPasswordInvalid(true);
      setErrorMsg('Vui lòng nhập mật khẩu.');
      return;
    }

    setIsLoading(true);

    setTimeout(() => {
      const res = login(username, password);
      if (res.success && res.user) {
        setIsSuccess(true);
        setTimeout(() => {
          onLoginSuccess(res.user!);
        }, 380);
      } else {
        setIsLoading(false);
        setUsernameInvalid(true);
        setPasswordInvalid(true);
        setErrorMsg(res.message || 'Tên đăng nhập hoặc mật khẩu không chính xác.');
      }
    }, 240);
  };

  const errorId = 'login-form-error';

  return (
    <div className="login-surface relative min-h-[100dvh] w-screen overflow-hidden bg-[#06090e] text-white font-sans select-none flex flex-col">
      {/* ================================================================= */}
      {/* 1. FULL-BLEED VIVID PHOTOGRAPHIC BACKDROP (Qiaomu Glassmorphism)  */}
      {/* ================================================================= */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-cover bg-center scale-[1.03] motion-safe:transition-transform motion-safe:duration-[1800ms]"
        style={{ backgroundImage: 'url(/assets/cow_pasture.jpg)' }}
      />
      {/* Balanced atmospheric scrim so the sunlit pasture glows through glass */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0"
        style={{
          background:
            'radial-gradient(circle at 28% 32%, rgba(245,158,11,0.16) 0%, rgba(10,14,22,0.18) 38%, rgba(6,9,14,0.78) 100%)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 bg-gradient-to-t from-[#06090e]/90 via-[#06090e]/25 to-[#06090e]/55"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 hidden lg:block bg-gradient-to-r from-[#06090e]/70 via-transparent to-[#06090e]/65"
      />

      {/* ================================================================= */}
      {/* 2. MINIMAL FLOATING TOP BRANDING BAR                              */}
      {/* ================================================================= */}
      <header className="relative z-10 flex items-center justify-between px-6 sm:px-10 lg:px-14 pt-6 sm:pt-8">
        <div className="flex items-center gap-3.5">
          <div className="h-10 sm:h-11 px-3 rounded-xl bg-white/95 shadow-[0_8px_24px_rgba(0,0,0,0.28)] flex items-center justify-center">
            <img
              src="/assets/logos/th_milk_clean.png"
              alt="TH True Milk"
              className="h-6 sm:h-7 w-auto object-contain"
            />
          </div>

          <span className="h-6 w-px bg-white/25" aria-hidden="true" />

          <div className="flex items-center gap-2.5">
            <img
              src="/assets/logos/logo-yellow.png"
              alt="Sumo Robotics"
              className="h-8 sm:h-9 w-auto object-contain drop-shadow-[0_4px_14px_rgba(0,0,0,0.45)]"
            />
            <div className="hidden sm:flex flex-col leading-tight">
              <span className="text-sm font-semibold tracking-tight text-white">
                Sumo Robotics
              </span>
              <span className="text-[11px] font-mono text-white/65">
                AI Vision Partner
              </span>
            </div>
          </div>
        </div>

        <div className="login-status-pill hidden sm:inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-[11px] font-mono">
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.9)]" />
          <span>IOC v4.2 · Online</span>
        </div>
      </header>

      {/* ================================================================= */}
      {/* 3. ASYMMETRIC BALANCED MAIN STAGE (Minimalism + Frosted Glass)    */}
      {/* ================================================================= */}
      <main className="relative z-10 flex-1 w-full max-w-[1380px] mx-auto px-6 sm:px-10 lg:px-14 py-8 lg:py-0 flex flex-col lg:flex-row items-center justify-center lg:justify-between gap-10 lg:gap-16">
        {/* LEFT: Dramatic minimalist typography over generous breathing space */}
        <section className="hidden lg:flex flex-col max-w-xl self-end pb-14 xl:pb-20">
          <h1 className="login-hero-title text-[46px] xl:text-[56px] font-semibold tracking-[-0.03em] leading-[1.05] text-white drop-shadow-[0_10px_30px_rgba(0,0,0,0.55)]">
            Trung tâm giám sát
            <br />
            đàn bò sữa AI
          </h1>

          <p className="login-hero-sub mt-5 text-[15px] leading-relaxed text-white/75 max-w-md drop-shadow-[0_4px_16px_rgba(0,0,0,0.6)]">
            Theo dõi trực tuyến sức khỏe, hành vi và cảnh báo sớm toàn trang trại từ một màn hình điều hành duy nhất.
          </p>

          <div className="login-hero-meta mt-8 flex items-center gap-6 text-[12px] font-mono text-white/70">
            <div>
              <span className="text-white font-semibold">3.500+</span> cá thể
            </div>
            <span className="w-px h-3.5 bg-white/25" aria-hidden="true" />
            <div>
              <span className="text-white font-semibold">24/7</span> thị giác AI
            </div>
            <span className="w-px h-3.5 bg-white/25" aria-hidden="true" />
            <div>
              <span className="text-white font-semibold">Realtime</span> đồng bộ
            </div>
          </div>
        </section>

        {/* Mobile compact title above card */}
        <div className="lg:hidden text-center max-w-sm">
          <h1 className="login-hero-title text-2xl sm:text-3xl font-semibold tracking-[-0.02em] leading-tight text-white drop-shadow-[0_4px_16px_rgba(0,0,0,0.6)]">
            Trung tâm giám sát đàn bò sữa AI
          </h1>
        </div>

        {/* RIGHT: Floating Glassmorphism Login Card */}
        <section
          aria-labelledby="login-heading"
          className="login-glass-card w-full max-w-[410px] rounded-[24px] p-7 sm:p-9 relative overflow-hidden"
        >
          {/* Subtle top specular glass glint */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 -right-24 w-56 h-56 rounded-full bg-amber-400/15 blur-3xl"
          />

          <div className="relative">
            <div className="mb-7">
              <h2
                id="login-heading"
                className="text-[26px] font-semibold tracking-[-0.02em] text-white"
              >
                Đăng nhập
              </h2>
              <p className="mt-1.5 text-[13.5px] text-white/65">
                Truy cập bảng điều hành trang trại IOC
              </p>
            </div>

            {/* Feedback Banner */}
            {errorMsg && (
              <div
                id={errorId}
                role="alert"
                className="mb-5 flex items-start gap-2.5 rounded-xl px-3.5 py-2.5 bg-rose-500/15 border border-rose-400/35 text-rose-100 text-[12.5px] leading-snug"
              >
                <AlertCircle className="w-4 h-4 text-rose-300 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            {isSuccess && (
              <div
                role="status"
                className="mb-5 flex items-center gap-2.5 rounded-xl px-3.5 py-2.5 bg-emerald-500/18 border border-emerald-400/35 text-emerald-100 text-[12.5px]"
              >
                <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
                <span>Xác thực thành công. Đang mở hệ thống...</span>
              </div>
            )}

            {/* Qiaomu Form Field Anatomy */}
            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              {/* Field 1: Username */}
              <div>
                <label
                  htmlFor="login-username"
                  className="block text-[12.5px] font-medium text-white/85 mb-1.5"
                >
                  Tài khoản <span className="text-amber-300" aria-hidden="true">*</span>
                </label>
                <div className="relative">
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 left-0 pl-3.5 flex items-center text-white/45"
                  >
                    <User className="w-4 h-4" />
                  </span>
                  <input
                    id="login-username"
                    name="username"
                    type="text"
                    required
                    value={username}
                    onChange={(e) => {
                      setUsername(e.target.value);
                      if (usernameInvalid) setUsernameInvalid(false);
                      if (errorMsg) setErrorMsg(null);
                    }}
                    placeholder="Nhập tên đăng nhập"
                    autoComplete="username"
                    aria-invalid={usernameInvalid || undefined}
                    aria-describedby={errorMsg ? errorId : undefined}
                    className={`w-full rounded-xl pl-10 pr-4 py-2.5 text-[14px] text-white placeholder-white/35 bg-white/[0.07] border transition-all outline-none focus-visible:ring-2 ${
                      usernameInvalid
                        ? 'border-rose-400/70 focus-visible:ring-rose-400/50 focus-visible:border-rose-300'
                        : 'border-white/15 hover:border-white/30 focus-visible:border-amber-300/90 focus-visible:ring-amber-400/35 focus-visible:bg-white/[0.11]'
                    }`}
                  />
                </div>
              </div>

              {/* Field 2: Password */}
              <div>
                <label
                  htmlFor="login-password"
                  className="block text-[12.5px] font-medium text-white/85 mb-1.5"
                >
                  Mật khẩu <span className="text-amber-300" aria-hidden="true">*</span>
                </label>
                <div className="relative">
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-y-0 left-0 pl-3.5 flex items-center text-white/45"
                  >
                    <Lock className="w-4 h-4" />
                  </span>
                  <input
                    id="login-password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => {
                      setPassword(e.target.value);
                      if (passwordInvalid) setPasswordInvalid(false);
                      if (errorMsg) setErrorMsg(null);
                    }}
                    placeholder="Nhập mật khẩu"
                    autoComplete="current-password"
                    aria-invalid={passwordInvalid || undefined}
                    aria-describedby={errorMsg ? errorId : undefined}
                    className={`w-full rounded-xl pl-10 pr-11 py-2.5 text-[14px] text-white placeholder-white/35 bg-white/[0.07] border transition-all outline-none focus-visible:ring-2 ${
                      passwordInvalid
                        ? 'border-rose-400/70 focus-visible:ring-rose-400/50 focus-visible:border-rose-300'
                        : 'border-white/15 hover:border-white/30 focus-visible:border-amber-300/90 focus-visible:ring-amber-400/35 focus-visible:bg-white/[0.11]'
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                    className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-white/50 hover:text-white transition-colors cursor-pointer outline-none focus-visible:text-amber-300"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Remember me */}
              <div className="flex items-center justify-between pt-0.5">
                <label className="inline-flex items-center gap-2 cursor-pointer text-[12.5px] text-white/75 hover:text-white transition-colors">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="h-4 w-4 rounded border-white/25 bg-white/10 accent-amber-400 cursor-pointer"
                  />
                  <span>Ghi nhớ phiên đăng nhập</span>
                </label>
              </div>

              {/* Primary CTA */}
              <button
                type="submit"
                disabled={isLoading || isSuccess}
                className={`w-full mt-2 py-3 px-4 rounded-xl text-[14px] font-semibold tracking-[-0.01em] flex items-center justify-center gap-2 transition-all cursor-pointer outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-[#0b1018] ${
                  isSuccess
                    ? 'bg-emerald-400 text-[#052e16] focus-visible:ring-emerald-300'
                    : 'bg-amber-400 hover:bg-amber-300 active:scale-[0.99] text-[#111111] shadow-[0_10px_28px_rgba(245,158,11,0.28)] focus-visible:ring-amber-300'
                } ${isLoading ? 'opacity-80 cursor-wait' : ''}`}
              >
                {isLoading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-[#111111] border-t-transparent rounded-full motion-safe:animate-spin" />
                    <span>Đang xác thực...</span>
                  </>
                ) : isSuccess ? (
                  <>
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Đã xác thực</span>
                  </>
                ) : (
                  <>
                    <span>Đăng nhập</span>
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>

            {/* Minimal footer trust note */}
            <div className="mt-6 pt-4 border-t border-white/12 flex items-center justify-center gap-1.5 text-[11px] font-mono text-white/50">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400/80" />
              <span>Kết nối nội bộ bảo mật · TLS 1.3</span>
            </div>
          </div>
        </section>
      </main>

      {/* Subtle bottom copyright line on desktop */}
      <footer className="relative z-10 px-6 sm:px-10 lg:px-14 pb-5 flex items-center justify-between text-[11px] font-mono text-white/45">
        <span>TH True Milk × Sumo Solutions Vietnam</span>
        <span className="hidden sm:inline">Intelligent Farm Command Center</span>
      </footer>
    </div>
  );
}
