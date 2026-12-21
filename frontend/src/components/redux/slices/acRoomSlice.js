import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { acRoomApi, acApi } from '../../../api/apiService';

export const fetchAcRooms = createAsyncThunk(
  'acRooms/fetchAcRooms',
  async (_, { rejectWithValue }) => {
    try {
      const response = await acRoomApi.getAcRooms();
      return response.data;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.error || error.response?.data?.message || error.message || 'Failed to fetch AC rooms'
      );
    }
  }
);

export const fetchAcRoomById = createAsyncThunk(
  'acRooms/fetchAcRoomById',
  async (id, { rejectWithValue }) => {
    try {
      const response = await acRoomApi.getAcRoomById(id);
      return response.data;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.error || error.response?.data?.message || error.message || 'Failed to fetch AC room'
      );
    }
  }
);

export const createAcRoom = createAsyncThunk(
  'acRooms/createAcRoom',
  async (roomData, { rejectWithValue }) => {
    try {
      const response = await acRoomApi.createAcRoom(roomData);
      return response.data;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.error || error.response?.data?.message || error.message || 'Failed to create AC room'
      );
    }
  }
);

export const updateAcRoom = createAsyncThunk(
  'acRooms/updateAcRoom',
  async ({ id, data }, { rejectWithValue }) => {
    try {
      const response = await acRoomApi.updateAcRoom(id, data);
      return response.data;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.error || error.response?.data?.message || error.message || 'Failed to update AC room'
      );
    }
  }
);

export const deleteAcRoom = createAsyncThunk(
  'acRooms/deleteAcRoom',
  async (id, { rejectWithValue }) => {
    try {
      await acRoomApi.deleteAcRoom(id);
      return id;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.error || error.response?.data?.message || error.message || 'Failed to delete AC room'
      );
    }
  }
);

export const updateAcState = createAsyncThunk(
  'acRooms/updateAcState',
  async ({ roomId, boardId, deviceName, state }, { rejectWithValue }) => {
    try {
      await acRoomApi.updateAcState(roomId, {
        board_id: boardId,
        deviceName,
        state,
      });
      return { roomId, boardId, deviceName, state };
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.error || error.message || 'Failed to update AC state'
      );
    }
  }
);

export const fetchAcBoardsForRoom = createAsyncThunk(
  'acRooms/fetchAcBoardsForRoom',
  async (_, { rejectWithValue }) => {
    try {
      const response = await acApi.getAcs();
      return response.data;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.error || error.response?.data?.message || error.message || 'Failed to fetch AC boards'
      );
    }
  }
);

const initialState = {
  rooms: [],
  boards: [],
  currentRoom: null,
  loading: false,
  error: null,
  success: false,
  deviceUpdating: {},
};

const acRoomSlice = createSlice({
  name: 'acRooms',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
    clearSuccess: (state) => {
      state.success = false;
    },
    setCurrentAcRoom: (state, action) => {
      state.currentRoom = action.payload;
    },
    clearCurrentAcRoom: (state) => {
      state.currentRoom = null;
    },
    toggleAcUpdatingOptimistic: (state, action) => {
      const { key } = action.payload;
      state.deviceUpdating[key] = true;
    },
    clearAcUpdating: (state, action) => {
      const { key } = action.payload;
      delete state.deviceUpdating[key];
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchAcBoardsForRoom.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchAcBoardsForRoom.fulfilled, (state, action) => {
        state.loading = false;
        state.boards = action.payload.boards || [];
        state.error = null;
      })
      .addCase(fetchAcBoardsForRoom.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(fetchAcRooms.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchAcRooms.fulfilled, (state, action) => {
        state.loading = false;
        state.rooms = Array.isArray(action.payload)
          ? action.payload
          : action.payload.rooms || [];
        state.error = null;
      })
      .addCase(fetchAcRooms.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(fetchAcRoomById.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchAcRoomById.fulfilled, (state, action) => {
        state.loading = false;
        state.currentRoom = action.payload;
        state.error = null;
      })
      .addCase(fetchAcRoomById.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(createAcRoom.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.success = false;
      })
      .addCase(createAcRoom.fulfilled, (state) => {
        state.loading = false;
        state.success = true;
        state.error = null;
      })
      .addCase(createAcRoom.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
        state.success = false;
      })
      .addCase(updateAcRoom.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.success = false;
      })
      .addCase(updateAcRoom.fulfilled, (state) => {
        state.loading = false;
        state.success = true;
        state.error = null;
      })
      .addCase(updateAcRoom.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
        state.success = false;
      })
      .addCase(deleteAcRoom.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(deleteAcRoom.fulfilled, (state, action) => {
        state.loading = false;
        state.rooms = state.rooms.filter((room) => room.roomId !== action.payload);
        state.error = null;
      })
      .addCase(deleteAcRoom.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(updateAcState.pending, (state, action) => {
        const { boardId, deviceName } = action.meta.arg;
        state.deviceUpdating[`${boardId}_${deviceName}`] = true;
      })
      .addCase(updateAcState.fulfilled, (state, action) => {
        const { boardId, deviceName } = action.payload;
        delete state.deviceUpdating[`${boardId}_${deviceName}`];
      })
      .addCase(updateAcState.rejected, (state, action) => {
        const { boardId, deviceName } = action.meta.arg;
        delete state.deviceUpdating[`${boardId}_${deviceName}`];
        state.error = action.payload;
      });
  },
});

export const {
  clearError,
  clearSuccess,
  setCurrentAcRoom,
  clearCurrentAcRoom,
  toggleAcUpdatingOptimistic,
  clearAcUpdating,
} = acRoomSlice.actions;

export default acRoomSlice.reducer;
