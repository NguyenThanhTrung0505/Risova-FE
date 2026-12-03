# Risova - Enterprise CMMS (React + Vite)

API đã được nối với Risova BE. Xem [API-INTEGRATION.md](./API-INTEGRATION.md) để chạy dự án, cấu hình kết nối và xem các chức năng được hỗ trợ.

Hệ thống Quản lý Bảo trì và Tài sản Doanh nghiệp tập trung.
## PHÂN CÔNG CÔNG VIỆC NHÓM

### 1. Danh sách thành viên và nhiệm vụ

| STT | Thành viên | Công việc phụ trách |
|---|---|---|
| 1 | Thành viên 1 | **Backend (BE):** Xây dựng API, xử lý nghiệp vụ, xác thực và phân quyền, kết nối cơ sở dữ liệu, xử lý logic hệ thống. |
| 2 | Thành viên 2 | **Frontend (FE):** Xây dựng giao diện website bằng React, tích hợp API, quản lý trạng thái và xử lý tương tác người dùng. |
| 3 | Thành viên 3 | **Figma & Use Case:** Thiết kế giao diện trên Figma, xây dựng sơ đồ Use Case tổng quan và Use Case chi tiết cho hệ thống. |
| 4 | Thành viên 4 | **Báo cáo:** Phụ trách tổng hợp, biên soạn và trình bày báo cáo đồ án; mô tả yêu cầu, chức năng, nghiệp vụ và kết quả thực hiện. |
| 5 | Thành viên 5 | **ERD & Class Diagram:** Phân tích cấu trúc dữ liệu, xây dựng sơ đồ ERD, Class Diagram và mô tả các thực thể, mối quan hệ trong hệ thống. |

### 2. Công việc phối hợp

| Công việc | Người phụ trách | Người phối hợp |
|---|---|---|
| Phát triển Backend | Thành viên 1 | Thành viên 2 |
| Phát triển Frontend | Thành viên 2 | Thành viên 1 |
| Thiết kế giao diện Figma | Thành viên 3 | Thành viên 2 |
| Xây dựng Use Case | Thành viên 3 | Thành viên 4 |
| Viết và hoàn thiện báo cáo | Thành viên 4 | Tất cả thành viên |
| Xây dựng ERD | Thành viên 5 | Thành viên 1 |
| Xây dựng Class Diagram | Thành viên 5 | Thành viên 1, 2 |

### 3. Trách nhiệm chung

- Tất cả thành viên cùng tham gia phân tích yêu cầu và thống nhất nghiệp vụ hệ thống.
- Các thành viên phối hợp kiểm thử, phát hiện và sửa lỗi trong quá trình phát triển.
- Thành viên phụ trách từng phần chịu trách nhiệm đảm bảo tiến độ và chất lượng công việc được giao.
- Tất cả thành viên hỗ trợ hoàn thiện sản phẩm, chuẩn bị nội dung thuyết trình và tham gia buổi demo cuối kỳ.

## Giới thiệu & Cài đặt

Dự án cung cấp giao diện quản lý thiết bị, lệnh bảo trì (Work Orders), kho vật tư (Inventory), cảm biến IoT và hệ thống xác thực người dùng.

### Cài đặt môi trường:
```bash
npm install
npm run dev
```

### Các scripts hỗ trợ:
- `npm run dev`: Chạy server phát triển Vite.
- `npm run build`: Đóng gói ứng dụng cho môi trường production.
- `npm run lint`: Kiểm tra mã nguồn với ESLint.
- `npm run preview`: Xem trước bản build production.

---

This template provides a minimal setup to get React working in Vite with HMR, ESLint and Oxlint rules.

Currently, two official plugins are available:
- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)
