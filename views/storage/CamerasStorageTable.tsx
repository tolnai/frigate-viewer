import {FC} from 'react';
import {DataTable} from '../../components/DataTable';
import {CamerasStorage} from '../../helpers/interfaces';
import {useIntl} from 'react-intl';
import {messages} from './messages';
import {formatBandwidth, formatSize} from '../../helpers/table';

interface ICamerasStorageTableProps {
  camerasStorage: CamerasStorage;
}

export const CamerasStorageTable: FC<ICamerasStorageTableProps> = ({
  camerasStorage,
}) => {
  const intl = useIntl();

  return (
    <DataTable
      columns={[
        intl.formatMessage(messages['camera.header']),
        '%',
        intl.formatMessage(messages['used.header']),
        intl.formatMessage(messages['bandwidth.header']),
      ]}
      rows={Object.entries(camerasStorage).map(([name, storage]) => [
        name,
        `${(storage.usage_percent || 0).toFixed(1)}%`,
        formatSize(storage.usage),
        formatBandwidth(storage.bandwidth),
      ])}
    />
  );
};
