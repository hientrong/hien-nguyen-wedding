#!/usr/bin/env node
/**
 * Tự động cắt nhạc nền từ `public/audio/story-bgm.mp3` khớp 100% tổng thời lượng
 * thực tế của toàn bộ video cuối cùng (Intro + toàn bộ 19 clip trong timelineManifest.json + Outro),
 * áp dụng fade-in 3.0s đầu và fade-out 4.0s đúng 4 giây cuối cùng (`afade`),
 * xuất ra `video-studio/out/bgm-cut.mp3` (giữ nguyên file gốc `public/audio/story-bgm.mp3`).
 *
 * Biến môi trường cấu hình tùy chọn:
 *   BGM_START_SEC=14        (mặc định 14 giây = 00:00:14)
 *   BGM_END_SEC=<số giây>   (tùy chọn; nếu bỏ trống sẽ lấy đúng = BGM_START_SEC + totalDurationSec)
 *   BGM_FADE_IN_SEC=3.0     (mặc định 3.0 giây)
 *   BGM_FADE_OUT_SEC=4.0    (mặc định 4.0 giây)
 *   BGM_INPUT=<đường dẫn>   (mặc định ../public/audio/story-bgm.mp3)
 *   BGM_OUTPUT=<đường dẫn>  (mặc định ./out/bgm-cut.mp3)
 */

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import {
  PROJECT_ROOT,
  STUDIO_ROOT,
  formatTimecode,
  probeMediaFile,
  resolveMediaBinaries,
} from './ffmpeg-utils.mjs';

const DEFAULT_TIMELINE_SEC = 148.0;
const OUTPUT_SAMPLE_RATE = 48000;
/** Đệm rất nhỏ (50ms) sau điểm kết thúc fade-out để tránh làm tròn frame MP3 bị hụt 1 frame cuối */
const MP3_TAIL_PADDING_SEC = 0.05;

const BGM_START_SEC = Number(process.env.BGM_START_SEC ?? 14);
const BGM_END_SEC_RAW = process.env.BGM_END_SEC;
const BGM_FADE_IN_SEC = Number(process.env.BGM_FADE_IN_SEC ?? 3.0);
const BGM_FADE_OUT_SEC = Number(process.env.BGM_FADE_OUT_SEC ?? 4.0);

const INPUT_MP3 = process.env.BGM_INPUT
  ? path.resolve(STUDIO_ROOT, process.env.BGM_INPUT)
  : path.join(PROJECT_ROOT, 'public', 'audio', 'story-bgm.mp3');

const OUTPUT_MP3 = process.env.BGM_OUTPUT
  ? path.resolve(STUDIO_ROOT, process.env.BGM_OUTPUT)
  : path.join(STUDIO_ROOT, 'out', 'bgm-cut.mp3');

const MANIFEST_PATH = path.join(STUDIO_ROOT, 'src', 'data', 'timelineManifest.json');

/**
 * Tính chính xác 100% tổng thời lượng thực tế (`totalDurationSec`) từ `timelineManifest.json`:
 *   Intro + toàn bộ các clip trong `items` (19 clip) + Outro.
 */
function readExactTimelineDuration() {
  if (fs.existsSync(MANIFEST_PATH)) {
    try {
      const data = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'));
      const fps = Number(data.fps) > 0 ? Number(data.fps) : 30;
      const introFrames = Math.max(0, Number(data.introDurationFrames ?? 0));
      const outroFrames = Math.max(0, Number(data.outroDurationFrames ?? 0));
      const items = Array.isArray(data.items) ? data.items : [];
      const clipsFrames = items.reduce(
        (sum, item) => sum + Math.max(0, Number(item.durationInFrames ?? 0)),
        0
      );

      const summedFrames = introFrames + clipsFrames + outroFrames;
      const manifestFrames = Math.max(0, Number(data.totalDurationInFrames ?? 0));
      const totalFrames = Math.max(summedFrames, manifestFrames);

      if (totalFrames > 0) {
        const exactSec = totalFrames / fps;
        return {
          durationSec: exactSec,
          totalFrames,
          fps,
          introFrames,
          clipsFrames,
          outroFrames,
          itemCount: items.length,
          source: 'timelineManifest.json',
        };
      }

      const fallbackSec = Number(data.totalDurationSec);
      if (Number.isFinite(fallbackSec) && fallbackSec > 0) {
        return {
          durationSec: fallbackSec,
          totalFrames: Math.round(fallbackSec * fps),
          fps,
          introFrames,
          clipsFrames,
          outroFrames,
          itemCount: items.length,
          source: 'timelineManifest.json (totalDurationSec)',
        };
      }
    } catch {
      // fallback bên dưới
    }
  }

  return {
    durationSec: DEFAULT_TIMELINE_SEC,
    totalFrames: Math.round(DEFAULT_TIMELINE_SEC * 30),
    fps: 30,
    introFrames: 0,
    clipsFrames: Math.round(DEFAULT_TIMELINE_SEC * 30),
    outroFrames: 0,
    itemCount: 0,
    source: `default (${DEFAULT_TIMELINE_SEC}s)`,
  };
}

