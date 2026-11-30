# Kết nối Risova FE với BE

## Chạy trên máy hiện tại

1. Mở Docker và chạy container `some-postgres` (cổng `5433` trên máy → `5432` trong container).
2. Trong thư mục `C:\Users\pkhoa\Downloads\BE`, chạy `npm.cmd run dev` hoặc `npm.cmd start`.
3. Trong thư mục FE, chạy `npm.cmd ci` ở lần đầu, rồi `npm.cmd run dev`.
4. Mở http://localhost:5173. Swagger: http://localhost:3000/api-docs.

Nếu PowerShell chặn `npm.ps1`, dùng `npm.cmd` như các lệnh trên.

BE sử dụng database `Risova` trên `localhost:5433`. Database này được tạo riêng trong quá trình tích hợp. `U1` không bị sửa. `Risova.sql` đã chứa cấu trúc và dữ liệu mẫu (50 thiết bị, 500 lệnh việc); vì đã có dữ liệu nên không chạy lại phần TRUNCATE của `Risova_data.sql`. Mật khẩu hash giả trong SQL không dùng để đăng nhập. Tài khoản admin thử nghiệm được cung cấp riêng trong cuộc trò chuyện.

## Cấu hình

- Mặc định FE gọi `/api`; Vite proxy chuyển tiếp sang `http://localhost:3000`.
- `.env.example` mô tả `VITE_API_BASE_URL`. Khi deploy FE và BE ở hai địa chỉ khác nhau, đặt URL đầy đủ, ví dụ `https://api.example.com/api`, rồi build lại FE.
- Với API khác origin, cấu hình `API_FE` của BE đúng origin FE. `vite preview` không dùng proxy development: dùng URL API đầy đủ khi thử bản production.
- JWT lưu trong sessionStorage của tab, gửi bằng `Authorization: Bearer ...`; khi mở lại trang, FE xác minh phiên qua `/users/me`. API trả 401 thì xóa phiên và yêu cầu đăng nhập lại.
- Người dùng mới phải đổi mật khẩu ở lần đăng nhập đầu tiên theo chính sách BE. FE không còn đăng nhập nhanh hoặc chuyển vai trò demo.

## Các luồng đã nối

| Nhóm | Hoạt động |
| --- | --- |
| Xác thực | Đăng nhập; khôi phục bằng email → OTP → resetToken → đặt mật khẩu; đổi mật khẩu hiện tại |
| Thiết bị | Danh sách/chi tiết, tạo, sửa, chuyển RETIRED, BOM, ngưỡng, lịch sử công việc |
| Vị trí | Danh sách/cây vị trí, tạo, sửa, xóa theo ràng buộc BE |
| Lệnh việc | Danh sách/chi tiết; tạo; phân công; các bước chuyển trạng thái; checklist; lý do tạm dừng/hủy; hoàn thành/nghiệm thu |
| Kho | Tạo vật tư, nhập kho, điều chỉnh giảm tồn; xuất cho WO và xác nhận đã dùng qua API hoàn trả với số lượng trả bằng 0 |
| Bảo trì | Danh sách, tạo lịch, tạo WO liên kết lịch; chu kỳ theo ngày/mức đo |
| IoT | Số đo thật từ API, nhập số đo, cảnh báo, tiếp nhận/giải quyết, cấu hình ngưỡng |
| Nhân sự | Danh sách theo quyền, tạo tài khoản (ADMIN), cập nhật chuyên môn/độ sẵn sàng, phân ca, chuyên môn và ca làm việc |
| Hồ sơ/báo cáo | Hồ sơ, đổi mật khẩu; dashboard/báo cáo và CSV tính từ dữ liệu API đã tải; nhật ký ADMIN |

FE tải đầy đủ các trang danh sách, không chỉ trang đầu tiên. Chi tiết WO được tải khi mở. IoT hiển thị tối đa 200 số đo gần nhất của mỗi thiết bị theo khả năng API hiện tại. Menu **Tải lại dữ liệu** cập nhật dữ liệu, không khôi phục SQL hay dữ liệu mẫu.

## Giới hạn hiện tại

- BE chưa có API sửa/xóa/tạm dừng lịch; sửa/xóa/khóa danh mục vật tư; sửa nội dung chung của WO. Các nút không được hỗ trợ đã khóa hoặc thay bằng thao tác cập nhật trạng thái có thật.
- Chuyên môn cá nhân phải được quản lý qua trang nhân sự; API hồ sơ cá nhân chỉ cho sửa tên, email, điện thoại. Trạng thái chuyên môn không có API cập nhật riêng.
- API không có chỉ số sức khỏe thiết bị, nên FE hiển thị chưa có dữ liệu thay vì dùng điểm mẫu.
- Nhập hàng loạt dùng nhiều POST riêng. Nếu một dòng thất bại, các dòng BE đã lưu vẫn tồn tại; cần tải lại dữ liệu trước khi gửi lại.
- Email OTP cần cấu hình email hợp lệ ở BE; upload cần Cloudinary hoạt động. Luồng gọi API đã nối, chưa thử gửi email hoặc upload lên dịch vụ ngoài.

## Xác minh

- `npm.cmd run build`: build production.
- `npm.cmd run lint`: kiểm tra mã.
- `npm.cmd run test:api`: kiểm thử token, xử lý lỗi, phân trang và khác biệt kiểu dữ liệu.
- Đã kiểm thử API cục bộ cho cả 5 vai trò và luồng WO/checklist/vật tư/lịch/IoT bằng các bản ghi QA riêng rồi dọn chúng.
- Đã kiểm thử Chrome headless: đăng nhập, toàn bộ trang chính, form thiết bị và lưu một thiết bị QA mới, bảo toàn model/ngày tháng. Không lưu lại thiết bị có sẵn.

Các sửa BE liên quan: bổ sung thông tin liên quan vào danh sách thiết bị/lịch; sửa biến actor/ip khi tạo lịch; ánh xạ Notifications._type; hỗ trợ scheduleId và nextDueMeter đã có trong service; dùng TSX trong lệnh start.
