export function getRandomColor({
  rmin = 50,
  rmax = 200,
  gmin = 50,
  gmax = 200,
  bmin = 50,
  bmax = 200,
  a = 1,
} = {}) {
  return `rgba(${randint(rmin, rmax)}, ${randint(gmin, gmax)}, ${randint(bmin, bmax)}, ${a})`;
}

export function randint(min, max) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

export function mapSongColorToLowerTint(currentSong, offset = 0, opacity = 1) {
  return currentSong
    ? `rgb(${currentSong?.color
        .split(",")
        .map((c) => (parseInt(c) - 75) + offset)
        .concat(opacity)
        .join(",")})`
    : `rgba(0, 0, 0, ${opacity})`;
}

export function getTextColor(rgb) {
  const THRESHOLD_SUM_ALL = 250
  const THRESHOLD_SUM_TWO = 75

  const LIGHT_COLOR = "white"
  const DARK_COLOR = "black"

  const [r, g, b] = rgb;

  if (r + g + b < THRESHOLD_SUM_ALL) {
    return LIGHT_COLOR
  }

  if (r + g < THRESHOLD_SUM_TWO || r + b < THRESHOLD_SUM_TWO || g + b < THRESHOLD_SUM_TWO) {
    return LIGHT_COLOR
  }

  return DARK_COLOR
}