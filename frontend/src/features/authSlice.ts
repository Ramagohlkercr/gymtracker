import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";
import { authClient } from "../app/authClient";

export interface User {
  id: string;
  name: string;
  email: string;
  role?: string | null;
}
interface AuthState {
  user: User | null;
  status: "loading" | "ready";
}

// Sincroniza el estado global con la sesión del servidor (cookie).
export const fetchSession = createAsyncThunk("auth/fetchSession", async () => {
  const { data } = await authClient.getSession();
  return (data?.user as User | undefined) ?? null;
});

export const signOut = createAsyncThunk("auth/signOut", async () => {
  await authClient.signOut();
});

const initialState: AuthState = { user: null, status: "loading" };

const slice = createSlice({
  name: "auth",
  initialState,
  reducers: {},
  extraReducers: (b) => {
    b.addCase(fetchSession.fulfilled, (s, a) => {
      s.user = a.payload;
      s.status = "ready";
    });
    b.addCase(fetchSession.rejected, (s) => {
      s.user = null;
      s.status = "ready";
    });
    b.addCase(signOut.fulfilled, (s) => {
      s.user = null;
    });
  },
});
export default slice.reducer;
