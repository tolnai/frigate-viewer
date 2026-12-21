/**
 * Frigate plays the recordings of a time window one after the other, so the parts of the window
 * without a recording are left out of the video. The timeline converts the time of the player
 * to the time of the window (seconds from its start) and back.
 */

export interface IRecording {
  start_time: number;
  end_time: number;
}

interface IPiece {
  // Window time.
  start: number;
  end: number;
  // Player time at the start of the piece.
  playerStart: number;
}

export interface ITimeline {
  pieces: IPiece[];
  // Player time before the first piece. Frigate starts the video at the keyframe before the
  // start of the window, its length is known from the length of the video only.
  lead: number;
  // Length of the window.
  duration: number;
}

// Clips shorter than this are left out by Frigate.
const MIN_CLIP = 0.1;
// A longer difference to the length of the video is not the lead of a keyframe.
const MAX_LEAD = 15;

export const buildTimeline = (
  recordings: IRecording[],
  windowStart: number,
  windowEnd: number,
): ITimeline => {
  const pieces: IPiece[] = [];
  let playerTime = 0;
  [...recordings]
    .sort((a, b) => a.start_time - b.start_time)
    .forEach(({start_time, end_time}) => {
      const start = Math.max(start_time, windowStart) - windowStart;
      const end = Math.min(end_time, windowEnd) - windowStart;
      if (end - start < MIN_CLIP) {
        return;
      }
      pieces.push({start, end, playerStart: playerTime});
      playerTime += end - start;
    });
  return {pieces, lead: 0, duration: windowEnd - windowStart};
};

const playedLength = ({pieces}: ITimeline) => {
  const last = pieces[pieces.length - 1];
  return last ? last.playerStart + last.end - last.start : 0;
};

/** Sets the lead from the length of the video, as the player reports it. */
export const withVideoLength = (
  timeline: ITimeline,
  videoLength: number,
): ITimeline => {
  const lead = videoLength - playedLength(timeline);
  return {
    ...timeline,
    lead: lead > 0 && lead < MAX_LEAD ? lead : 0,
  };
};

export const toWindowTime = (timeline: ITimeline, playerTime: number) => {
  const {pieces, lead} = timeline;
  const time = playerTime - lead;
  if (pieces.length === 0) {
    return Math.max(0, time);
  }
  if (time <= 0) {
    return pieces[0].start;
  }
  const piece =
    [...pieces].reverse().find(({playerStart}) => playerStart <= time) ??
    pieces[0];
  return Math.min(piece.start + time - piece.playerStart, piece.end);
};

/** Player time of the window time. In a part without recording, the next recording is played. */
export const toPlayerTime = (timeline: ITimeline, windowTime: number) => {
  const {pieces, lead} = timeline;
  if (pieces.length === 0) {
    return windowTime + lead;
  }
  const piece = pieces.find(({end}) => end > windowTime);
  if (!piece) {
    return playedLength(timeline) + lead;
  }
  return lead + piece.playerStart + Math.max(0, windowTime - piece.start);
};

/** Parts of the window without recording, at least `minLength` long. */
export const timelineGaps = (
  {pieces, duration}: ITimeline,
  minLength: number,
) => {
  const gaps: {start: number; end: number}[] = [];
  let previous = 0;
  pieces.forEach(({start, end}) => {
    if (start - previous >= minLength) {
      gaps.push({start: previous, end: start});
    }
    previous = Math.max(previous, end);
  });
  if (duration - previous >= minLength) {
    gaps.push({start: previous, end: duration});
  }
  return gaps;
};
