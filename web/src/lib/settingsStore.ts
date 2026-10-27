export interface AISettings {
  showBoundingBoxes: boolean;
  showSkeletonPose: boolean;
  showEarTagOcr: boolean;
  showConfidenceScore: boolean;
  sprecherThreshold: number; // 2.0 - 4.0
  feverThreshold: number; // 38.5 - 40.5
  estrusSensitivity: 'low' | 'normal' | 'high';
  audioAlertEnabled: boolean;
  streamQuality: '1080p' | '720p';
}

export interface NotificationItem {
  id: string;
  cowId: string;
  camId: string;
  camCode: string;
  barnType: 'housing' | 'milking';
  severity: 'critical' | 'warning' | 'normal';
  category: 'lameness' | 'fever' | 'estrus' | 'hardware';
  title: string;
  message: string;
  timeAgo: string;
  isRead: boolean;
}

export interface UserShiftSession {
  operatorName: string;
  role: 'vet' | 'ai_engineer' | 'farm_manager';
  shift: 'shift_1' | 'shift_2' | 'shift_3';
  farmBranch: string;
  handoverNote: string;
}

const AI_SETTINGS_STORAGE_KEY = 'cow_ai_settings_v1';
const NOTIFICATIONS_STORAGE_KEY = 'cow_notifications_v1';
const USER_SESSION_STORAGE_KEY = 'cow_user_session_v1';

export const AI_SETTINGS_UPDATE_EVENT = 'cow_ai_settings_updated';
export const NOTIFICATIONS_UPDATE_EVENT = 'cow_notifications_updated';
export const USER_SESSION_UPDATE_EVENT = 'cow_user_session_updated';

export const DEFAULT_AI_SETTINGS: AISettings = {
  showBoundingBoxes: true,
  showSkeletonPose: true,
  showEarTagOcr: true,
  showConfidenceScore: true,
  sprecherThreshold: 3.0,
  feverThreshold: 39.5,
  estrusSensitivity: 'normal',
  audioAlertEnabled: true,
  streamQuality: '1080p'
};

export const DEFAULT_NOTIFICATIONS: NotificationItem[] = [
  {
    id: 'notif-1',
    cowId: 'VN-8842',
    camId: 'h-cam-05',
    camCode: 'CAM 05',
    barnType: 'housing',
    severity: 'critical',
    category: 'lameness',
    title: 'Bò #VN-8842 · Khập Khiễng Sprecher 3.8',
    message: 'Gù lưng rõ rệt khi sải bước tại Lối cào phân Bắc Khoang A. Khớp móng sau phải sưng đỏ, nhấc chân né tải trọng.',
    timeAgo: '2 phút trước',
    isRead: false
  },
  {
    id: 'notif-2',
    cowId: 'VN-2311',
    camId: 'h-cam-05',
    camCode: 'CAM 05',
    barnType: 'housing',
    severity: 'warning',
    category: 'fever',
    title: 'Bò #VN-2311 · Nghi Sốt Cao 39.9°C',
    message: 'Thân nhiệt động học 39.9°C (ngưỡng sốt). Đứng bần thần ở lối cào phân, giảm 65% thời gian vào máng ăn TMR.',
    timeAgo: '14 phút trước',
    isRead: false
  },
  {
    id: 'notif-3',
    cowId: 'VN-1240',
    camId: 'h-cam-x01',
    camCode: 'CAM X-01',
    barnType: 'housing',
    severity: 'warning',
    category: 'estrus',
    title: 'Bò #VN-1240 · Phát Hiện Động Dục / Nhảy Đè',
    message: 'AI phát hiện hành vi nhảy đè tại trạm Chổi cọ massage #1 Crossover Mốc 40m. Tần suất vận động tăng 180%.',
    timeAgo: '28 phút trước',
    isRead: false
  },
  {
    id: 'notif-4',
    cowId: 'VN-0001',
    camId: 'm-cam-6',
    camCode: 'CAM V-06',
    barnType: 'milking',
    severity: 'normal',
    category: 'lameness',
    title: 'Bò #VN-8842 · Hồi Phục Ô Cách Ly T-02',
    message: 'Bò đang được theo dõi sau gọt móng chân sau trái. Tốc độ hồi phục tốt, cần thay băng gạc vào ca sáng mai.',
    timeAgo: '45 phút trước',
    isRead: true
  },
  {
    id: 'notif-5',
    cowId: '',
    camId: 'h-cam-08',
    camCode: 'CAM 08',
    barnType: 'housing',
    severity: 'normal',
    category: 'hardware',
    title: 'CAM 08 · Cảnh Báo Bám Bụi Nhẹ (8%)',
    message: 'Kính chắn quang học có độ suy giảm sáng 8% do bụi cỏ TMR. Đề xuất nhân viên bảo trì lau kính trong ca chiều.',
    timeAgo: '1 giờ trước',
    isRead: true
  }
];

export const DEFAULT_USER_SESSION: UserShiftSession = {
  operatorName: 'BS. Nguyễn Văn Hùng',
  role: 'vet',
  shift: 'shift_1',
  farmBranch: 'TH True Milk · Cụm Trang Trại 3 (Nghĩa Đàn)',
  handoverNote: 'Đã hoàn thành kiểm tra 150 bò Dãy Bắc lúc 07:30. Phát hiện bò #VN-8842 què móng cần dán guốc gỗ nâng gót.'
};

export function getStoredAISettings(): AISettings {
  try {
    const raw = localStorage.getItem(AI_SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_AI_SETTINGS;
    return { ...DEFAULT_AI_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_AI_SETTINGS;
  }
}

export function saveStoredAISettings(settings: AISettings): void {
  try {
    localStorage.setItem(AI_SETTINGS_STORAGE_KEY, JSON.stringify(settings));
    window.dispatchEvent(new CustomEvent(AI_SETTINGS_UPDATE_EVENT, { detail: settings }));
  } catch (err) {
    console.error('Failed to save AI settings:', err);
  }
}

export function getStoredNotifications(): NotificationItem[] {
  try {
    const raw = localStorage.getItem(NOTIFICATIONS_STORAGE_KEY);
    if (!raw) return DEFAULT_NOTIFICATIONS;
    return JSON.parse(raw);
  } catch {
    return DEFAULT_NOTIFICATIONS;
  }
}

export function saveStoredNotifications(notifs: NotificationItem[]): void {
  try {
    localStorage.setItem(NOTIFICATIONS_STORAGE_KEY, JSON.stringify(notifs));
    window.dispatchEvent(new CustomEvent(NOTIFICATIONS_UPDATE_EVENT, { detail: notifs }));
  } catch (err) {
    console.error('Failed to save notifications:', err);
  }
}

export function getStoredUserSession(): UserShiftSession {
  try {
    const raw = localStorage.getItem(USER_SESSION_STORAGE_KEY);
    if (!raw) return DEFAULT_USER_SESSION;
    return { ...DEFAULT_USER_SESSION, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_USER_SESSION;
  }
}

export function saveStoredUserSession(session: UserShiftSession): void {
  try {
    localStorage.setItem(USER_SESSION_STORAGE_KEY, JSON.stringify(session));
    window.dispatchEvent(new CustomEvent(USER_SESSION_UPDATE_EVENT, { detail: session }));
  } catch (err) {
    console.error('Failed to save user session:', err);
  }
}
