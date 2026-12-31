import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
export const STUDIO_ROOT = path.resolve(__dirname, '..');
export const PROJECT_ROOT = path.resolve(STUDIO_ROOT, '..');

function findOnPath(binName) {
  const cmd = process.platform === 'win32' ? 'where.exe' : 'which';
  const res = spawnSync(cmd, [binName], { encoding: 'utf8', windowsHide: true });
  if (res.status === 0 && res.stdout) {
    const firstLine = res.stdout
      .split(/\r?\n/)
      .map((s) => s.trim())
      .find((s) => s.length > 0 && fs.existsSync(s));
    if (firstLine) return firstLine;
  }
  return null;
}

function findWinGetFfmpeg() {
  if (process.platform !== 'win32' || !process.env.LOCALAPPDATA) return null;
  const wingetDir = path.join(process.env.LOCALAPPDATA, 'Microsoft', 'WinGet');

  const linkFfmpeg = path.join(wingetDir, 'Links', 'ffmpeg.exe');
  if (fs.existsSync(linkFfmpeg)) {
    const linkFfprobe = path.join(wingetDir, 'Links', 'ffprobe.exe');
    return {
      ffmpegPath: linkFfmpeg,
      ffprobePath: fs.existsSync(linkFfprobe) ? linkFfprobe : null,
      source: 'winget Links',
    };
  }

  const packagesDir = path.join(wingetDir, 'Packages');
  if (!fs.existsSync(packagesDir)) return null;

  for (const pkg of fs.readdirSync(packagesDir, { withFileTypes: true })) {
    if (!pkg.isDirectory() || !pkg.name.toLowerCase().includes('ffmpeg')) continue;
    const pkgPath = path.join(packagesDir, pkg.name);
    for (const sub of fs.readdirSync(pkgPath, { withFileTypes: true })) {
      if (!sub.isDirectory()) continue;
      const binDir = path.join(pkgPath, sub.name, 'bin');
      const ffmpegPath = path.join(binDir, 'ffmpeg.exe');
      if (fs.existsSync(ffmpegPath)) {
        const ffprobePath = path.join(binDir, 'ffprobe.exe');
        return {
          ffmpegPath,
          ffprobePath: fs.existsSync(ffprobePath) ? ffprobePath : null,
          source: `winget (${pkg.name})`,
        };
      }
    }
  }
  return null;
}

function findRemotionCompositorBins() {
  const remotionScopeDir = path.join(STUDIO_ROOT, 'node_modules', '@remotion');
  if (!fs.existsSync(remotionScopeDir)) return null;

  const entries = fs.readdirSync(remotionScopeDir, { withFileTypes: true });
  const ext = process.platform === 'win32' ? '.exe' : '';

  for (const entry of entries) {
    if (!entry.isDirectory() || !entry.name.startsWith('compositor-')) continue;
    const dir = path.join(remotionScopeDir, entry.name);
    const ffmpegPath = path.join(dir, `ffmpeg${ext}`);
    const ffprobePath = path.join(dir, `ffprobe${ext}`);
    if (fs.existsSync(ffmpegPath)) {
      return {
        ffmpegPath,
        ffprobePath: fs.existsSync(ffprobePath) ? ffprobePath : null,
        source: `remotion-compositor (${entry.name})`,
      };
    }
  }
  return null;
}

function findImageioFfmpeg() {
  for (const py of ['python', 'py']) {
    const res = spawnSync(
      py,
      ['-c', 'import imageio_ffmpeg; print(imageio_ffmpeg.get_ffmpeg_exe())'],
      { encoding: 'utf8', windowsHide: true }
    );
    if (res.status === 0 && res.stdout) {
      const candidate = res.stdout.trim().split(/\r?\n/).pop()?.trim();
      if (candidate && fs.existsSync(candidate)) {
        return {
          ffmpegPath: candidate,
          ffprobePath: null,
          source: 'imageio-ffmpeg',
        };
      }
    }
  }
  return null;
}

function ffmpegSupportsFilter(ffmpegPath, filterName) {
  if (!filterName) return true;
  const res = spawnSync(ffmpegPath, ['-hide_banner', '-h', `filter=${filterName}`], {
    encoding: 'utf8',
    windowsHide: true,
  });
  const combined = `${res.stdout || ''}\n${res.stderr || ''}`;
  return res.status === 0 && !combined.includes('Unknown filter');
}

