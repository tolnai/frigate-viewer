// Response of /api/<camera>/recordings/summary, latest first.
export interface IRecordingsDay {
  day: string; // yyyy-MM-dd
  hours: {
    hour: string; // 00-23
    events?: number;
    objects?: number;
    motion?: number;
  }[];
}

// Start of a recorded hour in seconds. Days and hours are in the time zone of the phone.
export const hourStart = (day: string, hour: string) => {
  const [year, month, date] = day.split('-').map(Number);
  return new Date(year, month - 1, date, Number(hour)).getTime() / 1000;
};

export const dayOf = (time: number) => {
  const date = new Date(time * 1000);
  const pad = (value: number) => `${value}`.padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate(),
  )}`;
};
