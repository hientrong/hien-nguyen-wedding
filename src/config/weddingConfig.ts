import type {
  BankAccountInfo,
  GalleryPhoto,
  GuestbookEntry,
  LoveStoryItem,
  PersonInfo,
  StoryVideoConfig,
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
    pageTitle: 'Thiệp Mời Cưới - Trọng Hiền & Thảo Nguyên',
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
    coverImage: '/images/hero-gif.gif',
    coverFallbackImage: '/images/hero.jpg',
    coverHint: 'Hero 16:9 (Khuyến nghị 1920×1080 hoặc GIF/MP4 nền động)',
    /**
     * Mốc thời gian đếm ngược chuẩn ISO-8601 (múi giờ Việt Nam +07:00)
     */
    weddingDateIso: '2027-04-17T10:00:00+07:00',
    dateDisplaySolar: 'Thứ 7, 17 . 04 . 2027',
    dateDisplayLunar: 'Nhằm ngày 11 tháng 03 năm Đinh Mùi',
    city: 'Quảng Ngãi',
  },

  heroByEventType: {
    DinhHon: {
      pageTitle: 'Thiệp Mời Lễ Đính Hôn — Trọng Hiền & Thảo Nguyên',
      introEyebrow: 'Thiệp Mời Lễ Đính Hôn',
      introHint: 'Chạm nút để mở thiệp cùng giai điệu lễ đính hôn',
      eyebrow: 'Engagement Ceremony',
      weddingDateIso: '2027-01-16T08:00:00+07:00',
      dateDisplaySolar: 'Thứ 7, 16 . 01 . 2027',
      dateDisplayLunar: 'Nhằm ngày 09 tháng 12 năm Bính Ngọ',
      pastNotice: 'Hôm nay là ngày Lễ Đính Hôn hạnh phúc của chúng mình!',
    },
    ThanhHon: {
      pageTitle: 'Thiệp Mời Cưới — Trọng Hiền & Thảo Nguyên',
      introEyebrow: 'Thiệp Mời Cưới',
      introHint: 'Chạm nút để mở thiệp cùng giai điệu ngày cưới',
      eyebrow: 'We Are Getting Married',
      weddingDateIso: '2027-04-17T10:00:00+07:00',
      dateDisplaySolar: 'Thứ 7, 17 . 04 . 2027',
      dateDisplayLunar: 'Nhằm ngày 11 tháng 03 năm Đinh Mùi',
      pastNotice: 'Hôm nay là ngày chung đôi hạnh phúc!',
    },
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
      bio: 'Cô gái yêu ánh nắng chiều, hoa tươi và những điều nhỏ bé tinh tế - người đã mang lại nụ cười rạng rỡ cho mọi ngày bình thường.',
      photo: '/images/bride.jpg',
      photoHint: 'Portrait 3:4 (Khuyến nghị 900×1200)',
    } satisfies PersonInfo,
  },

  loveStory: {
    eyebrow: 'Our Love Story',
    title: 'Chuyện Tình Của Chúng Mình',
    subtitle: 'Cùng nhau đồng hành qua những chuyến đi, những mùa Tết và biết bao kỷ niệm ngọt ngào dẫn lối về chung một nhà.',
    video: {
      eyebrow: 'Our Wedding Film',
      title: 'Thước Phim Hành Trình',
      subtitle:
        'Những thước phim lưu giữ nụ cười, những chuyến đi và hành trình bên nhau của Trọng Hiền & Thảo Nguyên.',
      durationLabel: '02:28',
      posterImage: 'images/story-poster.webp',
      localVideoSrc: 'video/love-story.mp4',
      youtubeUrl: '',
      fallbackNotice: 'Thước phim kỷ niệm đang được hoàn thiện - mời bạn xem trước album ảnh hành trình bên dưới.',
      fallbackButtonLabel: 'Xem ngay Chương 1 • Khởi đầu',
    } satisfies StoryVideoConfig,
    milestones: [
      {
        id: 'story-1',
        date: 'Khởi đầu',
        title: 'Lần Đầu Gặp Gỡ',
        description:
          'Một chiều mưa nhẹ tại tiệm sách nhỏ giữa lòng Sài Gòn, hai ánh mắt tình cờ chạm nhau bên quầy cà phê và cuộc trò chuyện kéo dài đến tận tối muộn.',
        image: '/images/story-1.jpg',
        imageHint: 'Landscape 4:3 (Khuyến nghị 1200×900)',
      },
      {
        id: 'story-2',
        date: 'Chuyến đi đầu tiên',
        title: 'Chuyến Đi Đà Lạt Đầu Tiên',
        description:
          'Giữa sương sớm đồi thông và tách trà gừng ấm nóng, chúng mình nhận ra bình yên lớn nhất chính là được đồng hành cùng nhau trên mọi chặng đường.',
        image: '/images/story-2.jpg',
        imageHint: 'Landscape 4:3 (Khuyến nghị 1200×900)',
      },
      {
        id: 'story-3',
        date: 'Lời cầu hôn',
        title: 'Lời Cầu Hôn Dưới Ánh Hoàng Hôn',
        description:
          'Trước biển chiều lấp lánh ánh vàng, một chiếc nhẫn nhỏ và câu hỏi “Làm vợ anh nhé?” đã nhận được cái gật đầu rưng rưng hạnh phúc.',
        image: '/images/story-3.jpg',
        imageHint: 'Landscape 4:3 (Khuyến nghị 1200×900)',
      },
      {
        id: 'story-4',
        date: 'Ngày chung đôi',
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
    eyebrowByEventType: {
      DinhHon: 'Engagement Timeline',
      ThanhHon: 'Wedding Timeline',
    },
    title: 'Thời Gian & Địa Điểm',
    subtitle: 'Sự hiện diện của quý khách là niềm vinh hạnh lớn lao cho hai bên gia đình.',
    dressCode: 'Gợi ý trang phục: Kem / Be / Nâu Mocha / Đen thanh lịch',
    events: [
      {
        id: 'le-dinh-hon',
        eventType: 'DinhHon',
        tag: 'Nhà Gái',
        title: 'Lễ Đính Hôn',
        timeDisplay: '08:00 - 10:30',
        dateSolar: 'Thứ 7, 16/01/2027',
        dateLunar: '09/12 năm Bính Ngọ',
        venueName: 'Tư Gia Nhà Gái',
        address: 'Nghĩa Hành New Center, Nghĩa Hành, Quảng Ngãi',
        mapsUrl: 'https://maps.app.goo.gl/6oGFHFRFETjghD4U7',
        startIso: '2027-01-16T08:00:00+07:00',
        endIso: '2027-01-16T10:30:00+07:00',
        isHighlight: true,
      },
      {
        id: 'le-vu-quy',
        eventType: 'ThanhHon',
        tag: 'Nhà Gái',
        title: 'Lễ Vu Quy',
        timeDisplay: '10:00 - 14:00',
        dateSolar: 'Thứ 6, 16/04/2027',
        dateLunar: '10/03 năm Đinh Mùi',
        venueName: 'Tư Gia Nhà Gái',
        address: 'Nghĩa Hành New Center, Nghĩa Hành, Quảng Ngãi',
        mapsUrl: 'https://maps.app.goo.gl/6oGFHFRFETjghD4U7',
        startIso: '2027-04-16T10:00:00+07:00',
        endIso: '2027-04-16T14:00:00+07:00',
        isHighlight: true,
      },
      {
        id: 'le-thanh-hon',
        eventType: 'ThanhHon',
        tag: 'Nhà Trai',
        title: 'Lễ Thành Hôn',
        timeDisplay: '10:00 - 14:00',
        dateSolar: 'Thứ 7, 17/04/2027',
        dateLunar: '11/03 năm Đinh Mùi',
        venueName: 'Tại tư gia',
        address: 'thôn Đại Phúc, Nghĩa Hành, Quảng Ngãi',
        mapsUrl: 'https://maps.app.goo.gl/L6EGC8TnwS38qB237',
        startIso: '2027-04-17T10:00:00+07:00',
        endIso: '2027-04-17T14:00:00+07:00',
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
        alt: 'Ảnh cưới 01 - Nắng sớm Đà Lạt',
        caption: 'Nắng sớm trên đồi thông - khoảnh khắc bình yên trước ngày cưới.',
        aspectRatio: '3/4',
        sizeHint: 'Portrait 3:4 (1200×1600)',
      },
      {
        id: 'g-2',
        src: '/images/gallery-2.jpg',
        alt: 'Ảnh cưới 02 - Tay trong tay',
        caption: 'Nắm tay nhau đi qua những tháng năm dịu êm nhất.',
        aspectRatio: '4/3',
        sizeHint: 'Landscape 4:3 (1600×1200)',
      },
      {
        id: 'g-3',
        src: '/images/gallery-3.jpg',
        alt: 'Ảnh cưới 03 - Góc studio cổ điển',
        caption: 'Nét thanh lịch tối giản trong bộ ảnh studio.',
        aspectRatio: '4/5',
        sizeHint: 'Portrait 4:5 (1200×1500)',
      },
      {
        id: 'g-4',
        src: '/images/gallery-4.jpg',
        alt: 'Ảnh cưới 04 - Nhẫn cưới vàng champagne',
        caption: 'Lời hứa trọn đời khắc ghi trong từng chi tiết nhỏ.',
        aspectRatio: '1/1',
        sizeHint: 'Square 1:1 (1200×1200)',
      },
      {
        id: 'g-5',
        src: '/images/gallery-5.jpg',
        alt: 'Ảnh cưới 05 - Chiều hoàng hôn biển',
        caption: 'Ánh hoàng hôn nhuộm vàng khoảnh khắc hai ta nhìn về một hướng.',
        aspectRatio: '3/4',
        sizeHint: 'Portrait 3:4 (1200×1600)',
      },
      {
        id: 'g-6',
        src: '/images/gallery-6.jpg',
        alt: 'Ảnh cưới 06 - Nụ cười rạng rỡ',
        caption: 'Hạnh phúc giản đơn là được cười thật tươi cạnh người mình thương.',
        aspectRatio: '4/3',
        sizeHint: 'Landscape 4:3 (1600×1200)',
      },
      {
        id: 'g-7',
        src: '/images/gallery-7.jpg',
        alt: 'Ảnh cưới 07 - Áo dài truyền thống',
        caption: 'Gìn giữ nét duyên truyền thống trong ngày lễ gia tiên.',
        aspectRatio: '4/5',
        sizeHint: 'Portrait 4:5 (1200×1500)',
      },
      {
        id: 'g-8',
        src: '/images/gallery-8.jpg',
        alt: 'Ảnh cưới 08 - Khúc nhạc chung đôi',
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
      'Vui lòng xác nhận sự hiện diện để gia đình chúng tôi chuẩn bị đón tiếp chu đáo nhất.',
    quickWishes: [
      'Chúc hai bạn trăm năm hạnh phúc, đầu bạc răng long!',
      'Chúc Trọng Hiền & Thảo Nguyên mãi yêu thương và đồng hành bên nhau nhé!',
      'Happy Wedding! Chúc cặp đôi sớm có tin vui và luôn rạng rỡ hạnh phúc!',
    ],
    quickWishesByEventType: {
      DinhHon: [
        'Chúc mừng Lễ Đính Hôn của Trọng Hiền & Thảo Nguyên! Chúc hai bạn mãi yêu thương và sớm về chung một nhà!',
        'Chúc mừng ngày chung đôi tuyệt đẹp của hai bạn! Cầu chúc tình yêu luôn bền chặt và hạnh phúc vẹn tròn!',
        'Happy Engagement! Chúc Trọng Hiền & Thảo Nguyên khởi đầu chặng đường mới thật rực rỡ và viên mãn!',
      ],
      ThanhHon: [
        'Chúc hai bạn trăm năm hạnh phúc, đầu bạc răng long!',
        'Chúc Trọng Hiền & Thảo Nguyên mãi yêu thương và đồng hành bên nhau nhé!',
        'Happy Wedding! Chúc cặp đôi sớm có tin vui và luôn rạng rỡ hạnh phúc!',
      ],
    },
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
        bankName: 'Techcombank',
        accountNumber: '19038270490016',
        accountHolder: 'NGUYEN TRONG HIEN',
        branch: 'Chi nhánh Đà Nẵng',
        qrImage: '/images/qr-groom.png',
        qrHint: 'QR 1:1 (Khuyến nghị 600×600 PNG)',
      },
      {
        id: 'bride-bank',
        sideLabel: 'Mừng Cưới Nhà Gái',
        title: 'Cô Dâu Thảo Nguyên',
        bankName: 'Viettinbank',
        accountNumber: '19036888999012',
        accountHolder: 'VO THI THAO NGUYEN',
        branch: 'Chi nhánh Quảng Ngãi',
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
