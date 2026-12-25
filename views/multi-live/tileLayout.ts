/**
 * Number of columns for the cameras of the multi view that shows the videos the biggest.
 * The videos keep their ratio in the tiles.
 */
export const tileColumns = (
  count: number,
  width: number,
  height: number,
  ratio = 16 / 9,
) => {
  let best = 1;
  let bestWidth = 0;
  for (let columns = 1; columns <= Math.max(count, 1); columns++) {
    const rows = Math.ceil(count / columns);
    const videoWidth = Math.min(width / columns, (height / rows) * ratio);
    if (videoWidth > bestWidth) {
      best = columns;
      bestWidth = videoWidth;
    }
  }
  return best;
};
