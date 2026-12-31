import React from 'react';
import { Composition } from 'remotion';
import { LoveStoryComposition } from './compositions/LoveStoryComposition';
import rawManifest from './data/timelineManifest.json';
import type { TimelineManifest } from './types/timeline';

const manifest = rawManifest as TimelineManifest;

export const RemotionRoot: React.FC = () => {
  const fps = manifest.fps || 30;
  const durationInFrames = manifest.totalDurationInFrames || 148 * fps;
  const nativeWidth = manifest.width || 1280;
  const nativeHeight = manifest.height || 720;

  return (
    <>
      {/* Composition mặc định 1280×720 (khớp chuẩn độ phân giải gốc 19 clip, 30fps) */}
      <Composition
        id="LoveStory"
        component={LoveStoryComposition}
        durationInFrames={durationInFrames}
        fps={fps}
        width={nativeWidth}
        height={nativeHeight}
      />

      {/* Composition tùy chọn Full HD 1920×1080 (30fps) */}
      <Composition
        id="LoveStory1080p"
        component={LoveStoryComposition}
        durationInFrames={durationInFrames}
        fps={fps}
        width={1920}
        height={1080}
      />
    </>
  );
};
