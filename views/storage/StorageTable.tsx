import {FC} from 'react';
import {DataTable} from '../../components/DataTable';
import {StorageInfo, StorageShortPlace} from '../../helpers/interfaces';
import {useIntl} from 'react-intl';
import {messages} from './messages';
import {formatSize} from '../../helpers/table';

interface IStorageTableProps {
  storage: Record<StorageShortPlace, StorageInfo>;
}

export const StorageTable: FC<IStorageTableProps> = ({storage}) => {
  const intl = useIntl();
  const row = (label: string, {used, total}: StorageInfo) => [
    label,
    formatSize(used),
    formatSize(total),
  ];

  return (
    <DataTable
      columns={[
        intl.formatMessage(messages['location.header']),
        intl.formatMessage(messages['used.header']),
        intl.formatMessage(messages['total.header']),
      ]}
      rows={[
        row(
          intl.formatMessage(messages['location.recordings']),
          storage.recordings,
        ),
        row(intl.formatMessage(messages['location.cache']), storage.cache),
        row(intl.formatMessage(messages['location.shm']), storage.shm),
      ]}
    />
  );
};
