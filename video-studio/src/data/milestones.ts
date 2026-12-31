export interface ClipMilestone {
  clipId: string;
  eyebrow: string;
  title: string;
  subtitle: string;
}

export const COUPLE_META = {
  names: 'Trọng Hiền & Thảo Nguyên',
  eyebrow: 'Our Love Story • 2023 – 2027',
  weddingDate: '17 . 04 . 2027',
  closingTagline: 'Chính thức về chung một nhà',
} as const;

export const CLIP_MILESTONES: Record<string, ClipMilestone> = {
  'clip-01': {
    clipId: 'clip-01',
    eyebrow: '2023',
    title: 'Khởi đầu của chúng mình',
    subtitle: 'Từ hai thế giới riêng đến lúc gặp nhau',
  },
  'clip-02': {
    clipId: 'clip-02',
    eyebrow: 'Tết 2024',
    title: 'Sắc xuân bên nhau',
    subtitle: 'Vườn cúc vàng & áo dài đỏ',
  },
  'clip-03': {
    clipId: 'clip-03',
    eyebrow: '2024',
    title: 'Kỷ niệm 2 năm & Pháo hoa',
    subtitle: 'Đêm rực rỡ bên sông Hàn',
  },
  'clip-04': {
    clipId: 'clip-04',
    eyebrow: 'Sơn Trà • 2024',
    title: 'Hoàng hôn bên nhau',
    subtitle: 'Cắm trại & nắng chiều trên biển',
  },
  'clip-05': {
    clipId: 'clip-05',
    eyebrow: 'Đà Lạt 2025',
    title: 'Thành phố sương mù',
    subtitle: 'Chuyến tàu mộng mơ & Hồ Xuân Hương',
  },
  'clip-06': {
    clipId: 'clip-06',
    eyebrow: 'Lý Sơn 2025',
    title: 'Nắng gió biển xanh',
    subtitle: 'Vách đá núi lửa & mùa hè rực rỡ',
  },
  'clip-07': {
    clipId: 'clip-07',
    eyebrow: 'Hội An 2025',
    title: 'Chiều vàng phố cổ',
    subtitle: 'Đèn lồng & những bước chân chung',
  },
  'clip-08': {
    clipId: 'clip-08',
    eyebrow: 'Cuối 2025',
    title: 'Mùa đông ấm áp',
    subtitle: 'Giáng sinh & sinh nhật Thảo Nguyên',
  },
  'clip-09': {
    clipId: 'clip-09',
    eyebrow: '2026',
    title: 'Măng Đen & Xuân bình yên',
    subtitle: 'Rừng thông xanh & lời hẹn ước',
  },
  'clip-10': {
    clipId: 'clip-10',
    eyebrow: 'Tốt nghiệp 2026 → 2027',
    title: 'Sẵn sàng về chung một nhà',
    subtitle: 'Khép lại thanh xuân, mở trang hôn nhân',
  },
};
