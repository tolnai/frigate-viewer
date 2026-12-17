import React, {FC} from 'react';
import {Text} from 'react-native';
import Svg, {Path} from 'react-native-svg';
import lucide from './lucide.json';

// Icons of the Frigate web UI that are not in the Lucide font.
// video, compact-disc: Font Awesome Free (CC BY 4.0); video-library, home: Material Icons (Apache 2.0)
const svgIcons: Record<string, {viewBox: string; path: string}> = {
  video: {
    viewBox: '0 0 576 512',
    path: 'M336.2 64H47.8C21.4 64 0 85.4 0 111.8v288.4C0 426.6 21.4 448 47.8 448h288.4c26.4 0 47.8-21.4 47.8-47.8V111.8c0-26.4-21.4-47.8-47.8-47.8zm189.4 37.7L416 177.3v157.4l109.6 75.5c21.2 14.6 50.4-.3 50.4-25.8V127.5c0-25.4-29.1-40.4-50.4-25.8z',
  },
  'video-library': {
    viewBox: '0 0 24 24',
    path: 'M4 6H2v14c0 1.1.9 2 2 2h14v-2H4zm16-4H8c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2m-8 12.5v-9l6 4.5z',
  },
  'compact-disc': {
    viewBox: '0 0 496 512',
    path: 'M248 8C111 8 0 119 0 256s111 248 248 248 248-111 248-248S385 8 248 8zM88 256H56c0-105.9 86.1-192 192-192v32c-88.2 0-160 71.8-160 160zm160 96c-53 0-96-43-96-96s43-96 96-96 96 43 96 96-43 96-96 96zm0-128c-17.7 0-32 14.3-32 32s14.3 32 32 32 32-14.3 32-32-14.3-32-32-32z',
  },
  home: {
    viewBox: '0 0 24 24',
    path: 'M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z',
  },
};

const codepoints: Record<string, number> = lucide;

interface IIconProps {
  // One of the icons above, or the name of a Lucide icon.
  name: string;
  size: number;
  color: string;
}

export const Icon: FC<IIconProps> = ({name, size, color}) => {
  const svg = svgIcons[name];
  return svg ? (
    <Svg width={size} height={size} viewBox={svg.viewBox}>
      <Path d={svg.path} fill={color} />
    </Svg>
  ) : (
    <Text
      allowFontScaling={false}
      style={{
        width: size,
        fontFamily: 'lucide',
        fontSize: size,
        lineHeight: size,
        textAlign: 'center',
        color,
      }}>
      {String.fromCodePoint(codepoints[name] ?? codepoints['layout-grid'])}
    </Text>
  );
};
