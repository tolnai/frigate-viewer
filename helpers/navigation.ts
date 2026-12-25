import {Navigation, Options} from 'react-native-navigation';

const mainStack = 'MainMenu';
const OPEN_INTERVAL = 1000;

let lastOpened = 0;

// Fast repeated taps must not open the same screen several times.
const canOpen = () => {
  const now = Date.now();
  if (now - lastOpened < OPEN_INTERVAL) {
    return false;
  }
  lastOpened = now;
  return true;
};

export const openModal = async (
  name: string,
  passProps?: object,
  options?: Options,
) =>
  canOpen()
    ? Navigation.showModal({component: {name, passProps, options}})
    : undefined;

export const openScreen = async (name: string, passProps?: object) =>
  canOpen()
    ? Navigation.push(mainStack, {component: {name, passProps}})
    : undefined;

interface IPreviewProps {
  cameraName: string;
  initialStart?: number;
}

// Camera preview to show again when the user goes back from the events opened from it.
let returnToPreview: {eventsId: string; props: IPreviewProps} | undefined;

export const watchReturnToPreview = () =>
  Navigation.events().registerScreenPoppedListener(({componentId}) => {
    if (componentId === returnToPreview?.eventsId) {
      const {props} = returnToPreview;
      returnToPreview = undefined;
      Navigation.showModal({
        component: {name: 'CameraPreview', passProps: props},
      });
    }
  });

export const openEventsFromPreview = async (props: IPreviewProps) => {
  // Also the multi view the camera was opened from: the events are below it.
  await Navigation.dismissAllModals();
  const eventsId = await Navigation.push(mainStack, {
    component: {
      name: 'CameraEvents',
      passProps: {cameraNames: [props.cameraName]},
    },
  });
  returnToPreview = {eventsId, props};
};

/**
 * Opens a screen of the main menu. Only the camera list stays below it, so back always leads
 * to the cameras, and not through the screens visited before.
 */
export const openMenuView = async (view: string) => {
  returnToPreview = undefined;
  Navigation.mergeOptions('Menu', {sideMenu: {left: {visible: false}}});
  try {
    await Navigation.popToRoot(mainStack, {
      animations: {pop: {enabled: false}},
    });
  } catch {
    // The camera list is already on the top.
  }
  if (view !== 'CamerasList') {
    await Navigation.push(mainStack, {component: {name: view}});
  }
};
