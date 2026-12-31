#!/usr/bin/env node
/**
 * Quét thời lượng thực tế của 19 clip (10 clip chính + 9 clip chuyển cảnh)
 * theo đúng thứ tự xen kẽ:
 *   clip-01 -> trans-01-02 -> clip-02 -> ... -> trans-09-10 -> clip-10
 * và ghi manifest vào `video-studio/src/data/timelineManifest.json`.
 *
 * Biến môi trường tùy chọn:
 *   TIMELINE_FPS=30   (mặc định 30fps)
 *   INTRO_SEC=0       (thời lượng card mở đầu riêng nếu muốn thêm, mặc định 0)
 *   OUTRO_SEC=0       (thời lượng card kết thúc riêng nếu muốn thêm, mặc định 0)
 */

import fs from 'node:fs';
import path from 'node:path';
import {
  PROJECT_ROOT,
  STUDIO_ROOT,
  formatTimecode,
  probeMediaFile,
  resolveMediaBinaries,
} from './ffmpeg-utils.mjs';

const TIMELINE_FPS = Number(process.env.TIMELINE_FPS ?? 30);
const INTRO_SEC = Math.max(0, Number(process.env.INTRO_SEC ?? 0));
const OUTRO_SEC = Math.max(0, Number(process.env.OUTRO_SEC ?? 0));

const PUBLIC_DIR = path.join(PROJECT_ROOT, 'public');
const STORY_DIR = path.join(PUBLIC_DIR, 'video', 'story');
const TRANSITIONS_DIR = path.join(STORY_DIR, 'transitions');
const MANIFEST_PATH = path.join(STUDIO_ROOT, 'src', 'data', 'timelineManifest.json');

function buildExpectedSequence() {
  const items = [];
  for (let i = 1; i <= 10; i += 1) {
    const num = String(i).padStart(2, '0');
    items.push({
      id: `clip-${num}`,
      kind: 'main',
      clipNumber: i,
      relPublicPath: `video/story/clip-${num}.mp4`,
      absPath: path.join(STORY_DIR, `clip-${num}.mp4`),
    });

    if (i < 10) {
      const nextNum = String(i + 1).padStart(2, '0');
      items.push({
        id: `trans-${num}-${nextNum}`,
        kind: 'transition',
        clipNumber: i,
        fromClip: `clip-${num}`,
        toClip: `clip-${nextNum}`,
        relPublicPath: `video/story/transitions/trans-${num}-${nextNum}.mp4`,
        absPath: path.join(TRANSITIONS_DIR, `trans-${num}-${nextNum}.mp4`),
      });
    }
  }
  return items;
}

function main() {
  const bins = resolveMediaBinaries();
  console.log(`[probe] FFmpeg backend : ${bins.source}`);
  console.log(`[probe] FFmpeg binary  : ${bins.ffmpegPath}`);
  if (bins.ffprobePath) {
    console.log(`[probe] FFprobe binary : ${bins.ffprobePath}`);
  }
  console.log(`[probe] Timeline FPS   : ${TIMELINE_FPS}`);
  console.log('-'.repeat(78));

  const sequence = buildExpectedSequence();
  const missing = sequence.filter((item) => !fs.existsSync(item.absPath));
  if (missing.length > 0) {
    console.error('[probe] Thiếu các file video sau:');
    for (const m of missing) {
      console.error(`  - ${path.relative(PROJECT_ROOT, m.absPath)}`);
    }
    process.exit(1);
  }

  const introDurationFrames = Math.round(INTRO_SEC * TIMELINE_FPS);
  const outroDurationFrames = Math.round(OUTRO_SEC * TIMELINE_FPS);

  let cursorFrame = introDurationFrames;
  let clipsTotalSec = 0;
  const probedItems = [];

  for (const item of sequence) {
    const info = probeMediaFile(item.absPath, bins);
    const durationSec = info.videoDurationSec || info.containerDurationSec;
    if (!Number.isFinite(durationSec) || durationSec <= 0) {
      throw new Error(`Không đọc được thời lượng hợp lệ của ${item.id}`);
    }

    const durationInFrames = Math.max(1, Math.round(durationSec * TIMELINE_FPS));
    const startSec = cursorFrame / TIMELINE_FPS;
    const endSec = (cursorFrame + durationInFrames) / TIMELINE_FPS;

    probedItems.push({
      id: item.id,
      kind: item.kind,
      clipNumber: item.clipNumber,
      ...(item.fromClip ? { fromClip: item.fromClip, toClip: item.toClip } : {}),
      src: item.relPublicPath,
      width: info.width || 1280,
      height: info.height || 720,
      sourceFps: info.fps || 24,
      sourceFrameCount: info.nbFrames,
      durationSec: Number(durationSec.toFixed(4)),
      containerDurationSec: info.containerDurationSec,
      fromFrame: cursorFrame,
      durationInFrames,
      startSec: Number(startSec.toFixed(3)),
      endSec: Number(endSec.toFixed(3)),
    });

    const tag = item.kind === 'main' ? 'MAIN ' : 'TRANS';
    console.log(
      `  [${tag}] ${item.id.padEnd(13)} | ${info.width}x${info.height} @ ${String(info.fps).padStart(5)}fps | ` +
        `${durationSec.toFixed(2).padStart(5)}s (${String(durationInFrames).padStart(3)}f) | ` +
        `${formatTimecode(startSec)} -> ${formatTimecode(endSec)}`
    );

    cursorFrame += durationInFrames;
    clipsTotalSec += durationSec;
  }

  const totalDurationInFrames = cursorFrame + outroDurationFrames;
  const totalDurationSec = Number((totalDurationInFrames / TIMELINE_FPS).toFixed(3));

  const manifest = {
    generatedAt: new Date().toISOString(),
    fps: TIMELINE_FPS,
    width: probedItems[0]?.width || 1280,
    height: probedItems[0]?.height || 720,
    clipCount: probedItems.filter((x) => x.kind === 'main').length,
    transitionCount: probedItems.filter((x) => x.kind === 'transition').length,
    totalItemCount: probedItems.length,
    introDurationSec: INTRO_SEC,
    introDurationFrames,
    outroDurationSec: OUTRO_SEC,
    outroDurationFrames,
    clipsDurationSec: Number(clipsTotalSec.toFixed(3)),
    totalDurationSec,
    totalDurationInFrames,
    items: probedItems,
  };

  fs.mkdirSync(path.dirname(MANIFEST_PATH), { recursive: true });
  fs.writeFileSync(MANIFEST_PATH, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');

  console.log('-'.repeat(78));
  console.log(
    `[probe] DONE: ${manifest.totalItemCount} clips (${manifest.clipCount} main + ${manifest.transitionCount} trans)`
  );
  console.log(
    `[probe] Tổng thời lượng timeline: ${totalDurationSec.toFixed(2)}s (${formatTimecode(totalDurationSec)}) = ${totalDurationInFrames} frames @ ${TIMELINE_FPS}fps`
  );
  console.log(
    `[probe] Đã lưu manifest: ${path.relative(PROJECT_ROOT, MANIFEST_PATH).replace(/\\/g, '/')}`
  );
}

try {
  main();
} catch (err) {
  console.error(`\n[probe] ERROR:\n${err instanceof Error ? err.message : String(err)}`);
  process.exit(1);
}
