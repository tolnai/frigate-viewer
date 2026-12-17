import {FC} from 'react';
import {DataTable} from '../../components/DataTable';
import {formatPercent} from '../../helpers/table';
import {useIntl} from 'react-intl';
import {messages} from './messages';

export interface GpuRow {
  name: string;
  gpu: number;
  mem: number;
}

interface IGpusTableProps {
  gpus: GpuRow[];
}

export const GpusTable: FC<IGpusTableProps> = ({gpus}) => {
  const intl = useIntl();

  return (
    <DataTable
      columns={[
        intl.formatMessage(messages['gpus.name.header']),
        intl.formatMessage(messages['gpus.gpu_usage.header']),
        intl.formatMessage(messages['gpus.memory.header']),
      ]}
      rows={gpus.map(({name, gpu, mem}) => [
        name,
        formatPercent(gpu),
        formatPercent(mem),
      ])}
    />
  );
};