/**
 * Tìm `ffmpeg` & `ffprobe` theo thứ tự ưu tiên:
 * 1. Biến môi trường `FFMPEG_PATH` / `FFPROBE_PATH`
 * 2. `ffmpeg` có sẵn trên hệ thống (PATH)
 * 3. `imageio-ffmpeg` (full FFmpeg build có đủ filter `afade`, `libmp3lame`)
 * 4. Binary đi kèm `@remotion/compositor-*` (rất phù hợp cho `ffprobe` / decode cơ bản)
 *
 * @param {{ requireFilter?: string }} [options]
 */
export function resolveMediaBinaries(options = {}) {
  const { requireFilter } = options;
  const candidates = [];

  if (process.env.FFMPEG_PATH && fs.existsSync(process.env.FFMPEG_PATH)) {
    const ffprobeFromEnv =
      process.env.FFPROBE_PATH && fs.existsSync(process.env.FFPROBE_PATH)
        ? process.env.FFPROBE_PATH
        : findOnPath('ffprobe');
    candidates.push({
      ffmpegPath: process.env.FFMPEG_PATH,
      ffprobePath: ffprobeFromEnv,
      source: 'env (FFMPEG_PATH)',
    });
  }

  const systemFfmpeg = findOnPath('ffmpeg');
  if (systemFfmpeg) {
    candidates.push({
      ffmpegPath: systemFfmpeg,
      ffprobePath: findOnPath('ffprobe'),
      source: 'system PATH',
    });
  }

  const wingetBins = findWinGetFfmpeg();
  if (wingetBins) {
    candidates.push(wingetBins);
  }

  const remotionBins = findRemotionCompositorBins();
  const imageioBins = findImageioFfmpeg();

  // Nếu cần filter nâng cao (như `afade`), ưu tiên bản đầy đủ (imageio-ffmpeg) trước compositor rút gọn;
  // nếu chỉ cần probe metadata, ưu tiên compositor vì có sẵn `ffprobe` đi kèm.
  if (requireFilter) {
    if (imageioBins) {
      candidates.push({
        ...imageioBins,
        ffprobePath: imageioBins.ffprobePath ?? remotionBins?.ffprobePath ?? null,
      });
    }
    if (remotionBins) candidates.push(remotionBins);
  } else {
    if (remotionBins) candidates.push(remotionBins);
    if (imageioBins) candidates.push(imageioBins);
  }

  for (const candidate of candidates) {
    if (ffmpegSupportsFilter(candidate.ffmpegPath, requireFilter)) {
      return candidate;
    }
  }

  const filterNote = requireFilter
    ? ` (yêu cầu hỗ trợ filter \`${requireFilter}\`)`
    : '';

  const installGuide = [
    `Không tìm thấy bản FFmpeg đầy đủ${filterNote} trên máy để xử lý âm thanh / video.`,
    '',
    'Cách cài đặt FFmpeg chuẩn trên Windows:',
    '  • Cách 1 (Khuyến nghị - WinGet):  winget install Gyan.FFmpeg',
    '  • Cách 2 (Tải bản build sẵn):     https://www.gyan.dev/ffmpeg/builds/',
    '  • Trang chủ FFmpeg:               https://ffmpeg.org/download.html',
    '  • Hoặc cài nhanh qua Python:      python -m pip install imageio-ffmpeg',
    '',
    'Sau khi cài xong, mở lại PowerShell (hoặc đặt biến môi trường FFMPEG_PATH) rồi chạy lại lệnh.',
  ].join('\n');

  throw new Error(installGuide);
}

function parseFraction(raw) {
  if (!raw || typeof raw !== 'string') return 0;
  const parts = raw.split('/');
  if (parts.length === 2) {
    const num = Number(parts[0]);
    const den = Number(parts[1]);
    if (Number.isFinite(num) && Number.isFinite(den) && den > 0) {
      return num / den;
    }
    return 0;
  }
  const val = Number(raw);
  return Number.isFinite(val) ? val : 0;
}

function parseHms(hms) {
  const m = /^(\d+):(\d+):(\d+(?:\.\d+)?)$/.exec(hms.trim());
  if (!m) return 0;
  return Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]);
}

/**
 * Đọc chính xác thời lượng video stream (không bị phình bởi AAC audio padding),
 * FPS, độ phân giải và tổng số frame.
 */
