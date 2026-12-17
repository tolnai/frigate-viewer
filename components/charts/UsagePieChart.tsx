import {FC, Fragment} from 'react';
import {StyleSheet, View} from 'react-native';
import Svg, {Circle, Line, Path, Text} from 'react-native-svg';
import {arcPath, pointOnCircle} from './arcs';

const styles = StyleSheet.create({
  wrapper: {
    alignItems: 'center',
  },
});

export interface UsagePieChartData {
  label: string;
  // Percentage
  value: number;
  color: string;
}

interface IUsagePieChartProps {
  chartData: UsagePieChartData[];
  height: number;
}

const WIDTH = 360;
const INNER_RADIUS = 10;
const OUTER_RADIUS = 80;
const LABEL_RADIUS = 108;

// A thick arc between the inner and the outer radius.
const Slice: FC<{start: number; end: number; outer: number; color: string}> = ({
  start,
  end,
  outer,
  color,
}) => (
  <Path
    d={arcPath(start, end, (INNER_RADIUS + outer) / 2)}
    stroke={color}
    strokeWidth={outer - INNER_RADIUS}
    fill="none"
  />
);

export const UsagePieChart: FC<IUsagePieChartProps> = ({chartData, height}) => {
  const angle = (value: number) => (value / 100) * 2 * Math.PI;
  let sum = 0;
  const slices = chartData.map(({label, value, color}) => {
    const start = angle(Math.min(sum, 100));
    sum += value;
    const end = angle(Math.min(sum, 100));
    return {label, color, start, end, middle: (start + end) / 2};
  });

  return (
    <View style={styles.wrapper}>
      <Svg
        width="100%"
        height={height}
        viewBox={`${-WIDTH / 2} ${-height / 2} ${WIDTH} ${height}`}>
        {sum < 100 && (
          <Slice
            start={angle(sum)}
            end={2 * Math.PI}
            outer={OUTER_RADIUS}
            color="#ddd"
          />
        )}
        {slices.map(({label, color, start, end, middle}) => {
          const from = pointOnCircle(middle, OUTER_RADIUS);
          const to = pointOnCircle(middle, LABEL_RADIUS);
          const right = to.x >= 0;
          return (
            <Fragment key={label}>
              {end > start && (
                <Slice
                  start={start}
                  end={end}
                  outer={OUTER_RADIUS * 1.1}
                  color={color}
                />
              )}
              <Line
                x1={from.x}
                y1={from.y}
                x2={to.x}
                y2={to.y}
                stroke={color}
              />
              <Circle cx={to.x} cy={to.y} r={3} fill={color} />
              <Text
                x={to.x + (right ? 8 : -8)}
                y={to.y + 4}
                fontSize={12}
                fill={color}
                textAnchor={right ? 'start' : 'end'}>
                {label}
              </Text>
            </Fragment>
          );
        })}
      </Svg>
    </View>
  );
};
