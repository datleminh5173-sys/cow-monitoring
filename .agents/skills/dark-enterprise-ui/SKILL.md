---
name: dark-enterprise-ui
description: >-
  Runbook and design system guidelines for engineering executive presentation web apps,
  interactive scrollytelling interfaces, and high-density real-time command dashboards.
  Enforces a sleek dark glassmorphism aesthetic with crisp minimal borders, technical
  monospace precision, and strict rejection of cartoonish colorful rounded AI cards.
---

# Dark Enterprise UI & Scrollytelling Design System

Hướng dẫn thiết kế và xây dựng giao diện trình chiếu doanh nghiệp cao cấp, bảng điều khiển giám sát thời gian thực quy mô lớn (Command Center) và trải nghiệm cuộn chuột tương tác (Scrollytelling).

---

## 1. Triết Lý Thiết Kế (Core Visual Aesthetics)

### 🚫 Những gì TUYỆT ĐỐI TRÁNH ("Anti-AI-Blob" Rule)
- KHÔNG dùng thẻ bo tròn quá đà (tránh `rounded-2xl`, `rounded-3xl` không cần thiết).
- KHÔNG dùng gradient cầu vồng, màu sắc sặc sỡ hoặc hiệu ứng đổ bóng dày cộp phong cách SaaS mẫu.
- KHÔNG dùng giao diện nhìn giống template AI giá rẻ.

### ✅ Những gì BẮT BUỘC ÁP DỤNG (Enterprise Standard)
- **Bảng màu đen sâu (Deep Onyx & Glass):** Nền `#050506` hoặc `#030303`, bề mặt kính mờ nhiều lớp `rgba(255, 255, 255, 0.025)`, hiệu ứng mờ `backdrop-blur-xl`.
- **Đường viền mỏng sắc nét (Razor-sharp Lines):** `border border-white/10` hoặc `border-white/8`.
- **Màu trạng thái tiết chế (Restrained Status LEDs):**
  - Bình thường / OK: Xanh ngọc dịu `#34c98a`
  - Cần chú ý / Warning: Hổ phách `#e0b341`
  - Khẩn cấp / Critical: Đỏ thẫm viền neon `#e0574b`
  - Màu thương hiệu chính: 1 tông xanh dương kỹ thuật `#3f7ddd` hoặc màu nhận diện của khách hàng.
- **Hệ thống Font chữ kết hợp:**
  - Tiêu đề & Văn bản: Font sans-serif hiện đại, độ giãn dòng thoáng đãng (`Inter`).
  - Số liệu, ID thiết bị, Mã cảnh báo: Font đơn khoảng sắc sảo (`JetBrains Mono` hoặc `ui-monospace`).

---

## 2. Kỹ Thuật Lăn Chuột Chạy Video (Scroll-Driven Video Scrubbing)

Khi xây dựng trang trình chiếu dạng kể chuyện (Scrollytelling), sử dụng cơ chế tua video theo vị trí cuộn:

```typescript
// Sử dụng requestAnimationFrame để tránh nghẽn luồng chính
const onScroll = () => {
  if (reqRef.current) return;
  reqRef.current = requestAnimationFrame(() => {
    const mid = window.innerHeight * 0.5;
    const r = stageElement.getBoundingClientRect();
    const progress = Math.max(0, Math.min(1, (mid - r.top) / r.height));
    if (videoRef.current && videoRef.current.duration) {
      videoRef.current.currentTime = progress * videoRef.current.duration;
    }
    reqRef.current = null;
  });
};
```

**Bố cục 2 cột Scrollytelling:**
- **Cột trái:** Nội dung thuyết minh cuộn tự nhiên theo từng chương.
- **Cột phải:** Viewport cố định (`sticky top-24`), chứa video hoặc ảnh độ sâu/nhiệt tự động chuyển đổi đồng bộ theo chương đang xem.

---

## 3. Kiến Trúc Bảng Điều Khiển Hàng Nghìn Đối Tượng (Command Center Matrix)

Đối với dashboard giám sát quy mô lớn (hàng nghìn chuồng trại, hàng trăm trạm sensor):

1. **Bộ lọc phân cấp:** Tabs chuyển Cụm/Khu vực lớn & Pills lọc phân loại đối tượng.
2. **Ma trận trạng thái ô vuông (Barn/Device Matrix Grid):**
   - Kích thước nhỏ gọn, viền mỏng, hiển thị ID và số lượng sự kiện.
   - Chấm đèn LED trạng thái (nhấp nháy `animate-ping` đối với ca khẩn cấp).
3. **Drawer / Modal kiểm tra chi tiết khi nhấp chuột:**
   - Xem live stream camera hoặc luồng dữ liệu thời gian thực.
   - Nút chuyển chế độ hiển thị (VD: Camera quang học / Bản đồ nhiệt / Khung xương AI).
   - Các nút kích hoạt hành động nghiệp vụ tức thì (Trigger action buttons).
4. **Biểu đồ thời gian thực:** Vẽ bằng SVG đường nét mảnh thanh lịch, không dùng thư viện biểu đồ quá nặng.

---

## 4. Cấu Hình Tailwind CSS Mẫu

```css
@theme {
  --color-ink: #050506;
  --color-ink-2: #0a0a0c;
  --color-surface: rgba(255, 255, 255, 0.025);
  --color-surface-2: rgba(255, 255, 255, 0.05);
  --color-line: rgba(255, 255, 255, 0.08);
  --color-line-strong: rgba(255, 255, 255, 0.16);
  --color-brand: #3f7ddd;
  --color-brand-soft: #6ea3f0;
  --color-ok: #34c98a;
  --color-warn: #e0b341;
  --color-crit: #e0574b;
}

.glass {
  background: var(--color-surface);
  backdrop-filter: blur(20px);
  border: 1px solid var(--color-line);
}
```
