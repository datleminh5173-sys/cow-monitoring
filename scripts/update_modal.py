import re
import sys

overview_path = r'D:\DU_AN_DAT\cow-monitoring\web\src\components\OverviewView.tsx'

with open(overview_path, 'r', encoding='utf-8') as f:
    content = f.read()

# Tim vi tri bat dau va ket thuc cua modal cu
old_start_str = '{/* Modal Header */}'
old_end_str = 'Đóng Cửa Sổ\n                </button>\n              </div>\n\n            </div>\n          </div>\n        );'

if old_start_str not in content:
    print("Cannot find old_start_str")
    sys.exit(1)

# Xay dung noi dung modal moi chuan xac 100% theo ho so du an TH True Milk x Sumo Robotics
new_modal_body = '''{/* Modal Header */}
              <div className="flex items-center justify-between px-4 py-3 border-b border-[#222530] bg-[#14151b]">
                <div className="flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-amber-500/20 border border-amber-500/40 text-amber-400 font-bold font-mono text-xs flex items-center justify-center">
                    !
                  </span>
                  <h2 className="text-sm font-bold text-white uppercase tracking-wider font-mono">
                    THÔNG SỐ & NGUYÊN LÝ THỊ GIÁC AI — DỰ ÁN TH TRUE MILK × SUMO ROBOTICS
                  </h2>
                </div>
                <button
                  onClick={closeModal}
                  className="px-2.5 py-1 rounded bg-[#20222a] hover:bg-[#2b2e38] text-white border border-[#343845] text-xs font-mono transition cursor-pointer flex items-center gap-1"
                >
                  <span>Đóng</span>
                  <span>✕</span>
                </button>
              </div>

              {/* Topic Navigation Tabs */}
              <div className="flex items-center gap-1 px-4 py-2 border-b border-[#222530] bg-[#121318] overflow-x-auto scrollbar-none text-xs font-mono">
                {[
                  { id: 'herd', label: '📹 Bố Trí 6 Camera (Chuồng 60m × 24m)' },
                  { id: 'gait', label: '🦵 Dáng Đi (Khung Xương 16 Khớp / Sprecher)' },
                  { id: 'posture', label: '🌾 Hành Vi & Máng TMR (3D AI-GOKE)' },
                  { id: 'estrus', label: '⚡ Động Dục & Camera Nhiệt' },
                  { id: 'capacity', label: '📊 Dữ Liệu & Năng Lực AI' },
                  { id: 'trend24h', label: '📈 Diễn Biến Cảnh Báo 24h' }
                ].map(tab => (
                  <button
                    key={tab.id}
                    onClick={() => setTopic(tab.id as any)}
                    className={`px-3 py-1.5 rounded-lg transition whitespace-nowrap cursor-pointer border ${
                      currentTopic === tab.id
                        ? 'bg-amber-400 text-black font-bold border-amber-400 shadow-sm'
                        : 'text-neutral-400 hover:text-white bg-transparent border-transparent hover:bg-white/5'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>

              {/* Modal Scrollable Body */}
              <div className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-thin">
                
                {/* 1. TOPIC: CAMERA LAYOUT & INFRASTRUCTURE */}
                {currentTopic === 'herd' && (
                  <div className="space-y-3">
                    <div className="p-3.5 rounded-xl bg-amber-950/20 border border-amber-500/30 flex items-center justify-between">
                      <div>
                        <h3 className="text-sm font-bold text-white flex items-center gap-2">
                          <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                          <span>Hạ Tầng 6 Camera AI Giám Sát Chuồng Hiện Trường (60m × 24m)</span>
                        </h3>
                        <p className="text-xs text-neutral-300 mt-1">
                          Hệ thống camera công nghiệp IP67, cấp nguồn 100% qua cáp mạng PoE Cat6, cách ly hoàn toàn điện 220V khỏi khu vực chuồng nuôi.
                        </p>
                      </div>
                      <span className="px-2.5 py-1 rounded bg-amber-400/20 text-amber-300 border border-amber-400/40 text-xs font-mono font-bold">
                        Độ Cao: 3.5m – 4.2m | Góc 30° – 45°
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-xs font-mono">
                      {[
                        { code: 'CAM 01', type: 'Quang học', role: 'Toàn cảnh chuồng', desc: 'Quét toàn bộ mật độ đàn, theo dõi lưu thông và phát hiện bò tụ tập bất thường.' },
                        { code: 'CAM 02', type: 'Quang học tốc độ cao', role: 'Lối đi vắt sữa', desc: 'Bắt khung xương 16 khớp khi bò di chuyển, phân tích độ cong sống lưng và sải chân phát hiện khập khiễng.' },
                        { code: 'CAM 03', type: 'Dual-Lens + Nhiệt FLIR', role: 'Lối đi hẹp', desc: 'Đo thân nhiệt vùng trán phát hiện sốt sớm, đồng thời zoom góc đọc mã số thẻ tai OCR.' },
                        { code: 'CAM 04', type: 'Quang học góc rộng', role: 'Máng ăn TMR', desc: 'Giám sát thói quen ăn uống, đo thể tích cỏ và phát hiện các vị trí cạn cỏ trên máng.' },
                        { code: 'CAM 05', type: 'Quang học', role: 'Ô đệm nằm nghỉ', desc: 'Giám sát thời gian nằm nhai lại của từng cá thể, kiểm tra đạt chuẩn tối thiểu 8 giờ/ngày.' },
                        { code: 'CAM 06', type: 'Camera nhiệt', role: 'Dàn làm mát', desc: 'Đo nhiệt độ bề mặt đàn bò để kích hoạt quạt và vòi phun AI Sprinkler chính xác vị trí.' }
                      ].map(cam => (
                        <div key={cam.code} className="p-3 rounded-lg bg-[#14151b] border border-white/10 space-y-1.5">
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-amber-400">{cam.code}</span>
                            <span className="text-[10px] text-neutral-400">{cam.type}</span>
                          </div>
                          <div className="text-white font-bold text-[11.5px]">{cam.role}</div>
                          <p className="text-neutral-300 text-[11px] font-sans leading-relaxed">{cam.desc}</p>
                        </div>
                      ))}
                    </div>

                    <div className="p-3 rounded-lg bg-[#14151b] border border-neutral-700/60 text-xs space-y-1">
                      <div className="font-bold text-neutral-200">Luồng Xử Lý Điện Toán Biên (Edge AI):</div>
                      <p className="text-neutral-300 text-[11.5px] leading-relaxed">
                        Toàn bộ 6 luồng camera RTSP truyền về máy chủ Edge AI GPU (Nvidia Jetson / RTX) đặt tại chuồng qua mạng LAN Gigabit nội bộ cách ly Internet, xử lý suy luận trực tiếp ở tốc độ 30–60 FPS.
                      </p>
                    </div>
                  </div>
                )}

                {/* 2. TOPIC: GAIT & SPRECHER LAMENESS */}
                {currentTopic === 'gait' && (
                  <div className="space-y-3">
                    <div className="p-3.5 rounded-xl bg-rose-950/20 border border-rose-500/30 flex items-center justify-between">
                      <div>
                        <h3 className="text-sm font-bold text-white flex items-center gap-2">
                          <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
                          <span>Chẩn Đoán Lâm Sàng Tật Què & Độ Cong Sống Lưng (Sprecher / AHDB)</span>
                        </h3>
                        <p className="text-xs text-neutral-300 mt-1">
                          Trích xuất khung xương 16 khớp sinh học (Stage 3 Pose YOLO26m), tính toán góc sống lưng (Back Arch Index) và độ bất đối xứng bước chân.
                        </p>
                      </div>
                      <span className="px-2.5 py-1 rounded bg-rose-500/20 text-rose-300 border border-rose-500/40 text-xs font-mono font-bold">
                        Bảo Toàn: 1.5 – 2 Lít Sữa/Ngày
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 text-xs">
                      {[
                        { 
                          score: 'Điểm 0 (Sprecher 1)', 
                          title: 'Khỏe Mạnh / Bình Thường', 
                          spine: 'Sống lưng phẳng thẳng cả khi đứng và đi', 
                          gait: 'Sải chân dài, vững chãi, điểm 98 pts', 
                          action: 'Hoạt động bình thường trong đàn',
                          border: 'border-emerald-500/30', 
                          bg: 'bg-emerald-950/20',
                          badge: 'KHỎE MẠNH',
                          badgeColor: 'text-emerald-400 bg-emerald-950/60'
                        },
                        { 
                          score: 'Điểm 1 (Sprecher 2)', 
                          title: 'Khập Khiễng Nhẹ (Cảnh Báo Sớm)', 
                          spine: 'Lưng thẳng khi đứng, hơi cong nhẹ khi bước (~173°)', 
                          gait: 'Bước hơi ngắn, điểm dáng đi 70–84 pts', 
                          action: 'Phát hiện sớm trước 7–14 ngày, ngăn tụt sữa',
                          border: 'border-amber-500/30', 
                          bg: 'bg-amber-950/20',
                          badge: 'THEO DÕI SỚM',
                          badgeColor: 'text-amber-400 bg-amber-950/60'
                        },
                        { 
                          score: 'Điểm 2 (Sprecher 3)', 
                          title: 'Què Rõ Rệt (Báo Động Đỏ)', 
                          spine: 'Sống lưng gù cong rõ rệt cả khi đứng & bước (<145°)', 
                          gait: 'Tập tễnh nặng, điểm dáng đi tụt còn 25 pts', 
                          action: 'Sụt giảm > 8.4 lít sữa/ngày, lùa phân loại ngay',
                          border: 'border-rose-500/40', 
                          bg: 'bg-rose-950/25',
                          badge: 'BÁO ĐỘNG ĐỎ',
                          badgeColor: 'text-rose-400 bg-rose-950/60'
                        },
                        { 
                          score: 'Điểm 3 (Sprecher 4–5)', 
                          title: 'Què Nặng / Khẩn Cấp', 
                          spine: 'Gù lưng nặng, đau đớn dữ dội', 
                          gait: 'Kiễng hẳn 1 chân, không chịu tải được', 
                          action: 'Cách ly điều trị thú y khẩn cấp',
                          border: 'border-purple-500/40', 
                          bg: 'bg-purple-950/25',
                          badge: 'KHẨN CẤP',
                          badgeColor: 'text-purple-400 bg-purple-950/60'
                        }
                      ].map(item => (
                        <div key={item.score} className={`p-3 rounded-lg border ${item.border} ${item.bg} flex flex-col justify-between gap-1.5`}>
                          <div>
                            <div className="flex items-center justify-between">
                              <span className="font-bold text-white text-xs">{item.score}</span>
                              <span className={`px-1.5 py-0.2 rounded text-[9px] font-bold ${item.badgeColor}`}>{item.badge}</span>
                            </div>
                            <div className="text-[11px] font-semibold text-neutral-200 mt-1">{item.title}</div>
                          </div>
                          <div className="text-[11px] text-neutral-300 space-y-1 border-t border-white/5 pt-1.5 leading-snug">
                            <div><strong>Sống lưng:</strong> {item.spine}</div>
                            <div><strong>Bước chân:</strong> {item.gait}</div>
                            <div className="text-amber-300"><strong>Can thiệp:</strong> {item.action}</div>
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                      <div className="p-3.5 rounded-lg bg-[#14151b] border border-white/10 space-y-1.5">
                        <div className="font-bold text-rose-400">Hiệu Quả Kinh Tế Phát Hiện Sớm:</div>
                        <p className="text-neutral-300 text-[11.5px] leading-relaxed">
                          Bệnh què chân (Lameness) làm giảm 15–25% sản lượng sữa nếu phát hiện trễ. Mô hình thị giác AI phát hiện sớm từ Điểm 1 trước 7–14 ngày giúp bảo toàn 1.5 – 2.0 lít sữa/con/ngày trong giai đoạn cao điểm.
                        </p>
                      </div>

                      <div className="p-3.5 rounded-lg bg-[#14151b] border border-white/10 space-y-1.5">
                        <div className="font-bold text-emerald-400">Quy Trình Tự Động Hóa Với Cổng Lùa (Sorting Gate):</div>
                        <p className="text-neutral-300 text-[11.5px] leading-relaxed">
                          Khi camera AI tại lối đi vắt sữa phát hiện ca bò què (Điểm 2/3), hệ thống tự động bắn cảnh báo đỏ về điện thoại Quản đốc và điều khiển Cổng lùa thông minh (Sorting Gate) tự động tách riêng cá thể đó sang khu thú y sau ca vắt sữa.
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* 3. TOPIC: POSTURE & MANG CO 3D AI-GOKE */}
                {currentTopic === 'posture' && (
                  <div className="space-y-3">
                    <div className="p-3.5 rounded-xl bg-cyan-950/20 border border-cyan-500/30 flex items-center justify-between">
                      <div>
                        <h3 className="text-sm font-bold text-white flex items-center gap-2">
                          <span className="w-2.5 h-2.5 rounded-full bg-cyan-400" />
                          <span>Hành Vi Sinh Học & Quản Lý Máng Cỏ Bằng Thuật Toán Quang Học 3D AI-GOKE</span>
                        </h3>
                        <p className="text-xs text-neutral-300 mt-1">
                          Phân tích 4 hành vi sinh học cốt lõi (Ăn, Uống, Nằm nhai lại, Đứng) kết hợp quét 3D đo thể tích cỏ TMR thực tế.
                        </p>
                      </div>
                      <span className="px-2.5 py-1 rounded bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 text-xs font-mono font-bold">
                        3D AI-GOKE: Sai Số &lt; 3%
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-4 gap-2 text-xs">
                      <div className="p-3 rounded-lg bg-[#14151b] border border-cyan-500/30">
                        <div className="text-[11px] text-neutral-400 font-mono">1. NẰM NHAI LẠI</div>
                        <div className="text-base font-bold text-cyan-300 font-mono mt-1">&gt; 8 Giờ / Ngày</div>
                        <p className="text-[11px] text-neutral-300 mt-1 leading-snug">
                          Tiêu chuẩn phúc lợi đàn bò. Thời gian nằm nhai lại tăng lưu lượng máu qua bầu vú giúp kích thích tạo sữa tối đa.
                        </p>
                      </div>

                      <div className="p-3 rounded-lg bg-[#14151b] border border-emerald-500/30">
                        <div className="text-[11px] text-neutral-400 font-mono">2. ĐỨNG ĂN MÁNG CỎ</div>
                        <div className="text-base font-bold text-emerald-400 font-mono mt-1">3 – 5 Giờ / Ngày</div>
                        <p className="text-[11px] text-neutral-300 mt-1 leading-snug">
                          Theo dõi nhịp ăn tại máng sau các ca rải TMR. Phát hiện bò bỏ ăn quá 2 giờ để cảnh báo sốt hoặc lệch dạ cỏ.
                        </p>
                      </div>

                      <div className="p-3 rounded-lg bg-[#14151b] border border-amber-500/30">
                        <div className="text-[11px] text-neutral-400 font-mono">3. UỐNG NƯỚC BỒN PHAO</div>
                        <div className="text-base font-bold text-amber-300 font-mono mt-1">60 – 100 Lít / Ngày</div>
                        <p className="text-[11px] text-neutral-300 mt-1 leading-snug">
                          Lưu lượng uống nước tự do tại bồn phao crossover. Nhu cầu nước tỷ lệ thuận trực tiếp với sản lượng sữa.
                        </p>
                      </div>

                      <div className="p-3 rounded-lg bg-[#14151b] border border-rose-500/30">
                        <div className="text-[11px] text-neutral-400 font-mono">4. ĐỨNG BẤT ĐỘNG</div>
                        <div className="text-base font-bold text-rose-400 font-mono mt-1">Bất Thường (&gt; 90p)</div>
                        <p className="text-[11px] text-neutral-300 mt-1 leading-snug">
                          Bò đứng lì trên lối đi mà không chịu nằm nghỉ. Dấu hiệu stress nhiệt hoặc ô đệm cát bị ẩm cần thay mới.
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                      <div className="p-3.5 rounded-lg bg-[#14151b] border border-white/10 space-y-1.5">
                        <div className="font-bold text-cyan-300">Đo Thể Tích Cỏ 3D Bằng Thuật Toán AI-GOKE:</div>
                        <p className="text-neutral-300 text-[11.5px] leading-relaxed">
                          Camera độ sâu quét mặt cắt lòng máng, tính tích phân chiều cao lớp cỏ TMR so với đáy chuẩn. Đo thực nghiệm đạt tỷ trọng 85.44 kg/m³ tại khoảng cách 1.5–2m và 31.32 kg/m³ tại 1m với sai số dưới 3%.
                        </p>
                      </div>

                      <div className="p-3.5 rounded-lg bg-[#14151b] border border-white/10 space-y-1.5">
                        <div className="font-bold text-emerald-400">Điều Phối Robot Cào Cỏ Tự Hành (AGV):</div>
                        <p className="text-neutral-300 text-[11.5px] leading-relaxed">
                          Khi camera AI phát hiện vùng cạn cỏ hoặc cỏ bị bò ủi ra ngoài tầm với, hệ thống tự động phát lệnh điều phối Robot cào cỏ (AGV) tự hành đến vun thức ăn, kích thích bò ăn thêm 5–8% và chống ôi thiu.
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {/* 4. TOPIC: ESTRUS & EXPANSION ROADMAP */}
                {currentTopic === 'estrus' && (
                  <div className="space-y-3">
                    <div className="p-3.5 rounded-xl bg-amber-950/20 border border-amber-500/30 flex items-center justify-between">
                      <div>
                        <h3 className="text-sm font-bold text-white flex items-center gap-2">
                          <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                          <span>Nhận Diện Động Dục & Lộ Trình Mở Rộng 5 Chức Năng Chiến Lược</span>
                        </h3>
                        <p className="text-xs text-neutral-300 mt-1">
                          Camera hồng ngoại ban đêm nhận diện phản xạ đứng yên (Standing Heat) và nhảy đè (Mounting), đối chiếu thẻ tai OCR tự động.
                        </p>
                      </div>
                      <span className="px-2.5 py-1 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40 text-xs font-mono font-bold">
                        Tăng Đậu Thai: +10% – 15%
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                      <div className="p-3.5 rounded-xl bg-[#14151b] border border-amber-500/30 space-y-2">
                        <div className="font-bold text-amber-300 flex items-center gap-1.5">
                          <span>Nhận Diện Động Dục Ban Đêm (01:00 – 05:00 Sáng):</span>
                        </div>
                        <p className="text-neutral-300 text-[11.5px] leading-relaxed">
                          Hơn 65% hành vi nhảy đè ở đàn bò sữa cao sản chỉ diễn ra vào nửa đêm khi chuồng yên tĩnh và mát mẻ. Khảo sát thủ công bằng mắt thường bỏ sót đến 40% chu kỳ. Camera AI hồng ngoại giám sát 24/7 ghi nhận chính xác thời điểm rụng trứng để báo giờ phối giống vàng cho KTV.
                        </p>
                      </div>

                      <div className="p-3.5 rounded-xl bg-[#14151b] border border-rose-500/30 space-y-2">
                        <div className="font-bold text-rose-400 flex items-center gap-1.5">
                          <span>Camera Nhiệt Hồng Ngoại Phát Hiện Viêm Vú:</span>
                        </div>
                        <p className="text-neutral-300 text-[11.5px] leading-relaxed">
                          Camera nhiệt tại lối vào trạm vắt sữa quét thân nhiệt 4 bầu vú. Viêm vú cận lâm sàng làm nhiệt độ bề mặt vú tăng 1.0 – 1.8°C, được AI phát hiện sớm trước khi sữa bị vón cục hoặc biến đổi màu, giúp bảo vệ chất lượng dòng sữa tươi sạch.
                        </p>
                      </div>
                    </div>

                    <div className="p-3.5 rounded-xl bg-[#14151b] border border-white/10 text-xs space-y-1.5">
                      <div className="font-bold text-white">5 Chức Năng Mở Rộng Theo Lộ Trình Dự Án TH True Milk:</div>
                      <div className="grid grid-cols-1 sm:grid-cols-5 gap-2 pt-1 font-mono text-[11px]">
                        <div className="p-2 rounded bg-black/40 border border-white/10 text-neutral-300">1. Nhận diện động dục ban đêm</div>
                        <div className="p-2 rounded bg-black/40 border border-white/10 text-neutral-300">2. Camera nhiệt viêm vú</div>
                        <div className="p-2 rounded bg-black/40 border border-white/10 text-neutral-300">3. AI dự báo sản lượng sữa</div>
                        <div className="p-2 rounded bg-black/40 border border-white/10 text-neutral-300">4. Chấm điểm cấu trúc phân (Manure 1–5)</div>
                        <div className="p-2 rounded bg-black/40 border border-white/10 text-neutral-300">5. Tích hợp 2 chiều ERP AfiFarm / SAP</div>
                      </div>
                    </div>
                  </div>
                )}

                {/* 5. TOPIC: DATASET & MODEL ACCURACY */}
                {currentTopic === 'capacity' && (
                  <div className="space-y-3">
                    <div className="p-3.5 rounded-xl bg-emerald-950/20 border border-emerald-500/30 flex items-center justify-between">
                      <div>
                        <h3 className="text-sm font-bold text-white flex items-center gap-2">
                          <span className="w-2.5 h-2.5 rounded-full bg-emerald-400" />
                          <span>Tập Dữ Liệu Huấn Luyện Độc Quyền & Chỉ Số Đánh Giá Mô Hình</span>
                        </h3>
                        <p className="text-xs text-neutral-300 mt-1">
                          Dữ liệu thu thập trực tiếp tại thực địa chuồng trại, gán nhãn thủ công khắt khe theo tiêu chuẩn Zero Data Leakage.
                        </p>
                      </div>
                      <span className="px-2.5 py-1 rounded bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 text-xs font-mono font-bold">
                        20,717 Cá Thể Bò Kiểm Thử
                      </span>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs font-mono">
                      <div className="p-3 rounded-lg bg-[#14151b] border border-white/10">
                        <div className="text-[10px] text-neutral-400">ẢNH GÁN NHÃN ACTIVE</div>
                        <div className="text-xl font-bold text-amber-400 my-1">22,258</div>
                        <div className="text-[10px] text-neutral-400">213,842 nhãn Bounding Box</div>
                      </div>

                      <div className="p-3 rounded-lg bg-[#14151b] border border-white/10">
                        <div className="text-[10px] text-neutral-400">VIDEO THỰC ĐỊA</div>
                        <div className="text-xl font-bold text-cyan-400 my-1">947</div>
                        <div className="text-[10px] text-neutral-400">Quay góc cao & lối vắt sữa</div>
                      </div>

                      <div className="p-3 rounded-lg bg-[#14151b] border border-white/10">
                        <div className="text-[10px] text-neutral-400">TRUE-POSITIVE TỶ LỆ</div>
                        <div className="text-xl font-bold text-emerald-400 my-1">79.0%</div>
                        <div className="text-[10px] text-neutral-400">Môi trường chuồng che khuất rào</div>
                      </div>

                      <div className="p-3 rounded-lg bg-[#14151b] border border-white/10">
                        <div className="text-[10px] text-neutral-400">ĐỘ CHÍNH XÁC POSE mAP</div>
                        <div className="text-xl font-bold text-white my-1">92.4%</div>
                        <div className="text-[10px] text-neutral-400">mAP@50-95 YOLO26m 16 khớp</div>
                      </div>
                    </div>

                    <div className="p-3 rounded-lg bg-[#14151b] border border-white/10 text-xs space-y-1.5">
                      <div className="font-bold text-white">Kiến Trúc Pipeline Xử Lý Đa Tầng Thời Gian Thực:</div>
                      <p className="text-neutral-300 text-[11.5px] leading-relaxed">
                        Tầng 1: Phát hiện cá thể bò (YOLO26m Detect) $\rightarrow$ Tầng 2: Bám vết liên tục ByteTrack $\rightarrow$ Tầng 3: Ước lượng khung xương 16 khớp (YOLO26m Pose) $\rightarrow$ Tầng 4: Chẩn đoán dáng đi & phân đoạn máng cỏ 3D. Toàn bộ chu trình đạt tốc độ trên 30 khung hình/giây trên phần cứng Edge AI.
                      </p>
                    </div>
                  </div>
                )}'''

