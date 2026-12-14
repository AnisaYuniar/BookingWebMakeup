// One continuous writing stroke, following the slant of the Newsreader italic N.
// The endpoints extend beyond the viewport so the brush enters and leaves its edges.
export function nichaNStrokePath(width: number, height: number) {
  // Keep the letter's proportions instead of stretching it into a viewport-wide zigzag.
  const letterWidth = Math.min(width * 0.76, height * 0.92);
  const letterHeight = letterWidth / 0.95;
  const left = (width - letterWidth) / 2;
  const top = (height - letterHeight) / 2;
  const bottom = top + letterHeight;
  const slant = letterWidth * 0.12;
  const slope = slant / letterHeight;
  const entryY = height * 1.08;
  const exitY = -height * 0.08;
  return `M ${left - (entryY - bottom) * slope} ${entryY} L ${left + slant} ${top} L ${left + letterWidth - slant} ${bottom} L ${left + letterWidth + (top - exitY) * slope} ${exitY}`;
}

export const NICHA_N_PATH = nichaNStrokePath(1440, 900);
