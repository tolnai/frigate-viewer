import {FC, Fragment} from 'react';
import {Text, View} from 'react-native';
import Svg, {Path} from 'react-native-svg';
import {useStyles} from '../../helpers/colors';
import {arcPath} from './arcs';

export interface ProgressChartData {
  label: string;
  value: number;
  color: string;
}

interface IProgressChartProps {
  chartData: ProgressChartData[];
  height: number;
}

// Half of the angle covered by the circles.
const ANGLE = 0.8 * Math.PI;
const STROKE = 5;
const GAP = 12;

const percent = (value: number) => `${Math.floor(value * 100)}%`;

export const ProgressChart: FC<IProgressChartProps> = ({chartData, height}) => {
  const styles = useStyles(({theme}) => ({
    wrapper: {
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
    },
    circles: {
      position: 'absolute',
    },
    legend: {
      flexDirection: 'row',
      justifyContent: 'center',
      alignItems: 'center',
      marginVertical: 2,
    },
    legendMarker: {
      width: 12,
      height: 12,
      borderRadius: 4,
      marginRight: 4,
    },
    legendLabel: {
      color: theme.text,
      fontSize: 12,
      fontWeight: '600',
    },
    legendValue: {
      color: theme.text,
      marginLeft: 2,
      fontSize: 12,
    },
  }));

  const radius = (index: number) => height / 2 - STROKE - GAP * index;

  return (
    <View style={[styles.wrapper, {height}]}>
      <Svg
        style={styles.circles}
        width={height}
        height={height}
        viewBox={`${-height / 2} ${-height / 2} ${height} ${height}`}>
        {chartData.map(({label, value, color}, index) => (
          <Fragment key={label}>
            <Path
              d={arcPath(-ANGLE, ANGLE, radius(index))}
              stroke="#ececec"
              strokeWidth={STROKE}
              strokeLinecap="round"
              fill="none"
            />
            {value > 0 && (
              <Path
                d={arcPath(
                  -ANGLE,
                  -ANGLE + 2 * ANGLE * Math.min(value, 1),
                  radius(index),
                )}
                stroke={color}
                strokeWidth={STROKE}
                strokeLinecap="round"
                fill="none"
              />
            )}
          </Fragment>
        ))}
      </Svg>
      <View>
        {chartData.map((point, i) => (
          <View style={styles.legend} key={i}>
            <View
              style={[
                styles.legendMarker,
                {backgroundColor: point.color},
              ]}></View>
            <Text style={styles.legendLabel}>{point.label}:</Text>
            <Text style={styles.legendValue}>{percent(point.value)}</Text>
          </View>
        ))}
      </View>
    </View>
  );
};
