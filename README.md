# Zalo Auto Reply V2.0

Dashboard tiếng Việt cho tài khoản Zalo cá nhân, sử dụng zca-js 2.4.0 (API không chính thức, có nguy cơ khóa tài khoản). Chỉ dùng tài khoản của bạn và hội thoại được phép tự động hóa. Không dùng để spam.

## Cài đặt Windows / Linux
1. Cài Node.js 22+. Giải nén, mở Terminal trong thư mục này.
2. `npm install` rồi `npm test` và `npm start`.
3. Mở http://127.0.0.1:3000. Tài khoản admin, mật khẩu ngẫu nhiên in tại Terminal (hoặc đặt ADMIN_PASSWORD trước khi chạy).
4. Bấm Đăng nhập QR, quét bằng Zalo trên điện thoại và xác nhận. Nếu QR không hiện hoặc hết hạn, thử lại. Không mở Zalo Web đồng thời.
5. Gửi tin thử từ một tài khoản/nhóm được phép. ID hội thoại hiện trong dashboard. Chọn ID, thêm từ khóa và nội dung, bật bot, giữ chế độ chạy thử, lưu. Gửi tin thử mới và kiểm tra nhật ký.
6. Sau khi xác nhận, bỏ chạy thử và lưu. Bot chỉ trả lời tin nhắn mới khớp từ khóa, trích dẫn chính tin gốc. Quy tắc đầu tiên khớp được chọn. Tối thiểu 10 giây giữa các reply cùng hội thoại và tối đa 10 reply/phút toàn bot. Tin bị giới hạn không được xếp hàng gửi sau.
7. Lần sau bấm Khôi phục phiên. Nếu hết hạn, quét QR mới. Có thử kết nối lại bằng listener của thư viện; nếu đóng hẳn, cần khôi phục thủ công. Xóa phiên cục bộ không đồng nghĩa thu hồi phiên phía Zalo; hãy quản lý thiết bị đăng nhập trong Zalo.

## GitHub và VPS
Tạo repo Private, upload source (bao gồm .github), không upload data/, node_modules, .env hoặc QR. GitHub Actions chỉ chạy kiểm thử, không chạy bot liên tục. Chạy trên máy luôn bật hoặc VPS. Dashboard chỉ bind localhost; khi chạy VPS dùng SSH tunnel `ssh -L 3000:127.0.0.1:3000 user@VPS` rồi mở localhost trên máy bạn. Không mở cổng dashboard ra Internet. GitHub không phải máy chủ bot 24/7.

Linux: `ADMIN_PASSWORD='mat-khau-dai-rieng' AUTO_CONNECT=1 npm start` (chọn mật khẩu riêng, không commit). PowerShell: `$env:ADMIN_PASSWORD='mat-khau-dai-rieng'; $env:AUTO_CONNECT='1'; npm start`. AUTO_CONNECT=1 thử khôi phục phiên lúc khởi động. Dùng systemd/PM2 nếu cần tự khởi động theo máy. Biến PORT tùy chọn (3000), DATA_DIR mặc định data/; không đặt data trong thư mục công khai.

Phiên đăng nhập lưu cục bộ trong data/session.json, không mã hóa, quyền file 0600 trên Linux; cần bảo vệ tài khoản hệ điều hành, sao lưu và thư mục. Nhật ký lưu ID hội thoại, thời điểm và trạng thái, không lưu nội dung gốc, tối đa 200 dòng. Danh sách ID phát hiện tối đa 200. Chống trùng trong RAM (không duy trì qua khởi động lại). Một tài khoản, một tiến trình bot. Không chạy đồng thời nhiều instance.

## Kiểm thử và giới hạn
`npm test` chạy kiểm thử logic; CI không cần đăng nhập. Chưa xác minh QR, phiên, listener và gửi tin trên Zalo thật. Cài dependency và thử thực tế với một hội thoại riêng trước khi sử dụng. Zalo có thể thay đổi giao thức bất cứ lúc nào.

Tham khảo: https://github.com/RFS-ADRENO/zca-js ; https://www.npmjs.com/package/zca-js
