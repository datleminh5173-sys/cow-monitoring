// ============================================================================
// BARN STORE & PERSISTENCE ENGINE (V3)
// Quản lý danh mục Chuồng Nuôi, Chuồng Vắt Sữa, và Khu Cách Ly / Y Tế
// Single Source of Truth cho toàn bộ ứng dụng: 1,840 con bò
// ============================================================================

export interface BarnMeta {
  id: string;
  name: string;
  category: 'housing' | 'milking' | 'special';
  shortCode: string;
  cowCount: number;
  capacity: number;
  cameraCount: number;
  status: 'normal' | 'alert';
  notes?: string;
  // Số liệu cảnh báo 24h riêng biệt cho từng chuồng (để biểu đồ nhảy theo chuồng)
  alerts24h?: {
    total: number;
    lameness: number;
    estrus: number;
    fever: number;
    hourlyTrend: number[]; // 12 mốc giờ (0h, 2h, 4h, 6h, 8h, 10h, 12h, 14h, 16h, 18h, 20h, 22h)
  };
}

export const DEFAULT_BARNS: BarnMeta[] = [
  { 
    id: 'B142', 
    name: 'Chuồng Nuôi 01 (Bò Vắt Nhóm 1)', 
    category: 'housing', 
    shortCode: 'Chuồng 01', 
    cowCount: 420, 
    capacity: 450, 
    cameraCount: 24, 
    status: 'alert',
    notes: 'Bò cao sản nhóm 1, sàn bê tông có rãnh xẻ, cào phân tự động',
    alerts24h: {
      total: 9,
      lameness: 4,
      estrus: 3,
      fever: 2,
      hourlyTrend: [0, 1, 2, 4, 3, 1, 0, 3, 1, 1, 1, 0]
    }
  },
  { 
    id: 'B089', 
    name: 'Chuồng Nuôi 02 (Bò Vắt Nhóm 2)', 
    category: 'housing', 
    shortCode: 'Chuồng 02', 
    cowCount: 415, 
    capacity: 450, 
    cameraCount: 24, 
    status: 'alert',
    notes: 'Bò cao sản nhóm 2, hệ thống quạt thông gió & phun sương',
    alerts24h: {
      total: 8,
      lameness: 3,
      estrus: 4,
      fever: 1,
      hourlyTrend: [1, 2, 3, 2, 1, 0, 1, 2, 1, 0, 2, 1]
    }
  },
  { 
    id: 'B012', 
    name: 'Chuồng Nuôi 03 (Cạn Sữa & Đẻ)', 
    category: 'housing', 
    shortCode: 'Chuồng 03', 
    cowCount: 380, 
    capacity: 400, 
    cameraCount: 24, 
    status: 'alert',
    notes: 'Bò chờ đẻ & cạn sữa, đệm lót cát sinh học',
    alerts24h: {
      total: 7,
      lameness: 1,
      estrus: 4,
      fever: 2,
      hourlyTrend: [0, 1, 2, 1, 1, 0, 1, 1, 1, 1, 2, 0]
    }
  },
  { 
    id: 'B058', 
    name: 'Chuồng Nuôi 04 (Hậu Bị Sinh Sản)', 
    category: 'housing', 
    shortCode: 'Chuồng 04', 
    cowCount: 395, 
    capacity: 420, 
    cameraCount: 24, 
    status: 'normal',
    notes: 'Bò hậu bị 14-22 tháng tuổi, giám sát phát hiện động dục',
    alerts24h: {
      total: 8,
      lameness: 1,
      estrus: 5,
      fever: 2,
      hourlyTrend: [1, 2, 3, 1, 0, 0, 1, 1, 0, 1, 2, 1]
    }
  },
  { 
    id: 'B201', 
    name: 'Chuồng Nuôi 05 (Bò Mới Đẻ)', 
    category: 'housing', 
    shortCode: 'Chuồng 05', 
    cowCount: 212, 
    capacity: 250, 
    cameraCount: 24, 
    status: 'normal',
    notes: 'Bò mới đẻ 0-30 ngày, theo dõi sát thân nhiệt và dinh dưỡng',
    alerts24h: {
      total: 4,
      lameness: 1,
      estrus: 1,
      fever: 2,
      hourlyTrend: [0, 0, 1, 1, 1, 0, 1, 0, 1, 0, 0, 1]
    }
  },
  { 
    id: 'ROTARY', 
    name: 'Trung Tâm Vắt Sữa Mâm Xoay 72 Chỗ', 
    category: 'milking', 
    shortCode: 'Mâm xoay 72', 
    // Mâm xoay là trạm vắt sữa luân chuyển, sức chứa mâm = 72 chỗ (xử lý 450 con/ca của Chuồng 01 & 02)
    cowCount: 72, 
    capacity: 72, 
    cameraCount: 6, 
    status: 'normal',
    notes: 'Mâm xoay Rotary 72 điểm vắt, rửa tự động CIP, camera nhiệt tầm soát viêm vú',
    alerts24h: {
      total: 2,
      lameness: 1,
      estrus: 0,
      fever: 1,
      hourlyTrend: [0, 0, 0, 1, 1, 0, 0, 1, 0, 0, 0, 0]
    }
  },
  { 
    id: 'T-02', 
    name: 'Khu Cách Ly Thú Y & Gọt Móng T-02', 
    category: 'special', 
    shortCode: 'Cách ly T-02', 
    cowCount: 18, 
    capacity: 30, 
    cameraCount: 2, 
    status: 'alert',
    notes: 'Cũi ép móng KVK Box, chuồng điều trị khập khiễng & sốt',
    alerts24h: {
      total: 2,
      lameness: 1,
      estrus: 0,
      fever: 1,
      hourlyTrend: [0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 0]
    }
  },
];

