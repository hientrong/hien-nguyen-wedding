import type {
  BankAccountInfo,
  GalleryPhoto,
  GuestbookEntry,
  LoveStoryItem,
  PersonInfo,
  WeddingEvent,
} from '../types/wedding';

/**
 * ============================================================================
 * FILE CẤU HÌNH TRUNG TÂM THIỆP CƯỚI ONLINE
 * ============================================================================
 * Bạn chỉ cần chỉnh sửa thông tin, lời chúc, tài khoản ngân hàng và đường dẫn
 * ảnh tại duy nhất file này.
 *
 * Cách thay ảnh thật:
 * 1. Copy ảnh vào thư mục `public/images/` (VD: hero.jpg, groom.jpg, bride.jpg...)
 * 2. Đổi đường dẫn tương ứng bên dưới (VD: '/images/hero.jpg')
 *
 * Cách thêm nhạc nền:
 * - Đặt file MP3 tại `public/audio/bgm.mp3` (hoặc đổi đường dẫn trong mục `audio`).
 */
export const weddingConfig = {
  meta: {
    pageTitle: 'Thiệp Mời Cưới — Trọng Hiền & Thảo Nguyên',
    monogram: 'H & N',
    monogramCompact: 'HN',
    hashtag: '#TrongHienThaoNguyen',
  },

  intro: {
    eyebrow: 'Thiệp Mời Cưới',
    subEyebrow: 'Save The Date',
    inputLabel: 'Tên khách mời',
    inputPlaceholder: 'Nhập tên của bạn...',
    defaultGuestName: 'Quý khách',
    openButtonText: 'Mở thiệp',
    verifyingText: 'Đang mở...',
    greetingScript: 'Trân trọng kính mời',
    greetingSubline: 'Đến chung vui trong ngày hạnh phúc của chúng tôi',
  },

  hero: {
    eyebrow: 'We Are Getting Married',
    tagline: 'Hai trái tim, một hành trình, trọn đời bên nhau.',
    coverImage: '/images/hero.jpg',
    coverHint: 'Hero 16:9 (Khuyến nghị 1920×1080 hoặc 1200×1600 cho mobile)',
    /**
     * Mốc thời gian đếm ngược chuẩn ISO-8601 (múi giờ Việt Nam +07:00)
     */
    weddingDateIso: '2027-06-20T11:00:00+07:00',
    dateDisplaySolar: 'Thứ 7, 20 . 06 . 2027',
    dateDisplayLunar: 'Nhằm ngày 16 tháng 05 năm Đinh Mùi',
    city: 'Quảng Ngãi',
  },

  audio: {
    src: '/audio/bgm.mp3',
    trackTitle: 'A Thousand Years (Piano Instrumental)',
    missingNotice: 'Chưa có file nhạc nền tại public/audio/bgm.mp3',
  },

  couple: {
    sectionEyebrow: 'Cô Dâu & Chú Rể',
    sectionTitle: 'Lời Ngỏ Hạnh Phúc',
    introQuote:
      'Hôn nhân là chuyện cả đời, yêu người vừa ý, cưới người mình thương. Thật hạnh phúc khi ngày trọng đại của chúng mình có sự hiện diện và lời chúc phúc từ bạn.',
    groom: {
      roleLabel: 'Chú Rể',
      fullName: 'Trọng Hiền',
      shortName: 'Trọng Hiền',
      familyLabel: 'Nhà Trai',
      fatherName: 'Ông Nguyễn Văn Hữu',
      motherName: 'Bà Nguyễn Thị Minh Nhật',
      familyAddress: 'Nghĩa Hành, Quảng Ngãi',
      bio: 'Chàng kiến trúc sư trầm ấm, yêu cà phê sáng, những chuyến đi xa và luôn dành trọn sự kiên nhẫn dịu dàng cho người thương.',
      photo: '/images/groom.jpg',
      photoHint: 'Portrait 3:4 (Khuyến nghị 900×1200)',
    } satisfies PersonInfo,
    bride: {
      roleLabel: 'Cô Dâu',
      fullName: 'Thảo Nguyên',
      shortName: 'Thảo Nguyên',
      familyLabel: 'Nhà Gái',
      fatherName: 'Ông Võ Chí Ngãi',
      motherName: 'Bà Tạ Thị Bích',
      familyAddress: 'Nghĩa Hành, Quảng Ngãi',
      bio: 'Cô gái yêu ánh nắng chiều, hoa tươi và những điều nhỏ bé tinh tế — người đã mang lại nụ cười rạng rỡ cho mọi ngày bình thường.',
      photo: '/images/bride.jpg',
      photoHint: 'Portrait 3:4 (Khuyến nghị 900×1200)',
    } satisfies PersonInfo,
  },

  loveStory: {
    eyebrow: 'Our Love Story',
    title: 'Chuyện Tình Của Chúng Mình',
    subtitle: 'Mỗi cột mốc đi qua đều là một mảnh ghép dịu dàng dẫn lối đến ngày chung đôi.',
    milestones: [
      {
        id: 'story-1',
        date: 'Tháng 10, 2022',
        title: 'Lần Đầu Gặp Gỡ',
        description:
          'Một chiều mưa nhẹ tại tiệm sách nhỏ giữa lòng Sài Gòn, hai ánh mắt tình cờ chạm nhau bên quầy cà phê và cuộc trò chuyện kéo dài đến tận tối muộn.',
        image: '/images/story-1.jpg',
        imageHint: 'Landscape 4:3 (Khuyến nghị 1200×900)',
      },
      {
        id: 'story-2',
        date: 'Tháng 04, 2023',
        title: 'Chuyến Đi Đà Lạt Đầu Tiên',
        description:
          'Giữa sương sớm đồi thông và tách trà gừng ấm nóng, chúng mình nhận ra bình yên lớn nhất chính là được đồng hành cùng nhau trên mọi chặng đường.',
        image: '/images/story-2.jpg',
        imageHint: 'Landscape 4:3 (Khuyến nghị 1200×900)',
      },
      {
        id: 'story-3',
        date: 'Tháng 12, 2025',
        title: 'Lời Cầu Hôn Dưới Ánh Hoàng Hôn',
        description:
          'Trước biển chiều lấp lánh ánh vàng, một chiếc nhẫn nhỏ và câu hỏi “Làm vợ anh nhé?” đã nhận được cái gật đầu rưng rưng hạnh phúc.',
        image: '/images/story-3.jpg',
        imageHint: 'Landscape 4:3 (Khuyến nghị 1200×900)',
      },
      {
        id: 'story-4',
        date: 'Tháng 06, 2027',
        title: 'Ngày Chung Đôi',
        description:
          'Khép lại những năm tháng hẹn hò ngọt ngào để mở ra một chương mới mang tên “Gia Đình”, với sự chúc phúc của người thân và bạn bè.',
        image: '/images/story-4.jpg',
        imageHint: 'Landscape 4:3 (Khuyến nghị 1200×900)',
      },
    ] satisfies LoveStoryItem[],
  },

  eventsSection: {
    eyebrow: 'Wedding Timeline',
    title: 'Thời Gian & Địa Điểm',
    subtitle: 'Sự hiện diện của quý khách là niềm vinh hạnh lớn lao cho hai bên gia đình.',
    dressCode: 'Gợi ý trang phục: Kem / Be / Nâu Mocha / Đen thanh lịch',
    events: [
      {
        id: 'le-vu-quy',
        tag: 'Nhà Gái',
        title: 'Lễ Vu Quy',
        timeDisplay: '08:00 — 09:30',
        dateSolar: 'Thứ 7, 20/06/2027',
        dateLunar: '16/05 năm Đinh Mùi',
        venueName: 'Tư Gia Nhà Gái',
        address: 'Nghĩa Hành New Center, Nghĩa Hành, Quảng Ngãi',
        mapsUrl:
          'https://www.google.com/maps/search/?api=1&query=128+Phan+Xich+Long+Phu+Nhuan+Ho+Chi+Minh',
        startIso: '2027-06-20T08:00:00+07:00',
        endIso: '2027-06-20T09:30:00+07:00',
        description: 'Nghi lễ rước dâu và dâng hương gia tiên tại tư gia nhà gái.',
      },
      {
        id: 'le-thanh-hon',
        tag: 'Nhà Trai',
        title: 'Lễ Thành Hôn',
        timeDisplay: '10:00 — 11:00',
        dateSolar: 'Thứ 7, 20/06/2027',
        dateLunar: '16/05 năm Đinh Mùi',
        venueName: 'Tư Gia Nhà Trai',
        address: 'thôn Đại Phúc, Nghĩa Hành, Quảng Ngãi',
        mapsUrl:
          'https://www.google.com/maps/search/?api=1&query=56+Vo+Van+Tan+Quan+3+Ho+Chi+Minh',
        startIso: '2027-06-20T10:00:00+07:00',
        endIso: '2027-06-20T11:00:00+07:00',
        description: 'Nghi thức thành hôn và ra mắt họ hàng tại tư gia nhà trai.',
      },
      {
        id: 'tiec-cuoi',
        tag: 'Tiệc Chính',
        title: 'Tiệc Cưới Chung Vui',
        timeDisplay: '18:00 — 21:30',
        dateSolar: 'Thứ 7, 20/06/2027',
        dateLunar: '16/05 năm Đinh Mùi',
        venueName: 'Tại tư gia',
        address: 'thôn Đại Phúc, Nghĩa Hành, Quảng Ngãi',
        mapsUrl:
          'https://www.google.com/maps/search/?api=1&query=GEM+Center+8+Nguyen+Binh+Khiem+Quan+1+Ho+Chi+Minh',
        startIso: '2027-06-20T18:00:00+07:00',
        endIso: '2027-06-20T21:30:00+07:00',
        description:
          'Đón khách & chụp ảnh lưu niệm lúc 18:00. Khai tiệc lúc 19:00 tại Sảnh Pollux.',
        isHighlight: true,
      },
    ] satisfies WeddingEvent[],
  },

  gallery: {
    eyebrow: 'Pre-Wedding Album',
    title: 'Khoảnh Khắc Hạnh Phúc',
    subtitle: 'Chạm vào từng bức ảnh để xem trọn vẹn khung hình.',
    photos: [
      {
        id: 'g-1',
        src: '/images/gallery-1.jpg',
        alt: 'Ảnh cưới 01 — Nắng sớm Đà Lạt',
        caption: 'Nắng sớm trên đồi thông — khoảnh khắc bình yên trước ngày cưới.',
        aspectRatio: '3/4',
        sizeHint: 'Portrait 3:4 (1200×1600)',
      },
      {
        id: 'g-2',
        src: '/images/gallery-2.jpg',
        alt: 'Ảnh cưới 02 — Tay trong tay',
        caption: 'Nắm tay nhau đi qua những tháng năm dịu êm nhất.',
        aspectRatio: '4/3',
        sizeHint: 'Landscape 4:3 (1600×1200)',
      },
      {
        id: 'g-3',
        src: '/images/gallery-3.jpg',
        alt: 'Ảnh cưới 03 — Góc studio cổ điển',
        caption: 'Nét thanh lịch tối giản trong bộ ảnh studio.',
        aspectRatio: '4/5',
        sizeHint: 'Portrait 4:5 (1200×1500)',
      },
      {
        id: 'g-4',
        src: '/images/gallery-4.jpg',
        alt: 'Ảnh cưới 04 — Nhẫn cưới vàng champagne',
        caption: 'Lời hứa trọn đời khắc ghi trong từng chi tiết nhỏ.',
        aspectRatio: '1/1',
        sizeHint: 'Square 1:1 (1200×1200)',
      },
      {
        id: 'g-5',
        src: '/images/gallery-5.jpg',
        alt: 'Ảnh cưới 05 — Chiều hoàng hôn biển',
        caption: 'Ánh hoàng hôn nhuộm vàng khoảnh khắc hai ta nhìn về một hướng.',
        aspectRatio: '3/4',
        sizeHint: 'Portrait 3:4 (1200×1600)',
      },
      {
        id: 'g-6',
        src: '/images/gallery-6.jpg',
        alt: 'Ảnh cưới 06 — Nụ cười rạng rỡ',
        caption: 'Hạnh phúc giản đơn là được cười thật tươi cạnh người mình thương.',
        aspectRatio: '4/3',
        sizeHint: 'Landscape 4:3 (1600×1200)',
      },
      {
        id: 'g-7',
        src: '/images/gallery-7.jpg',
        alt: 'Ảnh cưới 07 — Áo dài truyền thống',
        caption: 'Gìn giữ nét duyên truyền thống trong ngày lễ gia tiên.',
        aspectRatio: '4/5',
        sizeHint: 'Portrait 4:5 (1200×1500)',
      },
      {
        id: 'g-8',
        src: '/images/gallery-8.jpg',
        alt: 'Ảnh cưới 08 — Khúc nhạc chung đôi',
        caption: 'Cùng viết tiếp bản tình ca cho chặng đường phía trước.',
        aspectRatio: '1/1',
        sizeHint: 'Square 1:1 (1200×1200)',
      },
    ] satisfies GalleryPhoto[],
  },

  rsvp: {
    eyebrow: 'R.S.V.P & Guestbook',
    title: 'Xác Nhận Tham Dự & Sổ Lưu Bút',
    subtitle:
      'Vui lòng xác nhận sự hiện diện trước ngày 10/06/2027 để gia đình chúng tôi chuẩn bị đón tiếp chu đáo nhất.',
    quickWishes: [
      'Chúc hai bạn trăm năm hạnh phúc, đầu bạc răng long!',
      'Chúc Trọng Hiền & Thảo Nguyên mãi yêu thương và đồng hành bên nhau nhé!',
      'Happy Wedding! Chúc cặp đôi sớm có tin vui và luôn rạng rỡ hạnh phúc!',
    ],
    initialGuestbookEntries: [
      {
        id: 'seed-1',
        name: 'Anh Minh & Chị Hương',
        attendance: 'attending',
        guestCount: 2,
        message:
          'Chúc mừng ngày hạnh phúc của Trọng Hiền và Thảo Nguyên! Hai anh chị nhất định sẽ có mặt thật sớm để chung vui cùng hai em.',
        createdAt: '2027-05-20T09:15:00+07:00',
      },
      {
        id: 'seed-2',
        name: 'Ngọc Anh (Bạn đại học)',
        attendance: 'attending',
        guestCount: 1,
        message:
          'Cuối cùng cô bạn thân của mình cũng lên xe hoa rồi! Chúc hai bạn trăm năm hạnh phúc, luôn ngọt ngào như ngày đầu nhé!',
        createdAt: '2027-05-21T14:30:00+07:00',
      },
      {
        id: 'seed-3',
        name: 'Hoàng Nam',
        attendance: 'attending',
        guestCount: 2,
        message:
          'Thiệp cưới đẹp quá luôn! Chúc vợ chồng son mãi bình an, viên mãn và sớm đón thiên thần nhỏ.',
        createdAt: '2027-05-22T19:45:00+07:00',
      },
      {
        id: 'seed-4',
        name: 'Chị Thảo Vy (Hà Nội)',
        attendance: 'declined',
        guestCount: 0,
        message:
          'Tiếc quá đợt đó chị đi công tác nước ngoài không bay vào kịp. Gửi ngàn lời chúc phúc đến hai em từ xa nhé!',
        createdAt: '2027-05-23T10:05:00+07:00',
      },
    ] satisfies GuestbookEntry[],
  },

  gift: {
    eyebrow: 'Wedding Gift',
    title: 'Hộp Mừng Cưới',
    subtitle:
      'Sự hiện diện của bạn trong ngày vui là món quà quý giá nhất. Nếu bạn ở xa không thể trực tiếp tham dự, có thể gửi lời chúc phúc tới cô dâu chú rể qua thông tin bên dưới.',
    buttonLabel: 'Mở hộp mừng cưới',
    accounts: [
      {
        id: 'groom-bank',
        sideLabel: 'Mừng Cưới Nhà Trai',
        title: 'Chú Rể Trọng Hiền',
        bankName: 'Vietcombank (VCB)',
        accountNumber: '0071001234567',
        accountHolder: 'TRONG HIEN',
        branch: 'Chi nhánh TP. Hồ Chí Minh',
        qrImage: '/images/qr-groom.svg',
        qrHint: 'QR 1:1 (Khuyến nghị 600×600 PNG)',
      },
      {
        id: 'bride-bank',
        sideLabel: 'Mừng Cưới Nhà Gái',
        title: 'Cô Dâu Thảo Nguyên',
        bankName: 'Techcombank (TCB)',
        accountNumber: '19036888999012',
        accountHolder: 'THAO NGUYEN',
        branch: 'Chi nhánh Sài Gòn',
        qrImage: '/images/qr-bride.svg',
        qrHint: 'QR 1:1 (Khuyến nghị 600×600 PNG)',
      },
    ] satisfies BankAccountInfo[],
  },

  footer: {
    thankYouScript: 'Thank You',
    message:
      'Cảm ơn bạn đã dành thời gian ghé thăm thiệp cưới online và sẻ chia niềm hạnh phúc trọn vẹn cùng gia đình chúng tôi.',
    replayButtonText: 'Xem lại hiệu ứng mở thiệp',
  },
} as const;
