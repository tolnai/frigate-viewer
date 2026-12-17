import {IconOutline} from '@ant-design/icons-react-native';
import React, {FC, useMemo, useState} from 'react';
import {useIntl} from 'react-intl';
import {Text, TouchableOpacity, View} from 'react-native';
import {SortableList} from 'react-native-ui-lib';
import {Navigation, NavigationFunctionComponent} from 'react-native-navigation';
import {Input} from '../../components/forms/Input';
import {Label} from '../../components/forms/Label';
import {ModalTopBar, ModalTopBarIcon} from '../../components/ModalTopBar';
import {Segments} from '../../components/Segments';
import {useStyles, useTheme} from '../../helpers/colors';
import {
  removeCamerasView,
  saveCamerasView,
  setActiveCamerasView,
} from '../../store/settings';
import {useAppDispatch} from '../../store/store';
import {isCustomView, newCustomViewId} from './camerasViews';
import {messages} from './messages';
import {useCamerasViews} from './useCamerasViews';

const ROW_HEIGHT = 56;

interface ICameraRowProps {
  cameraName: string;
}

// Reads the store itself, because SortableList must not get new data while it is used.
const CameraRow: FC<ICameraRowProps> = ({cameraName}) => {
  const styles = useStyles(({theme}) => ({
    row: {
      height: ROW_HEIGHT,
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 16,
      borderBottomWidth: 1,
      borderColor: theme.highlighted,
      backgroundColor: theme.background,
    },
    name: {
      flex: 1,
      marginLeft: 16,
      fontSize: 16,
      color: theme.text,
    },
    hidden: {
      color: theme.disabled,
    },
    button: {
      width: ROW_HEIGHT,
      height: ROW_HEIGHT,
      alignItems: 'center',
      justifyContent: 'center',
    },
  }));
  const theme = useTheme();
  const intl = useIntl();
  const dispatch = useAppDispatch();
  const {activeView} = useCamerasViews();
  const visible = activeView.visible.includes(cameraName);

  const toggle = () => {
    const hidden = activeView.cameras.filter(
      camera =>
        (camera === cameraName) !== !activeView.visible.includes(camera),
    );
    dispatch(
      saveCamerasView({id: activeView.id, order: activeView.cameras, hidden}),
    );
  };

  return (
    <View style={styles.row}>
      <IconOutline name="menu" color={theme.disabled} size={20} />
      <Text style={[styles.name, !visible && styles.hidden]}>{cameraName}</Text>
      <TouchableOpacity
        style={styles.button}
        accessibilityLabel={intl.formatMessage(
          messages[visible ? 'view.hide' : 'view.show'],
        )}
        onPress={toggle}>
        <IconOutline
          name={visible ? 'eye' : 'eye-invisible'}
          color={visible ? theme.text : theme.disabled}
          size={24}
        />
      </TouchableOpacity>
    </View>
  );
};

/** Edits the active view of the camera list. Changes are saved immediately. */
export const CamerasViewEditor: NavigationFunctionComponent = ({
  componentId,
}) => {
  const styles = useStyles(({theme}) => ({
    wrapper: {
      flex: 1,
      backgroundColor: theme.background,
    },
    form: {
      paddingHorizontal: 16,
    },
    hint: {
      marginBottom: 8,
      color: theme.text,
      fontSize: 12,
    },
    list: {
      flex: 1,
    },
  }));
  const intl = useIntl();
  const dispatch = useAppDispatch();
  const {activeView} = useCamerasViews();
  const {id, name, numColumns} = activeView;
  const custom = isCustomView(id);
  const [customName, setCustomName] = useState(name ?? '');

  // New data only for another view, SortableList keeps the order by itself.
  const items = useMemo(
    () => activeView.cameras.map(camera => ({id: camera})),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [id],
  );

  const create = () => {
    const newId = newCustomViewId();
    const newName = intl.formatMessage(messages['view.newName']);
    dispatch(
      saveCamerasView({
        id: newId,
        name: newName,
        order: activeView.cameras,
        hidden: activeView.cameras.filter(
          camera => !activeView.visible.includes(camera),
        ),
        numColumns,
      }),
    );
    dispatch(setActiveCamerasView(newId));
    setCustomName(newName);
  };

  const remove = () => {
    Navigation.dismissModal(componentId);
    dispatch(removeCamerasView(id));
  };

  return (
    <View style={styles.wrapper}>
      <ModalTopBar
        title={name ?? intl.formatMessage(messages['view.all'])}
        onClose={() => Navigation.dismissModal(componentId)}>
        {custom && (
          <ModalTopBarIcon
            icon="delete"
            label={intl.formatMessage(messages['view.delete'])}
            onPress={remove}
          />
        )}
        <ModalTopBarIcon
          icon="plus"
          label={intl.formatMessage(messages['view.new'])}
          onPress={create}
        />
      </ModalTopBar>
      <View style={styles.form}>
        {custom && (
          <Label text={intl.formatMessage(messages['view.name'])}>
            <Input
              value={customName}
              onChangeText={text => {
                setCustomName(text);
                if (text.trim()) {
                  dispatch(saveCamerasView({id, name: text.trim()}));
                }
              }}
            />
          </Label>
        )}
        <Label text={intl.formatMessage(messages['view.columns'])}>
          <Segments
            minWidth={48}
            segments={[1, 2, 3].map(columns => ({
              key: `${columns}`,
              label: `${columns}`,
              selected: columns === numColumns,
              color: '#3b78b5',
              onPress: () =>
                dispatch(saveCamerasView({id, numColumns: columns})),
            }))}
          />
        </Label>
        <Text style={styles.hint}>
          {intl.formatMessage(messages['view.hint'])}
        </Text>
      </View>
      <View style={styles.list}>
        <SortableList
          key={id}
          flexMigration
          data={items}
          renderItem={({item}) => <CameraRow cameraName={item.id} />}
          keyExtractor={item => item.id}
          onOrderChange={ordered =>
            dispatch(
              saveCamerasView({
                id,
                order: (ordered as typeof items).map(item => item.id),
              }),
            )
          }
        />
      </View>
    </View>
  );
};
