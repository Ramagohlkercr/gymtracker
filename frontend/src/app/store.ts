import { configureStore } from "@reduxjs/toolkit";
import { useDispatch, useSelector } from "react-redux";
import { api } from "./api";
import authReducer from "../features/authSlice";
import toastReducer from "../features/toastSlice";

export const store = configureStore({
  reducer: { [api.reducerPath]: api.reducer, auth: authReducer, toast: toastReducer },
  middleware: (gdm) => gdm().concat(api.middleware),
});
export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
export const useAppDispatch = useDispatch.withTypes<AppDispatch>();
export const useAppSelector = useSelector.withTypes<RootState>();
