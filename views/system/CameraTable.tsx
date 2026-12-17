import {FC} from 'react';
import {DataTable} from '../../components/DataTable';
import {formatPercent} from '../../helpers/table';
import {useIntl} from 'react-intl';
import {messages} from './messages';

interface CameraProcessInfo {
  fps?: number;
  fps_skipped?: number;
  cpu?: number;
  mem?: number;
}

export interface CameraInfo {
  ffmpeg: CameraProcessInfo;
  capture: CameraProcessInfo;
  detect: CameraProcessInfo;
}

interface ICameraTableProps {
  cameraInfo: CameraInfo;
}

export const CameraTable: FC<ICameraTableProps> = ({cameraInfo}) => {
  const intl = useIntl();
  const {ffmpeg, capture, detect} = cameraInfo;
  const showUsage = [ffmpeg, capture, detect].some(process => process.cpu);

  const row = (
    label: string,
    {fps, cpu, mem}: CameraProcessInfo,
    skipped = '',
  ) => [
    label,
    `${fps}${skipped}`,
    ...(showUsage ? [formatPercent(cpu), formatPercent(mem)] : []),
  ];

  return (
    <DataTable
      columns={[
        intl.formatMessage(messages['cameraInfo.process.header']),
        intl.formatMessage(messages['cameraInfo.fps.header']),
        ...(showUsage
          ? [
              intl.formatMessage(messages['cameraInfo.cpu_usage.header']),
              intl.formatMessage(messages['cameraInfo.mem_usage.header']),
            ]
          : []),
      ]}
      rows={[
        row(intl.formatMessage(messages['cameraInfo.process.ffmpeg']), ffmpeg),
        row(
          intl.formatMessage(messages['cameraInfo.process.capture']),
          capture,
        ),
        row(
          intl.formatMessage(messages['cameraInfo.process.detect']),
          detect,
          ` /${detect.fps_skipped}`,
        ),
      ]}
    />
  );
};
