import {FC} from 'react';
import {useIntl} from 'react-intl';
import {Text, View} from 'react-native';
import {getColor} from '../../helpers/charts';
import {useStyles} from '../../helpers/colors';
import {CameraInfo} from './CameraTable';
import {messages} from './messages';

const processes = ['ffmpeg', 'capture', 'detect'] as const;

interface ICameraInfoChartProps {
  cameraInfos: Record<string, CameraInfo>;
}

/** CPU usage of the processes of each camera. */
export const CameraInfoChart: FC<ICameraInfoChartProps> = ({cameraInfos}) => {
  const styles = useStyles(({theme}) => ({
    camera: {
      flexDirection: 'row',
      alignItems: 'center',
      marginVertical: 2,
    },
    name: {
      width: 90,
      color: theme.text,
      fontSize: 10,
    },
    bars: {
      flex: 1,
      borderLeftWidth: 1,
      borderColor: theme.border,
    },
    bar: {
      height: 4,
      marginVertical: 1,
    },
    title: {
      color: theme.text,
      fontSize: 10,
      textAlign: 'center',
      fontWeight: '600',
    },
  }));
  const intl = useIntl();

  return (
    <View>
      {Object.entries(cameraInfos).map(([name, info]) => (
        <View key={name} style={styles.camera}>
          <Text style={styles.name} numberOfLines={1}>
            {name}
          </Text>
          <View style={styles.bars}>
            {processes.map((process, i) => (
              <View
                key={process}
                style={[
                  styles.bar,
                  {
                    width: `${Math.min(info[process].cpu || 0, 100)}%`,
                    backgroundColor: getColor(i),
                  },
                ]}
              />
            ))}
          </View>
        </View>
      ))}
      <Text style={styles.title}>
        {intl.formatMessage(messages['cameraInfoChart.usage'])}
      </Text>
    </View>
  );
};
