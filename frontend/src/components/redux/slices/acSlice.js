import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { acApi } from '../../../api/apiService';

const transformAcData = (apiAc) => ({
  id: apiAc.boardId,
  boardId: apiAc.boardId,
  board_name: apiAc.board_name,
  onoff: apiAc.onoff ?? 0,
  onoff_Res: apiAc.onoff_Res ?? 0,
  temp: apiAc.temp ?? 24,
  temp_Res: apiAc.temp_Res ?? 24,
  controls: ['onoff', 'temp'],
});

export const fetchAcs = createAsyncThunk(
  'acs/fetchAcs',
  async (_, { rejectWithValue }) => {
    try {
      const response = await acApi.getAcs();
      if (Array.isArray(response.data)) {
        return response.data.map(transformAcData);
      }
      if (response.data.boards && Array.isArray(response.data.boards)) {
        return response.data.boards.map(transformAcData);
      }
      return [];
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.error || error.response?.data?.message || error.message || 'Failed to fetch AC boards'
      );
    }
  }
);

export const fetchAcById = createAsyncThunk(
  'acs/fetchAcById',
  async (id, { rejectWithValue }) => {
    try {
      const response = await acApi.getAcById(id);
      return transformAcData(response.data);
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.error || error.response?.data?.message || error.message || 'Failed to fetch AC board'
      );
    }
  }
);

export const createAc = createAsyncThunk(
  'acs/createAc',
  async (acData, { rejectWithValue }) => {
    try {
      const response = await acApi.createAc(acData);
      return transformAcData({
        ...response.data.board,
        boardId: response.data.boardId || response.data.boardKey,
      });
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.error || error.response?.data?.message || error.message || 'Failed to create AC board'
      );
    }
  }
);

export const updateAc = createAsyncThunk(
  'acs/updateAc',
  async ({ id, data }, { rejectWithValue }) => {
    try {
      await acApi.updateAcById(id, data);
      const updatedResponse = await acApi.getAcById(id);
      return transformAcData(updatedResponse.data);
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.error || error.response?.data?.message || error.message || 'Failed to update AC board'
      );
    }
  }
);

export const deleteAc = createAsyncThunk(
  'acs/deleteAc',
  async (id, { rejectWithValue }) => {
    try {
      await acApi.deleteAc(id);
      return id;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.error || error.response?.data?.message || error.message || 'Failed to delete AC board'
      );
    }
  }
);

const initialState = {
  acs: [],
  currentAc: null,
  loading: false,
  error: null,
  success: false,
};

const acSlice = createSlice({
  name: 'acs',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
    clearSuccess: (state) => {
      state.success = false;
    },
    setCurrentAc: (state, action) => {
      state.currentAc = action.payload;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchAcs.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchAcs.fulfilled, (state, action) => {
        state.loading = false;
        state.acs = action.payload;
        state.error = null;
      })
      .addCase(fetchAcs.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
        state.acs = [];
      })
      .addCase(fetchAcById.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchAcById.fulfilled, (state, action) => {
        state.loading = false;
        state.currentAc = action.payload;
        state.error = null;
      })
      .addCase(fetchAcById.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(createAc.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.success = false;
      })
      .addCase(createAc.fulfilled, (state, action) => {
        state.loading = false;
        state.acs.push(action.payload);
        state.success = true;
        state.error = null;
      })
      .addCase(createAc.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
        state.success = false;
      })
      .addCase(updateAc.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.success = false;
      })
      .addCase(updateAc.fulfilled, (state, action) => {
        state.loading = false;
        const index = state.acs.findIndex((ac) => ac.id === action.payload.id);
        if (index !== -1) {
          state.acs[index] = action.payload;
        }
        if (state.currentAc?.id === action.payload.id) {
          state.currentAc = action.payload;
        }
        state.success = true;
        state.error = null;
      })
      .addCase(updateAc.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
        state.success = false;
      })
      .addCase(deleteAc.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(deleteAc.fulfilled, (state, action) => {
        state.loading = false;
        state.acs = state.acs.filter((ac) => ac.id !== action.payload);
        if (state.currentAc?.id === action.payload) {
          state.currentAc = null;
        }
        state.error = null;
      })
      .addCase(deleteAc.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  },
});

export const { clearError, clearSuccess, setCurrentAc } = acSlice.actions;
export default acSlice.reducer;
