export interface AuthUser {
  username: string;
  fullName: string;
  role: 'admin' | 'vet' | 'ai_engineer' | 'farm_manager';
  roleTitle: string;
  farmBranch: string;
  loginTime: string;
}

export interface AuthState {
  isAuthenticated: boolean;
  user: AuthUser | null;
}

export const AUTH_STORAGE_KEY = 'cow_auth_session_v1';
export const AUTH_CHANGED_EVENT = 'cow_auth_state_changed';

// Default Admin account required by user
export const DEFAULT_ADMIN_CREDENTIALS = {
  username: 'admin',
  password: 'Sumo@12345'
};

export const DEFAULT_ADMIN_PROFILE: AuthUser = {
  username: 'admin',
  fullName: 'Quản Trị Viên Cấp Cao (Administrator)',
  role: 'admin',
  roleTitle: 'Giám Sát Trưởng Trung Tâm Điều Hành IOC',
  farmBranch: 'TH True Milk · Cụm Trang Trại Nghĩa Đàn (Nghệ An)',
  loginTime: new Date().toISOString()
};

export function getStoredAuth(): AuthState {
  if (typeof window === 'undefined') {
    return { isAuthenticated: false, user: null };
  }

  try {
    const raw = localStorage.getItem(AUTH_STORAGE_KEY);
    if (!raw) {
      return { isAuthenticated: false, user: null };
    }
    const parsed = JSON.parse(raw);
    if (parsed && parsed.isAuthenticated && parsed.user) {
      return {
        isAuthenticated: true,
        user: parsed.user
      };
    }
    return { isAuthenticated: false, user: null };
  } catch (err) {
    console.error('Lỗi khi đọc phiên đăng nhập:', err);
    return { isAuthenticated: false, user: null };
  }
}

export function login(usernameInput: string, passwordInput: string): { success: boolean; message?: string; user?: AuthUser } {
  const username = (usernameInput || '').trim();
  const password = (passwordInput || '').trim();

  // Kiểm tra tài khoản admin / Sumo@123
  if (username === DEFAULT_ADMIN_CREDENTIALS.username && password === DEFAULT_ADMIN_CREDENTIALS.password) {
    const user: AuthUser = {
      ...DEFAULT_ADMIN_PROFILE,
      loginTime: new Date().toISOString()
    };

    try {
      localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify({ isAuthenticated: true, user }));
      window.dispatchEvent(new CustomEvent(AUTH_CHANGED_EVENT, { detail: { isAuthenticated: true, user } }));
    } catch (err) {
      console.error('Lỗi khi lưu phiên đăng nhập:', err);
    }

    return { success: true, user };
  }

  return {
    success: false,
    message: 'Tên đăng nhập hoặc mật khẩu không chính xác! Vui lòng kiểm tra lại.'
  };
}

export function logout(): void {
  try {
    localStorage.removeItem(AUTH_STORAGE_KEY);
    window.dispatchEvent(new CustomEvent(AUTH_CHANGED_EVENT, { detail: { isAuthenticated: false, user: null } }));
  } catch (err) {
    console.error('Lỗi khi đăng xuất:', err);
  }
}