const STORAGE_KEY = 'farm_barn_catalog_v3';

export function getStoredBarns(): BarnMeta[] {
  if (typeof window === 'undefined') return DEFAULT_BARNS;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULT_BARNS));
      return DEFAULT_BARNS;
    }
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) {
      return parsed;
    }
  } catch (e) {
    console.error('Error reading stored barns:', e);
  }
  return DEFAULT_BARNS;
}

export function saveStoredBarns(barns: BarnMeta[]): void {
  if (typeof window === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(barns));
    window.dispatchEvent(new CustomEvent('farm_barns_updated', { detail: { barns } }));
  } catch (e) {
    console.error('Error saving stored barns:', e);
  }
}

export function addBarn(newBarnData: Omit<BarnMeta, 'id'> & { id?: string }): BarnMeta[] {
  const current = getStoredBarns();
  const id = newBarnData.id || `BARN-${Date.now().toString(36).toUpperCase()}`;
  const barn: BarnMeta = {
    ...newBarnData,
    id,
    status: newBarnData.status || 'normal',
    alerts24h: newBarnData.alerts24h || {
      total: 3,
      lameness: 1,
      estrus: 1,
      fever: 1,
      hourlyTrend: [0, 0, 1, 1, 1, 0, 0, 1, 0, 0, 0, 0]
    }
  };
  const updated = [...current, barn];
  saveStoredBarns(updated);
  return updated;
}

export function deleteBarn(barnId: string): BarnMeta[] {
  const current = getStoredBarns();
  const updated = current.filter(b => b.id !== barnId);
  saveStoredBarns(updated);
  return updated;
}

export function updateBarn(barnId: string, updates: Partial<BarnMeta>): BarnMeta[] {
  const current = getStoredBarns();
  const updated = current.map(b => b.id === barnId ? { ...b, ...updates } : b);
  saveStoredBarns(updated);
  return updated;
}

export function resetBarnsToDefault(): BarnMeta[] {
  saveStoredBarns(DEFAULT_BARNS);
  return DEFAULT_BARNS;
}

// Helper tính toán quy mô: Chuồng nuôi (1,822 con) + Cách ly (18 con) = ĐÚNG 1,840 con
export function calculateBarnStats(barns: BarnMeta[]) {
  const housingBarns = barns.filter(b => b.category === 'housing');
  const milkingBarns = barns.filter(b => b.category === 'milking');
  const specialBarns = barns.filter(b => b.category === 'special');

  const housingCows = housingBarns.reduce((sum, b) => sum + b.cowCount, 0);
  const milkingCows = milkingBarns.reduce((sum, b) => sum + b.cowCount, 0);
  const specialCows = specialBarns.reduce((sum, b) => sum + b.cowCount, 0);

  // Tổng số lượng bò thường trú toàn trại = Chuồng nuôi + Cách ly y tế = 1,840 con
  const totalCows = housingCows + specialCows;

  // Tổng sức chứa chuồng trại thường trú
  const housingCapacity = housingBarns.reduce((sum, b) => sum + (b.capacity || b.cowCount), 0);
  const specialCapacity = specialBarns.reduce((sum, b) => sum + (b.capacity || b.cowCount), 0);
  const totalCapacity = housingCapacity + specialCapacity;

  const totalCameras = barns.reduce((sum, b) => sum + (b.cameraCount || 0), 0);

  return {
    totalBarns: barns.length,
    totalCows,
    totalCapacity,
    totalCameras,
    occupancyPercent: totalCapacity > 0 ? Math.round((totalCows / totalCapacity) * 100) : 0,
    housing: {
      count: housingBarns.length,
      cows: housingCows,
      capacity: housingCapacity,
      barns: housingBarns
    },
    milking: {
      count: milkingBarns.length,
      cows: milkingCows,
      capacity: milkingBarns.reduce((sum, b) => sum + (b.capacity || 72), 0),
      barns: milkingBarns
    },
    special: {
      count: specialBarns.length,
      cows: specialCows,
      capacity: specialCapacity,
      barns: specialBarns
    }
  };
}
