export type TimelineItemKind = 'main' | 'transition';

export interface TimelineItem {
  id: string;
  kind: TimelineItemKind;
  clipNumber: number;
  fromClip?: string;
  toClip?: string;
  src: string;
  width: number;
  height: number;
  sourceFps: number;
  sourceFrameCount: number;
  durationSec: number;
  containerDurationSec: number;
  fromFrame: number;
  durationInFrames: number;
  startSec: number;
  endSec: number;
}

export interface TimelineManifest {
  generatedAt: string;
  fps: number;
  width: number;
  height: number;
  clipCount: number;
  transitionCount: number;
  totalItemCount: number;
  introDurationSec: number;
  introDurationFrames: number;
  outroDurationSec: number;
  outroDurationFrames: number;
  clipsDurationSec: number;
  totalDurationSec: number;
  totalDurationInFrames: number;
  items: TimelineItem[];
}
