ATI LEARN ENGLISH – DAY 1 (HỌC 1.000 TỪ / 50 NGÀY)

Đã thêm:
- Menu riêng "Học 1.000 từ · 50 ngày".
- Trang học thử Day 1 gồm 4 bước: nghe 20 câu, đánh dấu câu chưa nghe được, luyện cụm từ, nghe Story 1.
- 20 câu tiếng Anh và nghĩa tiếng Việt được nhập theo ảnh Day 1 bạn gửi.
- Dùng chung một audio gốc Day 1 - Story 1.mp3 cho cả Bước 1 và Bước 4. Theo xác nhận của người dùng, audio gồm 20 câu luyện nghe trước, sau đó là Story 1.
- Điều khiển tốc độ ở cả hai bước: 0.5x, 0.8x, 1x, 1.2x, 1.5x.
- Bước 1 phát cùng file từ đầu để nghe 20 câu (không hiện lời thoại); Bước 4 dùng lại file đó và có thanh tua để chuyển tới phần Story phía sau.
- Trạng thái đánh dấu, cụm đã luyện và hoàn thành Story được lưu trên trình duyệt (localStorage).

LƯU Ý VỀ AUDIO:
Theo xác nhận của người dùng, file "Day 1 - Story 1.mp3" chứa 20 câu luyện nghe ở phần đầu, sau đó là Story 1. Vì vậy cùng một file được dùng cho cả Bước 1 và Bước 4. Thanh tua ở Bước 4 cho phép người học tua đến phần Story; mốc thời gian chính xác không được hard-code vì chưa có timestamp được xác nhận.

CÁCH CHẠY:
1. Giải nén dự án.
2. Cài dependencies: npm ci
3. Chạy: npm run dev
4. Mở menu Học tiếng Anh > Học 1.000 từ.

GHI CHÚ:
- Tiến độ Day 1 ở phiên bản mẫu hiện lưu trên thiết bị này, chưa đồng bộ Firebase.
- Build chưa được xác nhận thành công trong môi trường đóng gói do npm ci bị timeout. Nên chạy npm ci và npm run build trong môi trường Node phù hợp với package.json / Firebase hiện tại.
- Các chức năng khác của dự án không được chủ động chỉnh sửa.
