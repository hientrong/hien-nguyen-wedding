export type IntroStage =
  | 'INPUT'
  | 'VERIFYING'
  | 'RIPPLE'
  | 'GREETING'
  | 'INVITATION';

export type AccessGateStatus = 'LOADING' | 'VALID' | 'INVALID';

export type AttendanceStatus = 'attending' | 'declined';

export type GuestSide = 'NhaTrai' | 'NhaGai' | '';

export type EventType = 'DinhHon' | 'ThanhHon';

export interface VerifiedGuest {
  code: string;
  name: string;
  side: GuestSide;
  eventType: EventType;
  status: AttendanceStatus | '';
  guests: number;
  wish: string;
}

export type GuestInfo = VerifiedGuest;

export interface WishItem {
  name: string;
  wish: string;
  updatedAt: string;
}

export interface PersonInfo {
  roleLabel: string;
  fullName: string;
  shortName: string;
  familyLabel: string;
  fatherName: string;
  motherName: string;
  familyAddress: string;
  bio: string;
  photo: string;
  photoHint: string;
}

export interface LoveStoryItem {
  id: string;
  date: string;
  title: string;
  description: string;
  image: string;
  imageHint: string;
}

export interface StoryVideoConfig {
  eyebrow: string;
  title: string;
  subtitle: string;
  durationLabel: string;
  posterImage: string;
  /** Đường dẫn video cục bộ trong public/ (VD: '/video/love-story.mp4') */
  localVideoSrc: string;
  /** Link YouTube Unlisted (ưu tiên nếu điền, hỗ trợ youtu.be / watch?v= / embed) */
  youtubeUrl: string;
  fallbackNotice: string;
  fallbackButtonLabel: string;
}

export interface StoryPhoto {
  id: string;
  src: string;
  thumb: string;
  width: number;
  height: number;
  caption: string;
}

export interface StoryMilestone {
  id: string;
  chapterId: string;
  title: string;
  subtitle: string;
  location: string;
  photoCount: number;
  coverThumbs: string[];
  photos: StoryPhoto[];
}

export interface StoryChapter {
  id: string;
  tabLabel: string;
  title: string;
  subtitle: string;
  photoCount: number;
  milestoneCount: number;
}

export interface StoryGalleryData {
  generatedAt: string;
  totalPhotos: number;
  chapters: StoryChapter[];
  milestones: StoryMilestone[];
}

export interface WeddingEvent {
  id: string;
  eventType: EventType;
  tag: string;
  title: string;
  timeDisplay: string;
  dateSolar: string;
  dateLunar: string;
  venueName: string;
  address: string;
  mapsUrl: string;
  startIso: string;
  endIso: string;
  description?: string;
  isHighlight?: boolean;
}

export interface GalleryPhoto {
  id: string;
  src: string;
  alt: string;
  caption?: string;
  aspectRatio: '3/4' | '4/3' | '1/1' | '4/5';
  sizeHint: string;
}

export interface BankAccountInfo {
  id: string;
  sideLabel: string;
  title: string;
  bankName: string;
  accountNumber: string;
  accountHolder: string;
  branch?: string;
  qrImage: string;
  qrHint: string;
}

export interface GuestbookEntry {
  id: string;
  name: string;
  attendance: AttendanceStatus;
  guestCount: number;
  message: string;
  createdAt: string;
}

export interface ToastMessage {
  id: string;
  text: string;
  variant?: 'default' | 'success' | 'info';
}
