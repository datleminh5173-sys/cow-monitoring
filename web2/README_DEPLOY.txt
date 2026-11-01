================================================================================
  HƯỚNG DẪN DEPLOY COW MONITORING IOC LÊN VPS (TH TRUE MILK - SUMO ROBOTICS)
================================================================================

Bộ này đã bao gồm:
  - Toàn bộ giao diện Single Page Application (React 19 + Tailwind v4 + Vite).
  - Đầy đủ 100% Logo Sumo Robotics & TH True Milk (trong /assets/logos/).
  - Đầy đủ 100% Video AI demo, camera 12 chuồng, camera hồng ngoại, AGV, cổng tách đàn (trong /media/).
  - Cấu hình Nginx tối ưu video streaming (Accept-Ranges bytes, gzip, cache).

--------------------------------------------------------------------------------
CÁCH 1: DÙNG NGINX TRỰC TIẾP TRÊN VPS (KHUYÊN DÙNG - NHANH & NHẸ NHẤT)
--------------------------------------------------------------------------------
1. Tạo thư mục web trên VPS:
   mkdir -p /var/www/cow-monitoring

2. Giải nén toàn bộ file vào /var/www/cow-monitoring:
   unzip web2_dist_deploy.zip -d /var/www/cow-monitoring/

3. Copy file nginx.conf vào thư mục cấu hình Nginx:
   sudo cp /var/www/cow-monitoring/nginx.conf /etc/nginx/conf.d/cow-monitoring.conf
   
   (Lưu ý: Nếu file default.conf đang chiếm cổng 80, bạn có thể chỉnh lại server_name hoặc đổi cổng nếu cần)

4. Cấp quyền truy cập cho Nginx:
   sudo chown -R www-data:www-data /var/www/cow-monitoring
   sudo chmod -R 755 /var/www/cow-monitoring

5. Kiểm tra và reload Nginx:
   sudo nginx -t
   sudo nginx -s reload

Truy cập: http://<IP_VPS>/

--------------------------------------------------------------------------------
CÁCH 2: DÙNG DOCKER COMPOSE (NẾU VPS ĐÃ CÀI DOCKER)
--------------------------------------------------------------------------------
Nếu bạn nhận được toàn bộ thư mục web2 (chứa Dockerfile & docker-compose.yml):
1. cd vào thư mục web2
2. Chạy 1 lệnh duy nhất:
   docker compose up -d --build

Truy cập: http://<IP_VPS>/ (hoặc cổng được map trong docker-compose.yml)
================================================================================

