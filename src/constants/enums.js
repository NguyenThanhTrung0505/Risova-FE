export const ENUMS = {
  USER_ROLES: {
    ADMIN: { code: 'ADMIN', label: 'Quản trị viên', desc: 'Toàn quyền như Quản lý bảo trì cộng thêm quyền quản trị hệ thống' },
    MANAGER: { code: 'MANAGER', label: 'Quản lý bảo trì', desc: 'Toàn quyền điều hành, phân công, duyệt chi phí & vật tư' },
    TECHNICIAN: { code: 'TECHNICIAN', label: 'Kỹ thuật viên', desc: 'Thực hiện lệnh việc, cập nhật checklist, báo sự cố' },
    STAFF: { code: 'STAFF', label: 'Nhân viên vận hành', desc: 'Vận hành máy, nhập nhật ký và báo cáo hỏng hóc' },
    INVENTORY_STAFF: { code: 'INVENTORY_STAFF', label: 'Thủ kho vật tư', desc: 'Quản lý nhập xuất, cấp phát và tồn kho phụ tùng' }
  },

  LOCATION_TYPES: {
    PLANT: { code: 'PLANT', label: 'Nhà máy', desc: 'Cơ sở sản xuất cấp cao nhất' },
    ZONE: { code: 'ZONE', label: 'Phân xưởng', desc: 'Khu vực / Phân xưởng sản xuất' },
    LINE: { code: 'LINE', label: 'Dây chuyền', desc: 'Dây chuyền sản xuất cụ thể' }
  },

  ASSET_STATUSES: {
    ACTIVE: { code: 'ACTIVE', label: 'Đang hoạt động', color: '#10B981', bg: '#DCFCE7' },
    MAINTENANCE: { code: 'MAINTENANCE', label: 'Đang bảo trì', color: '#F59E0B', bg: '#FEF3C7' },
    BROKEN: { code: 'BROKEN', label: 'Đang hỏng hóc', color: '#EF4444', bg: '#FEE2E2' },
    RETIRED: { code: 'RETIRED', label: 'Đã thanh lý', color: '#64748B', bg: '#F1F5F9' }
  },

  WO_TYPES: {
    PREVENTIVE: { code: 'PREVENTIVE', label: 'Bảo trì định kỳ (PM)', color: '#3F72AF', bg: '#DBE2EF' },
    REPAIR: { code: 'REPAIR', label: 'Sửa chữa phục hồi', color: '#F59E0B', bg: '#FEF3C7' },
    EMERGENCY: { code: 'EMERGENCY', label: 'Sự cố khẩn cấp (EM)', color: '#EF4444', bg: '#FEE2E2' }
  },

  WO_STATUSES: {
    OPEN: { code: 'OPEN', label: 'Mới mở', color: '#64748B', bg: '#F1F5F9' },
    ASSIGNED: { code: 'ASSIGNED', label: 'Đã giao', color: '#3F72AF', bg: '#DBE2EF' },
    IN_PROGRESS: { code: 'IN_PROGRESS', label: 'Đang thực hiện', color: '#F59E0B', bg: '#FEF3C7' },
    ON_HOLD: { code: 'ON_HOLD', label: 'Tạm dừng', color: '#9333EA', bg: '#F3E8FF' },
    COMPLETED: { code: 'COMPLETED', label: 'Đã hoàn thành', color: '#10B981', bg: '#DCFCE7' },
    CLOSED: { code: 'CLOSED', label: 'Đã đóng / Nghiệm thu', color: '#047857', bg: '#D1FAE5' },
    CANCELLED: { code: 'CANCELLED', label: 'Đã hủy', color: '#94A3B8', bg: '#F8FAFC' }
  },

  PRIORITIES: {
    LOW: { code: 'LOW', label: 'Thấp', color: '#3F72AF', bg: '#DBE2EF' },
    MEDIUM: { code: 'MEDIUM', label: 'Trung bình', color: '#B77912', bg: '#FEF3C7' },
    HIGH: { code: 'HIGH', label: 'Cao', color: '#EF4444', bg: '#FEE2E2' },
    CRITICAL: { code: 'CRITICAL', label: 'Khẩn cấp', color: '#EF4444', bg: '#FEE2E2' }
  },

  SCHEDULE_TYPES: {
    TIME_BASED: { code: 'TIME_BASED', label: 'Theo thời gian định kỳ' },
    METER_BASED: { code: 'METER_BASED', label: 'Theo chỉ số đồng hồ (Giờ/Km/Chu kỳ)' },
    HYBRID: { code: 'HYBRID', label: 'Kết hợp (Điều kiện nào đến trước)' }
  },

  TELEMETRY_SOURCES: {
    IOT_SENSOR: { code: 'IOT_SENSOR', label: 'Cảm biến IoT tự động' },
    MANUAL: { code: 'MANUAL', label: 'Nhập tay định kỳ' }
  },

  ALERT_LEVELS: {
    WARNING: { code: 'WARNING', label: 'Cảnh báo', color: '#F59E0B', bg: '#FEF3C7' },
    DANGER: { code: 'DANGER', label: 'Nguy hiểm', color: '#EF4444', bg: '#FEE2E2' }
  },

  ALERT_STATUSES: {
    OPEN: { code: 'OPEN', label: 'Chưa xử lý', color: '#EF4444' },
    ACKNOWLEDGED: { code: 'ACKNOWLEDGED', label: 'Đã tiếp nhận', color: '#F59E0B' },
    RESOLVED: { code: 'RESOLVED', label: 'Đã giải quyết', color: '#10B981' }
  },

  WO_PART_STATUSES: {
    RESERVED: { code: 'RESERVED', label: 'Đã giữ chỗ', color: '#3B82F6', bg: '#EFF6FF' },
    ISSUED: { code: 'ISSUED', label: 'Đã xuất kho', color: '#F59E0B', bg: '#FEF3C7' },
    CONSUMED: { code: 'CONSUMED', label: 'Đã sử dụng', color: '#10B981', bg: '#DCFCE7' },
    RELEASED: { code: 'RELEASED', label: 'Đã giải phóng kho (Hủy giữ chỗ)', color: '#64748B', bg: '#F1F5F9' }
  },

  INVENTORY_TXN_TYPES: {
    RECEIPT: { code: 'RECEIPT', label: 'Nhập kho', color: '#10B981' },
    ISSUE: { code: 'ISSUE', label: 'Xuất kho cho lệnh việc', color: '#EF4444' },
    RETURN: { code: 'RETURN', label: 'Trả lại kho', color: '#3F72AF' },
    ADJUSTMENT: { code: 'ADJUSTMENT', label: 'Điều chỉnh kiểm kê', color: '#F59E0B' }
  }
};
