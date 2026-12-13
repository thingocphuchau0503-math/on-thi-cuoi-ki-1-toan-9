// ===================== CẤU HÌNH WEB ÔN THI =====================
// Thầy chỉ cần sửa file này. Xem hướng dẫn chi tiết trong HUONG-DAN.md.
window.APP_CONFIG = {
  // 1) Dán đường link Ứng dụng web của Apps Script (dạng https://script.google.com/macros/s/.../exec) vào giữa hai dấu "".
  //    Để trống "" thì web chạy ở CHẾ ĐỘ THỬ: dữ liệu chỉ lưu trên máy đang mở web.
  sheetUrl: "https://script.google.com/macros/s/AKfycbyGu750VBU-lBIwnfGrkr8aJJi387dtqxQaOjRaRnf2wGB_X355X1D1UXnmSsi4Xtsc/exec",

  // Trang giáo viên tự tải lại dữ liệu sau mỗi bao nhiêu giây
  sheetPollSeconds: 8,

  // 2) Các lớp
  classes: ["9H08", "9H09", "9H10"],

  // 3) Mật khẩu vào web giáo viên khi chạy CHẾ ĐỘ THỬ (khi đã nối Google Trang tính thì dùng mật khẩu đặt trong Code.gs)
  demoTeacherPassword: "giaovien"
};
