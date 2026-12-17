import React, {FC} from 'react';
import {StyleSheet, Text, View} from 'react-native';
import {useStyles} from '../helpers/colors';

interface IDataTableProps {
  // Header of each column. The first one is for the names of the rows.
  columns: string[];
  // Cells of each row, starting with the name.
  rows: string[][];
}

export const DataTable: FC<IDataTableProps> = ({columns, rows}) => {
  const styles = useStyles(({theme}) => ({
    table: {
      borderTopWidth: StyleSheet.hairlineWidth,
      borderLeftWidth: StyleSheet.hairlineWidth,
      borderColor: theme.border,
    },
    row: {
      flexDirection: 'row',
    },
    cell: {
      flex: 1,
      padding: 4,
      borderRightWidth: StyleSheet.hairlineWidth,
      borderBottomWidth: StyleSheet.hairlineWidth,
      borderColor: theme.border,
      color: theme.tableText,
      backgroundColor: theme.tableCellBg,
      textAlign: 'right',
    },
    name: {
      flex: 2,
      textAlign: 'left',
      backgroundColor: theme.tableRowHeaderBg,
    },
    header: {
      fontWeight: '600',
      textAlign: 'center',
      backgroundColor: theme.tableColumnHeaderBg,
    },
    nameHeader: {
      flex: 2,
      textAlign: 'left',
    },
  }));

  return (
    <View style={styles.table}>
      <View style={styles.row}>
        {columns.map((column, i) => (
          <Text
            key={i}
            style={[styles.cell, styles.header, i === 0 && styles.nameHeader]}>
            {column}
          </Text>
        ))}
      </View>
      {rows.map(([name, ...cells]) => (
        <View key={name} style={styles.row}>
          <Text style={[styles.cell, styles.name]}>{name}</Text>
          {cells.map((cell, i) => (
            <Text key={i} style={styles.cell}>
              {cell}
            </Text>
          ))}
        </View>
      ))}
    </View>
  );
};
