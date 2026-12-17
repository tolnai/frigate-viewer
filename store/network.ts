import {createSlice, PayloadAction} from '@reduxjs/toolkit';

/** State of the phone's network. It is not persisted. */
export const networkStore = createSlice({
  name: 'network',
  initialState: {ssid: null as string | null},
  reducers: {
    setSsid: (state, action: PayloadAction<string | null>) => {
      state.ssid = action.payload;
    },
  },
});

export const {setSsid} = networkStore.actions;
