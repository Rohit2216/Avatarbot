import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { curtainApi } from '../../../api/apiService';

const transformCurtainData = (apiCurtain) => ({
  id: apiCurtain.boardId,
  boardId: apiCurtain.boardId,
  board_name: apiCurtain.board_name,
  onoff: apiCurtain.onoff ?? 0,
  onoff_Res: apiCurtain.onoff_Res ?? 0,
  controls: ['onoff'],
});

export const fetchCurtains = createAsyncThunk(
  'curtains/fetchCurtains',
  async (_, { rejectWithValue }) => {
    try {
      const response = await curtainApi.getCurtains();
      if (Array.isArray(response.data)) {
        return response.data.map(transformCurtainData);
      }
      if (response.data.boards && Array.isArray(response.data.boards)) {
        return response.data.boards.map(transformCurtainData);
      }
      return [];
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.error || error.response?.data?.message || error.message || 'Failed to fetch curtain boards'
      );
    }
  }
);

export const fetchCurtainById = createAsyncThunk(
  'curtains/fetchCurtainById',
  async (id, { rejectWithValue }) => {
    try {
      const response = await curtainApi.getCurtainById(id);
      return transformCurtainData(response.data);
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.error || error.response?.data?.message || error.message || 'Failed to fetch curtain board'
      );
    }
  }
);

export const createCurtain = createAsyncThunk(
  'curtains/createCurtain',
  async (curtainData, { rejectWithValue }) => {
    try {
      const response = await curtainApi.createCurtain(curtainData);
      return transformCurtainData({
        ...response.data.board,
        boardId: response.data.boardId || response.data.boardKey,
      });
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.error || error.response?.data?.message || error.message || 'Failed to create curtain board'
      );
    }
  }
);

export const updateCurtain = createAsyncThunk(
  'curtains/updateCurtain',
  async ({ id, data }, { rejectWithValue }) => {
    try {
      await curtainApi.updateCurtainById(id, data);
      const updatedResponse = await curtainApi.getCurtainById(id);
      return transformCurtainData(updatedResponse.data);
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.error || error.response?.data?.message || error.message || 'Failed to update curtain board'
      );
    }
  }
);

export const deleteCurtain = createAsyncThunk(
  'curtains/deleteCurtain',
  async (id, { rejectWithValue }) => {
    try {
      await curtainApi.deleteCurtain(id);
      return id;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.error || error.response?.data?.message || error.message || 'Failed to delete curtain board'
      );
    }
  }
);

const initialState = {
  curtains: [],
  currentCurtain: null,
  loading: false,
  error: null,
  success: false,
};

const curtainSlice = createSlice({
  name: 'curtains',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
    clearSuccess: (state) => {
      state.success = false;
    },
    setCurrentCurtain: (state, action) => {
      state.currentCurtain = action.payload;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchCurtains.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchCurtains.fulfilled, (state, action) => {
        state.loading = false;
        state.curtains = action.payload;
        state.error = null;
      })
      .addCase(fetchCurtains.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
        state.curtains = [];
      })
      .addCase(fetchCurtainById.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchCurtainById.fulfilled, (state, action) => {
        state.loading = false;
        state.currentCurtain = action.payload;
        state.error = null;
      })
      .addCase(fetchCurtainById.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(createCurtain.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.success = false;
      })
      .addCase(createCurtain.fulfilled, (state, action) => {
        state.loading = false;
        state.curtains.push(action.payload);
        state.success = true;
        state.error = null;
      })
      .addCase(createCurtain.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
        state.success = false;
      })
      .addCase(updateCurtain.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.success = false;
      })
      .addCase(updateCurtain.fulfilled, (state, action) => {
        state.loading = false;
        const index = state.curtains.findIndex((c) => c.id === action.payload.id);
        if (index !== -1) {
          state.curtains[index] = action.payload;
        }
        if (state.currentCurtain?.id === action.payload.id) {
          state.currentCurtain = action.payload;
        }
        state.success = true;
        state.error = null;
      })
      .addCase(updateCurtain.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
        state.success = false;
      })
      .addCase(deleteCurtain.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(deleteCurtain.fulfilled, (state, action) => {
        state.loading = false;
        state.curtains = state.curtains.filter((c) => c.id !== action.payload);
        if (state.currentCurtain?.id === action.payload) {
          state.currentCurtain = null;
        }
        state.error = null;
      })
      .addCase(deleteCurtain.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  },
});

export const { clearError, clearSuccess, setCurrentCurtain } = curtainSlice.actions;
export default curtainSlice.reducer;
