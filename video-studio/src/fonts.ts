import { loadFont as loadBeVietnamPro } from '@remotion/google-fonts/BeVietnamPro';
import { loadFont as loadGreatVibes } from '@remotion/google-fonts/GreatVibes';
import { loadFont as loadPlayfairDisplay } from '@remotion/google-fonts/PlayfairDisplay';

const greatVibes = loadGreatVibes('normal', {
  weights: ['400'],
  subsets: ['latin', 'vietnamese'],
});

const playfairDisplay = loadPlayfairDisplay('normal', {
  weights: ['400', '500', '600', '700'],
  subsets: ['latin', 'vietnamese'],
});

const beVietnamPro = loadBeVietnamPro('normal', {
  weights: ['300', '400', '500', '600'],
  subsets: ['latin', 'vietnamese'],
});

export const FONT_FAMILIES = {
  script: `${greatVibes.fontFamily}, cursive`,
  serif: `${playfairDisplay.fontFamily}, Georgia, serif`,
  sans: `${beVietnamPro.fontFamily}, system-ui, sans-serif`,
} as const;