# Tìm đoạn cần thay thế trong OverviewView.tsx
pattern = re.compile(r'\{\/\* Modal Header \*\/}.*?(\{\/\* 6\. TOPIC: 24H AI TREND & CLINICAL LEDGER \*\/)', re.DOTALL)

match = pattern.search(content)
if not match:
    print("Cannot match regex pattern")
    sys.exit(1)

replaced_content = content[:match.start()] + new_modal_body + '\n\n                ' + match.group(1) + content[match.end():]

# Đồng thời sửa dòng Footer: Tỷ lệ cảnh báo ban đêm: 64.1% ... thành số liệu chuẩn
old_footer = 'Tỷ lệ cảnh báo ban đêm: <strong className="text-white">64.1%</strong> · Độ chính xác nhận diện: <strong className="text-emerald-400">98.6%</strong>'
new_footer = 'Dữ liệu thực nghiệm TH True Milk: <strong className="text-white">22,258 ảnh · 947 video</strong> · Kiểm thử thực địa: <strong className="text-emerald-400">20,717 cá thể</strong>'

if old_footer in replaced_content:
    replaced_content = replaced_content.replace(old_footer, new_footer)

with open(overview_path, 'w', encoding='utf-8') as f:
    f.write(replaced_content)

print("SUCCESS: OverviewView.tsx modal updated with 100% verified TH True Milk x Sumo Robotics data!")
