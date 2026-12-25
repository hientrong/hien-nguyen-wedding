export type IntroStage =
  | 'INPUT'
  | 'VERIFYING'
  | 'RIPPLE'
  | 'GREETING'
  | 'INVITATION';

export type AccessGateStatus = 'LOADING' | 'VALID' | 'INVALID';

export type AttendanceStatus = 'attending' | 'declined';

export type GuestSide = 'NhaTrai' | 'NhaGai' | '';

export interface VerifiedGuest {
  code: string;
  name: string;
  side: GuestSide;
  status: AttendanceStatus | '';
  guests: number;
  wish: string;
}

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

export interface WeddingEvent {
  id: string;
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