export function probeMediaFile(filePath, bins) {
  if (!fs.existsSync(filePath)) {
    throw new Error(`Không tìm thấy file media: ${filePath}`);
  }

  if (bins.ffprobePath) {
    const rawJson = execFileSync(
      bins.ffprobePath,
      [
        '-v',
        'error',
        '-show_entries',
        'stream=index,codec_type,codec_name,width,height,r_frame_rate,avg_frame_rate,nb_frames,duration',
        '-show_entries',
        'format=duration',
        '-of',
        'json',
        filePath,
      ],
      { encoding: 'utf8', windowsHide: true }
    );
    const parsed = JSON.parse(rawJson);
    const streams = parsed.streams ?? [];
    const videoStream = streams.find(
      (s) => s.codec_type === 'video' && s.codec_name !== 'mjpeg'
    );
    const audioStream = streams.find((s) => s.codec_type === 'audio');
    const containerDurationSec = Number(parsed.format?.duration ?? 0);

    let width = 0;
    let height = 0;
    let fps = 0;
    let nbFrames = 0;
    let videoDurationSec = 0;
    let codec = null;

    if (videoStream) {
      width = Number(videoStream.width ?? 0);
      height = Number(videoStream.height ?? 0);
      fps =
        parseFraction(videoStream.avg_frame_rate) ||
        parseFraction(videoStream.r_frame_rate);
      nbFrames = Number(videoStream.nb_frames ?? 0);
      codec = videoStream.codec_name ?? null;

      if (nbFrames > 0 && fps > 0) {
        videoDurationSec = nbFrames / fps;
      } else if (videoStream.duration) {
        videoDurationSec = Number(videoStream.duration);
      } else {
        videoDurationSec = containerDurationSec;
      }
    }

    const audioDurationSec = audioStream?.duration
      ? Number(audioStream.duration)
      : containerDurationSec;

    return {
      width,
      height,
      fps: Number(fps.toFixed(4)),
      nbFrames,
      videoDurationSec: Number(videoDurationSec.toFixed(4)),
      audioDurationSec: Number(audioDurationSec.toFixed(4)),
      containerDurationSec: Number(containerDurationSec.toFixed(4)),
      codec,
      hasAudio: Boolean(audioStream),
    };
  }

  // Fallback bằng ffmpeg stderr nếu không có ffprobe
  const res = spawnSync(bins.ffmpegPath, ['-hide_banner', '-i', filePath], {
    encoding: 'utf8',
    windowsHide: true,
  });
  const stderr = res.stderr || '';
  const durMatch = /Duration:\s*(\d+:\d+:\d+(?:\.\d+)?)/.exec(stderr);
  const containerDurationSec = durMatch ? parseHms(durMatch[1]) : 0;

  const videoLineMatch = /Stream #0:\d+[^\n]*Video:\s*([^\n]+)/.exec(stderr);
  const hasAudio = /Stream #0:\d+[^\n]*Audio:/.test(stderr);

  let width = 0;
  let height = 0;
  let fps = 0;
  let nbFrames = 0;
  let videoDurationSec = containerDurationSec;
  let codec = null;

  if (videoLineMatch && !videoLineMatch[1].includes('attached pic')) {
    const line = videoLineMatch[1];
    const codecMatch = /^([a-zA-Z0-9_]+)/.exec(line.trim());
    codec = codecMatch ? codecMatch[1] : null;
    const resMatch = /,\s*(\d{2,5})x(\d{2,5})(?:\s|\[|,|$)/.exec(line);
    if (resMatch) {
      width = Number(resMatch[1]);
      height = Number(resMatch[2]);
    }
    const fpsMatch = /,\s*(\d+(?:\.\d+)?)\s*fps/.exec(line);
    const tbrMatch = /,\s*(\d+(?:\.\d+)?)\s*tbr/.exec(line);
    fps = fpsMatch ? Number(fpsMatch[1]) : tbrMatch ? Number(tbrMatch[1]) : 0;

    // Đếm chính xác số frame video bằng null muxer để tránh lệch do audio padding
    const countRes = spawnSync(
      bins.ffmpegPath,
      ['-hide_banner', '-i', filePath, '-map', '0:v:0', '-f', 'null', '-'],
      { encoding: 'utf8', windowsHide: true }
    );
    const frameMatches = [...(countRes.stderr || '').matchAll(/frame=\s*(\d+)/g)];
    if (frameMatches.length > 0) {
      nbFrames = Number(frameMatches[frameMatches.length - 1][1]);
      if (nbFrames > 0 && fps > 0) {
        videoDurationSec = nbFrames / fps;
      }
    }
  }

  return {
    width,
    height,
    fps: Number(fps.toFixed(4)),
    nbFrames,
    videoDurationSec: Number(videoDurationSec.toFixed(4)),
    audioDurationSec: Number(containerDurationSec.toFixed(4)),
    containerDurationSec: Number(containerDurationSec.toFixed(4)),
    codec,
    hasAudio,
  };
}

export function formatTimecode(seconds) {
  const safe = Math.max(0, Number(seconds) || 0);
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = (safe % 60).toFixed(2).padStart(5, '0');
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${secs}`;
}
