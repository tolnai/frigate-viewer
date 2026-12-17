import {FC} from 'react';
import {DataTable} from '../../components/DataTable';
import {formatPercent} from '../../helpers/table';
import {useIntl} from 'react-intl';
import {messages} from './messages';

export interface DetectorRow {
  name: string;
  inferenceSpeed: number;
  cpu?: number;
  mem?: number;
}

interface IDetectorseTableProps {
  detectors: DetectorRow[];
}

export const DetectorsTable: FC<IDetectorseTableProps> = ({detectors}) => {
  const intl = useIntl();
  const showUsage = detectors.some(detector => detector.cpu);

  return (
    <DataTable
      columns={[
        intl.formatMessage(messages['detectors.detector.header']),
        intl.formatMessage(messages['detectors.inference_speed.header']),
        ...(showUsage
          ? [
              intl.formatMessage(messages['detectors.cpu_usage.header']),
              intl.formatMessage(messages['detectors.mem_usage.header']),
            ]
          : []),
      ]}
      rows={detectors.map(({name, inferenceSpeed, cpu, mem}) => [
        name,
        `${inferenceSpeed}`,
        ...(showUsage ? [formatPercent(cpu), formatPercent(mem)] : []),
      ])}
    />
  );
};
