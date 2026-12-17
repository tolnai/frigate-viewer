/** Name of the Lucide icon from the Frigate config, for example `LuCircleX2` -> `circle-x-2`. */
export const lucideName = (icon: string) =>
  icon
    .replace(/^Lu/, '')
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .replace(/([A-Z])([A-Z][a-z])/g, '$1-$2')
    .replace(/([a-zA-Z])(\d)/g, '$1-$2')
    .toLowerCase();
