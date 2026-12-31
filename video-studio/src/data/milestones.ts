export interface ClipMilestone {
  clipId: string;
  /** Địa điểm / tên mốc ngắn hiển thị cùng icon ghim vị trí (tuyệt đối không chứa số năm) */
  location: string;
  title: string;
  subtitle: string;
}

export const COUPLE_META = {
  names: 'Trọng Hiền & Thảo Nguyên',
  monogram: 'H & N',
  eyebrow: 'Our Love Story',
  weddingDate: '17 . 04 . 2027',
  closingTagline: 'Chính thức về chung một nhà',
} as const;

export const CLIP_MILESTONES: Record<string, ClipMilestone> = {
  'clip-01': {
    clipId: 'clip-01',
    location: 'Quảng Ngãi',
    title: 'Khởi đầu của chúng mình',
    subtitle: 'Từ hai thế giới riêng đến lúc gặp nhau',
  },
  'clip-02': {
    clipId: 'clip-02',
    location: 'Quảng Ngãi',
    title: 'Vườn hoa mùa xuân',
    subtitle: 'Vườn cúc vàng & áo dài đỏ bên nhau',
  },
  'clip-03': {
    clipId: 'clip-03',
    location: 'Sông Hàn • Đà Nẵng',
    title: 'Đêm pháo hoa rực rỡ',
    subtitle: 'Khoảnh khắc ngọt ngào bên bờ sông Hàn',
  },
  'clip-04': {
    clipId: 'clip-04',
    location: 'Bán đảo Sơn Trà',
    title: 'Hoàng hôn bên nhau',
    subtitle: 'Cắm trại & nắng chiều trên biển',
  },
  'clip-05': {
    clipId: 'clip-05',
    location: 'Đà Lạt',
    title: 'Thành phố sương mù',
    subtitle: 'Chuyến tàu mộng mơ & Hồ Xuân Hương',
  },
  'clip-06': {
    clipId: 'clip-06',
    location: 'Đảo Lý Sơn',
    title: 'Nắng gió biển xanh',
    subtitle: 'Vách đá núi lửa & mùa hè rực rỡ',
  },
  'clip-07': {
    clipId: 'clip-07',
    location: 'Phố cổ Hội An',
    title: 'Chiều vàng phố cổ',
    subtitle: 'Đèn lồng & những bước chân chung',
  },
  'clip-08': {
    clipId: 'clip-08',
    location: 'Đà Nẵng',
    title: 'Mùa đông ấm áp',
    subtitle: 'Giáng sinh & sinh nhật Thảo Nguyên',
  },
  'clip-09': {
    clipId: 'clip-09',
    location: 'Măng Đen',
    title: 'Rừng thông bình yên',
    subtitle: 'Sắc xuân trong trẻo & lời hẹn ước',
  },
  'clip-10': {
    clipId: 'clip-10',
    location: 'Lễ Tốt Nghiệp',
    title: 'Ngày tốt nghiệp — Về chung một nhà',
    subtitle: 'Khép lại thanh xuân, mở trang hôn nhân',
  },
};
