#!/usr/bin/env node
/**
 * Tự động cắt nhạc nền từ `public/audio/story-bgm.mp3` khớp đúng tổng thời lượng timeline,
 * áp dụng fade-in 3.0s đầu và fade-out 4.0s cuối (`afade`), xuất ra `video-studio/out/bgm-cut.mp3`
 * (giữ nguyên file gốc `public/audio/story-bgm.mp3`).
 *
 * Biến môi trường cấu hình tùy chọn:
 *   BGM_START_SEC=14        (mặc định 14 giây = 00:00:14)
 *   BGM_END_SEC=<số giây>   (tùy chọn; nếu bỏ trống sẽ lấy đúng = BGM_START_SEC + timelineDurationSec)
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

function readTimelineDurationSec() {
  if (fs.existsSync(MANIFEST_PATH)) {
    try {
      const data = JSON.parse(fs.readFileSync(MANIFEST_PATH, 'utf8'));
      const dur = Number(data.totalDurationSec);
      if (Number.isFinite(dur) && dur > 0) {
        return { durationSec: dur, source: 'timelineManifest.json' };
      }
    } catch {
      // fallback bên dưới
    }
  }
  return { durationSec: DEFAULT_TIMELINE_SEC, source: 'default (148s)' };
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
  const { durationSec: timelineDurationSec, source: durationSource } = readTimelineDurationSec();
  const sourceAudio = probeMediaFile(INPUT_MP3, bins);
  const sourceDurationSec = sourceAudio.audioDurationSec || sourceAudio.containerDurationSec;

  let targetDurationSec = timelineDurationSec;
  if (BGM_END_SEC_RAW !== undefined && BGM_END_SEC_RAW !== '') {
    const endSec = Number(BGM_END_SEC_RAW);
    if (!Number.isFinite(endSec) || endSec <= BGM_START_SEC) {
      throw new Error(
        `BGM_END_SEC (${BGM_END_SEC_RAW}) phải lớn hơn BGM_START_SEC (${BGM_START_SEC}).`
      );
    }
    targetDurationSec = endSec - BGM_START_SEC;
  }

  const availableAfterStart = Math.max(0, sourceDurationSec - BGM_START_SEC);
  if (availableAfterStart <= 1) {
    throw new Error(
      `Điểm bắt đầu BGM_START_SEC=${BGM_START_SEC}s vượt quá thời lượng file nhạc gốc (${sourceDurationSec.toFixed(2)}s).`
    );
  }

  let effectiveDurationSec = targetDurationSec;
  if (effectiveDurationSec > availableAfterStart) {
    console.warn(
      `[audio] WARN: Đoạn cắt cần ${effectiveDurationSec.toFixed(2)}s nhưng file nhạc còn ${availableAfterStart.toFixed(2)}s từ mốc ${formatTimecode(BGM_START_SEC)}. Tự động giới hạn theo độ dài khả dụng.`
    );
    effectiveDurationSec = availableAfterStart;
  }

  const fadeInSec = Math.min(Math.max(0, BGM_FADE_IN_SEC), effectiveDurationSec / 3);
  const fadeOutSec = Math.min(Math.max(0, BGM_FADE_OUT_SEC), effectiveDurationSec / 3);
  const fadeOutStartSec = Math.max(0, effectiveDurationSec - fadeOutSec);

  const audioFilters = [];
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
    `[audio] Timeline target : ${timelineDurationSec.toFixed(2)}s (từ ${durationSource})`
  );
  console.log(
    `[audio] Cut range       : ${formatTimecode(BGM_START_SEC)} -> ${formatTimecode(BGM_START_SEC + effectiveDurationSec)} (${effectiveDurationSec.toFixed(2)}s)`
  );
  console.log(
    `[audio] Fade envelope   : fade-in ${fadeInSec.toFixed(1)}s | fade-out ${fadeOutSec.toFixed(1)}s (bắt đầu từ ${fadeOutStartSec.toFixed(2)}s)`
  );

  // Đặt `-ss` sau `-i` để cắt chính xác từng sample trên MP3 và dùng `-vn` bỏ ảnh bìa nhúng (mjpeg)
  const ffmpegArgs = [
    '-y',
    '-hide_banner',
    '-loglevel',
    'error',
    '-i',
    INPUT_MP3,
    '-ss',
    BGM_START_SEC.toFixed(3),
    '-t',
    effectiveDurationSec.toFixed(3),
    '-vn',
    '-map',
    '0:a:0',
    ...(audioFilters.length > 0 ? ['-af', audioFilters.join(',')] : []),
    '-ar',
    '48000',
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

  console.log(
    `[audio] DONE: Đã xuất ${path.relative(PROJECT_ROOT, OUTPUT_MP3).replace(/\\/g, '/')} ` +
      `(${outInfo.audioDurationSec.toFixed(2)}s | ${outMb} MB) — file gốc story-bgm.mp3 được giữ nguyên.`
  );
}

try {
  main();
} catch (err) {
  console.error(`\n[audio] ERROR:\n${err instanceof Error ? err.message : String(err)}`);
  process.exit(1);
}