function main() {
  if (!Number.isFinite(BGM_START_SEC) || BGM_START_SEC < 0) {
    throw new Error(`BGM_START_SEC không hợp lệ: ${process.env.BGM_START_SEC}`);
  }
  if (!fs.existsSync(INPUT_MP3)) {
    throw new Error(
      `Không tìm thấy file nhạc gốc tại: ${path.relative(PROJECT_ROOT, INPUT_MP3)}\n` +
        'Hãy đặt file MP3 gốc tại `public/audio/story-bgm.mp3` rồi chạy lại `npm run audio`.'
    );
  }

  const bins = resolveMediaBinaries({ requireFilter: 'afade' });
  const timeline = readExactTimelineDuration();
  const sourceAudio = probeMediaFile(INPUT_MP3, bins);
  const sourceDurationSec = sourceAudio.audioDurationSec || sourceAudio.containerDurationSec;

  if (!Number.isFinite(sourceDurationSec) || sourceDurationSec <= 1) {
    throw new Error(
      `Không đọc được thời lượng hợp lệ từ file nhạc gốc: ${path.relative(PROJECT_ROOT, INPUT_MP3)}`
    );
  }

  let totalDurationSec = timeline.durationSec;
  if (BGM_END_SEC_RAW !== undefined && BGM_END_SEC_RAW !== '') {
    const endSec = Number(BGM_END_SEC_RAW);
    if (!Number.isFinite(endSec) || endSec <= BGM_START_SEC) {
      throw new Error(
        `BGM_END_SEC (${BGM_END_SEC_RAW}) phải lớn hơn BGM_START_SEC (${BGM_START_SEC}).`
      );
    }
    totalDurationSec = endSec - BGM_START_SEC;
  }

  const paddedTrimSec = totalDurationSec + MP3_TAIL_PADDING_SEC;
  let effectiveStartSec = BGM_START_SEC;
  let useLoop = false;
  let strategyLabel = `Cắt trực tiếp từ ${formatTimecode(BGM_START_SEC)}`;

  if (sourceDurationSec >= BGM_START_SEC + paddedTrimSec) {
    effectiveStartSec = BGM_START_SEC;
  } else if (sourceDurationSec >= paddedTrimSec) {
    // File nhạc gốc ngắn hơn (14s + totalDurationSec) nhưng vẫn đủ tổng thời lượng video:
    // Tự động lùi điểm bắt đầu về 00:00:00 để không bao giờ bị hụt tiếng ở đoạn cuối.
    effectiveStartSec = 0;
    strategyLabel = `Lùi điểm bắt đầu về 00:00:00 (nhạc gốc ${sourceDurationSec.toFixed(2)}s < ${(BGM_START_SEC + totalDurationSec).toFixed(2)}s)`;
    console.warn(`[audio] WARN: ${strategyLabel}`);
  } else {
    // File nhạc gốc ngắn hơn cả tổng thời lượng video -> bắt đầu từ 0 và dùng `aloop` nối mượt
    effectiveStartSec = 0;
    useLoop = true;
    strategyLabel = `Bắt đầu từ 00:00:00 + aloop nối mượt (nhạc gốc ${sourceDurationSec.toFixed(2)}s < video ${totalDurationSec.toFixed(2)}s)`;
    console.warn(`[audio] WARN: ${strategyLabel}`);
  }

  const fadeInSec = Math.min(Math.max(0, BGM_FADE_IN_SEC), totalDurationSec / 3);
  const fadeOutSec = Math.min(Math.max(0, BGM_FADE_OUT_SEC), totalDurationSec / 3);
  const fadeOutStartSec = Math.max(0, totalDurationSec - fadeOutSec);

  /**
   * QUAN TRỌNG:
   * Luôn thực hiện `atrim` + `asetpts=PTS-STARTPTS` BÊN TRONG `-af` TRƯỚC `afade`
   * (tuyệt đối KHÔNG dùng `-ss` sau `-i` chung với `afade`), để timestamp mà `afade`
   * nhìn thấy luôn bắt đầu chính xác tại `0.000s` và kết thúc đúng tại `totalDurationSec`.
   */
  const audioFilters = [`aresample=${OUTPUT_SAMPLE_RATE}`];

  if (useLoop) {
    const loopSizeSamples = Math.max(
      OUTPUT_SAMPLE_RATE,
      Math.ceil((sourceDurationSec + 1) * OUTPUT_SAMPLE_RATE)
    );
    audioFilters.push(`aloop=loop=-1:size=${loopSizeSamples}`);
    audioFilters.push(`atrim=start=0:duration=${paddedTrimSec.toFixed(3)}`);
  } else {
    audioFilters.push(
      `atrim=start=${effectiveStartSec.toFixed(3)}:duration=${paddedTrimSec.toFixed(3)}`
    );
  }

  audioFilters.push('asetpts=PTS-STARTPTS');

  if (fadeInSec > 0) {
    audioFilters.push(`afade=t=in:st=0:d=${fadeInSec.toFixed(3)}:curve=qsin`);
  }
  if (fadeOutSec > 0) {
    audioFilters.push(
      `afade=t=out:st=${fadeOutStartSec.toFixed(3)}:d=${fadeOutSec.toFixed(3)}:curve=qsin`
    );
  }

  fs.mkdirSync(path.dirname(OUTPUT_MP3), { recursive: true });

  console.log(`[audio] FFmpeg backend  : ${bins.source}`);
  console.log(
    `[audio] Source BGM      : ${path.relative(PROJECT_ROOT, INPUT_MP3).replace(/\\/g, '/')} (${formatTimecode(sourceDurationSec)})`
  );
  console.log(
    `[audio] Timeline exact  : Intro (${timeline.introFrames}f) + ${timeline.itemCount} clips (${timeline.clipsFrames}f) + Outro (${timeline.outroFrames}f) = ${timeline.totalFrames}f @ ${timeline.fps}fps = ${totalDurationSec.toFixed(3)}s (${timeline.source})`
  );
  console.log(`[audio] Strategy        : ${strategyLabel}`);
  console.log(
    `[audio] Output range    : ${formatTimecode(effectiveStartSec)} -> +${totalDurationSec.toFixed(3)}s`
  );
  console.log(
    `[audio] Fade envelope   : fade-in ${fadeInSec.toFixed(1)}s (0.00s..${fadeInSec.toFixed(2)}s) | fade-out ${fadeOutSec.toFixed(1)}s (${fadeOutStartSec.toFixed(2)}s..${totalDurationSec.toFixed(2)}s)`
  );

  const ffmpegArgs = [
    '-y',
    '-hide_banner',
    '-loglevel',
    'error',
    '-i',
    INPUT_MP3,
    '-vn',
    '-map',
    '0:a:0',
    '-af',
    audioFilters.join(','),
    '-t',
    paddedTrimSec.toFixed(3),
    '-ar',
    String(OUTPUT_SAMPLE_RATE),
    '-ac',
    '2',
    '-c:a',
    'libmp3lame',
    '-b:a',
    '256k',
    OUTPUT_MP3,
  ];

  const run = spawnSync(bins.ffmpegPath, ffmpegArgs, {
    encoding: 'utf8',
    windowsHide: true,
  });

  if (run.status !== 0) {
    throw new Error(`FFmpeg cắt nhạc thất bại (exit ${run.status}):\n${run.stderr || '(no stderr)'}`);
  }

  const outInfo = probeMediaFile(OUTPUT_MP3, bins);
  const outBytes = fs.statSync(OUTPUT_MP3).size;
  const outMb = (outBytes / (1024 * 1024)).toFixed(2);

  if (outInfo.audioDurationSec + 0.1 < totalDurationSec) {
    throw new Error(
      `File nhạc xuất ra (${outInfo.audioDurationSec.toFixed(2)}s) ngắn hơn thời lượng video (${totalDurationSec.toFixed(2)}s)!`
    );
  }

  console.log(
    `[audio] DONE: Đã xuất ${path.relative(PROJECT_ROOT, OUTPUT_MP3).replace(/\\/g, '/')} ` +
      `(${outInfo.audioDurationSec.toFixed(2)}s | ${outMb} MB) - khớp đủ 100% thời lượng video, file gốc story-bgm.mp3 được giữ nguyên.`
  );
}

try {
  main();
} catch (err) {
  console.error(`\n[audio] ERROR:\n${err instanceof Error ? err.message : String(err)}`);
  process.exit(1);
}
