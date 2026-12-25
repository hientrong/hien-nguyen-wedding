import { Config } from '@remotion/cli/config';

/**
 * Remotion Configuration — Trọng Hiền & Thảo Nguyên Love Story
 *
 * - publicDir trỏ về `../public` để truy cập trực tiếp 19 clip gốc trong `public/video/story/`
 * - KHÔNG ép bitrate / KHÔNG giới hạn dung lượng < 20MB (giữ chất lượng cao `--crf=20`)
 * - Composition mặc định: `LoveStory` (1280×720, 30fps) và tùy chọn `LoveStory1080p` (1920×1080, 30fps)
 */
Config.setPublicDir('../public');
Config.setVideoImageFormat('jpeg');
Config.setJpegQuality(95);
Config.setOverwriteOutput(true);
Config.setCodec('h264');
Config.setPixelFormat('yuv420p');
Config.setCrf(20);
