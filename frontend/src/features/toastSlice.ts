import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

export type ToastType = "success" | "error" | "info";
export interface ToastItem {
  id: string;
  message: string;
  type: ToastType;
}

const slice = createSlice({
  name: "toast",
  initialState: [] as ToastItem[],
  reducers: {
    pushToast: {
      reducer(state, action: PayloadAction<ToastItem>) {
        state.push(action.payload);
        if (state.length > 4) state.shift();
      },
      prepare(message: string, type: ToastType = "success") {
        return { payload: { id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, message, type } };
      },
    },
    dismissToast(state, action: PayloadAction<string>) {
      return state.filter((t) => t.id !== action.payload);
    },
  },
});

export const { pushToast, dismissToast } = slice.actions;
export default slice.reducer;
