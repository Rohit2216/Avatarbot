import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { curtainRoomApi, curtainApi } from '../../../api/apiService';

export const fetchCurtainRooms = createAsyncThunk(
  'curtainRooms/fetchCurtainRooms',
  async (_, { rejectWithValue }) => {
    try {
      const response = await curtainRoomApi.getCurtainRooms();
      return response.data;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.error || error.response?.data?.message || error.message || 'Failed to fetch curtain rooms'
      );
    }
  }
);

export const fetchCurtainRoomById = createAsyncThunk(
  'curtainRooms/fetchCurtainRoomById',
  async (id, { rejectWithValue }) => {
    try {
      const response = await curtainRoomApi.getCurtainRoomById(id);
      return response.data;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.error || error.response?.data?.message || error.message || 'Failed to fetch curtain room'
      );
    }
  }
);

export const createCurtainRoom = createAsyncThunk(
  'curtainRooms/createCurtainRoom',
  async (roomData, { rejectWithValue }) => {
    try {
      const response = await curtainRoomApi.createCurtainRoom(roomData);
      return response.data;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.error || error.response?.data?.message || error.message || 'Failed to create curtain room'
      );
    }
  }
);

export const updateCurtainRoom = createAsyncThunk(
  'curtainRooms/updateCurtainRoom',
  async ({ id, data }, { rejectWithValue }) => {
    try {
      const response = await curtainRoomApi.updateCurtainRoom(id, data);
      return response.data;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.error || error.response?.data?.message || error.message || 'Failed to update curtain room'
      );
    }
  }
);

export const deleteCurtainRoom = createAsyncThunk(
  'curtainRooms/deleteCurtainRoom',
  async (id, { rejectWithValue }) => {
    try {
      await curtainRoomApi.deleteCurtainRoom(id);
      return id;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.error || error.response?.data?.message || error.message || 'Failed to delete curtain room'
      );
    }
  }
);

export const updateCurtainState = createAsyncThunk(
  'curtainRooms/updateCurtainState',
  async ({ roomId, boardId, deviceName = 'onoff', state }, { rejectWithValue }) => {
    try {
      await curtainRoomApi.updateCurtainState(roomId, {
        board_id: boardId,
        deviceName,
        state,
      });
      return { roomId, boardId, deviceName, state };
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.error || error.message || 'Failed to update curtain state'
      );
    }
  }
);

export const fetchCurtainBoardsForRoom = createAsyncThunk(
  'curtainRooms/fetchCurtainBoardsForRoom',
  async (_, { rejectWithValue }) => {
    try {
      const response = await curtainApi.getCurtains();
      return response.data;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.error || error.response?.data?.message || error.message || 'Failed to fetch curtain boards'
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

const curtainRoomSlice = createSlice({
  name: 'curtainRooms',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
    clearSuccess: (state) => {
      state.success = false;
    },
    setCurrentCurtainRoom: (state, action) => {
      state.currentRoom = action.payload;
    },
    clearCurrentCurtainRoom: (state) => {
      state.currentRoom = null;
    },
    toggleCurtainUpdatingOptimistic: (state, action) => {
      const { key } = action.payload;
      state.deviceUpdating[key] = true;
    },
    clearCurtainUpdating: (state, action) => {
      const { key } = action.payload;
      delete state.deviceUpdating[key];
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchCurtainBoardsForRoom.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchCurtainBoardsForRoom.fulfilled, (state, action) => {
        state.loading = false;
        state.boards = action.payload.boards || [];
        state.error = null;
      })
      .addCase(fetchCurtainBoardsForRoom.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(fetchCurtainRooms.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchCurtainRooms.fulfilled, (state, action) => {
        state.loading = false;
        state.rooms = Array.isArray(action.payload)
          ? action.payload
          : action.payload.rooms || [];
        state.error = null;
      })
      .addCase(fetchCurtainRooms.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(fetchCurtainRoomById.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchCurtainRoomById.fulfilled, (state, action) => {
        state.loading = false;
        state.currentRoom = action.payload;
        state.error = null;
      })
      .addCase(fetchCurtainRoomById.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(createCurtainRoom.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.success = false;
      })
      .addCase(createCurtainRoom.fulfilled, (state) => {
        state.loading = false;
        state.success = true;
        state.error = null;
      })
      .addCase(createCurtainRoom.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
        state.success = false;
      })
      .addCase(updateCurtainRoom.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.success = false;
      })
      .addCase(updateCurtainRoom.fulfilled, (state) => {
        state.loading = false;
        state.success = true;
        state.error = null;
      })
      .addCase(updateCurtainRoom.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
        state.success = false;
      })
      .addCase(deleteCurtainRoom.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(deleteCurtainRoom.fulfilled, (state, action) => {
        state.loading = false;
        state.rooms = state.rooms.filter((room) => room.roomId !== action.payload);
        state.error = null;
      })
      .addCase(deleteCurtainRoom.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(updateCurtainState.pending, (state, action) => {
        const { boardId, deviceName = 'onoff' } = action.meta.arg;
        state.deviceUpdating[`${boardId}_${deviceName}`] = true;
      })
      .addCase(updateCurtainState.fulfilled, (state, action) => {
        const { boardId, deviceName = 'onoff' } = action.payload;
        delete state.deviceUpdating[`${boardId}_${deviceName}`];
      })
      .addCase(updateCurtainState.rejected, (state, action) => {
        const { boardId, deviceName = 'onoff' } = action.meta.arg;
        delete state.deviceUpdating[`${boardId}_${deviceName}`];
        state.error = action.payload;
      });
  },
});

export const {
  clearError,
  clearSuccess,
  setCurrentCurtainRoom,
  clearCurrentCurtainRoom,
  toggleCurtainUpdatingOptimistic,
  clearCurtainUpdating,
} = curtainRoomSlice.actions;

export default curtainRoomSlice.reducer;
