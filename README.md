# Risova - Enterprise CMMS (React + Vite)

API đã được nối với Risova BE. Xem [API-INTEGRATION.md](./API-INTEGRATION.md) để chạy dự án, cấu hình kết nối và xem các chức năng được hỗ trợ.

Hệ thống Quản lý Bảo trì và Tài sản Doanh nghiệp tập trung.
## PHÂN CÔNG CÔNG VIỆC NHÓM

### 1. Danh sách thành viên và nhiệm vụ

| STT | Thành viên | Công việc phụ trách |
|---|---|---|
| 1 | Nguyễn Thành Trung | **Backend (BE):** Xây dựng API, xử lý nghiệp vụ, xác thực và phân quyền, kết nối cơ sở dữ liệu, xử lý logic hệ thống. |
| 2 | Phạm Đăng Khoa | **Frontend (FE):** Xây dựng giao diện website bằng React, tích hợp API, quản lý trạng thái và xử lý tương tác người dùng. |
| 3 | Nguyễn Thành Trung | **Figma & Use Case:** Thiết kế giao diện trên Figma, xây dựng sơ đồ Use Case tổng quan và Use Case chi tiết cho hệ thống. |
| 4 | Nguyễn Thanh Sang | **Báo cáo:** Phụ trách tổng hợp, biên soạn và trình bày báo cáo đồ án; mô tả yêu cầu, chức năng, nghiệp vụ và kết quả thực hiện. |
| 5 | Nguyễn Thanh Sang | **ERD & Class Diagram:** Phân tích cấu trúc dữ liệu, xây dựng sơ đồ ERD, Class Diagram và mô tả các thực thể, mối quan hệ trong hệ thống. |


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
- ...
