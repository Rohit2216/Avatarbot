import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import { boardApi } from "../../../api/apiService";

const transformBoardData = (apiBoard) => {
  const fanKeys = Object.keys(apiBoard).filter(
    (key) => key.startsWith("Fan_") && !key.endsWith("_Res")
  );

  const switchKeys = Object.keys(apiBoard).filter(
    (key) => key.startsWith("Switch_") && !key.endsWith("_Res")
  );

  return {
    id: apiBoard.boardId,
    boardId: apiBoard.boardId,
    board_name: apiBoard.board_name,
    device_names: apiBoard.device_names || {},
    fanKeys,
    switchKeys,
    fans: fanKeys.length,
    switches: switchKeys.length,
    devices: fanKeys.length + switchKeys.length,
  };
};

export const fetchBoards = createAsyncThunk(
  "boards/fetchBoards",
  async (_, { rejectWithValue }) => {
    try {
      const response = await boardApi.getBoards();
      if (Array.isArray(response.data)) {
        return response.data.map(transformBoardData);
      }
      if (response.data.boards && Array.isArray(response.data.boards)) {
        return response.data.boards.map(transformBoardData);
      }
      return [];
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || error.message || "Failed to fetch boards"
      );
    }
  }
);

export const fetchBoardById = createAsyncThunk(
  "boards/fetchBoardById",
  async (id, { rejectWithValue }) => {
    try {
      const response = await boardApi.getBoardById(id);
      return transformBoardData(response.data);
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || error.message || "Failed to fetch board"
      );
    }
  }
);

export const createBoard = createAsyncThunk(
  "boards/createBoard",
  async (boardData, { rejectWithValue }) => {
    try {
      const response = await boardApi.createBoard(boardData);
      const newBoard = response.data.board;
      return transformBoardData({
        ...newBoard,
        boardId: response.data.boardId || response.data.boardKey,
      });
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || error.message || "Failed to create board"
      );
    }
  }
);

export const updateBoard = createAsyncThunk(
  "boards/updateBoard",
  async ({ id, data }, { rejectWithValue }) => {
    try {
      await boardApi.updateBoardById(id, data);
      const updatedBoardResponse = await boardApi.getBoardById(id);
      return transformBoardData(updatedBoardResponse.data);
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || error.message || "Failed to update board"
      );
    }
  }
);

export const deleteBoard = createAsyncThunk(
  "boards/deleteBoard",
  async (id, { rejectWithValue }) => {
    try {
      await boardApi.deleteBoard(id);
      return id;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || error.message || "Failed to delete board"
      );
    }
  }
);

export const updateBoardDeviceName = createAsyncThunk(
  "boards/updateBoardDeviceName",
  async ({ boardId, deviceKey, deviceName }, { rejectWithValue }) => {
    try {
      const response = await boardApi.updateDeviceName(boardId, deviceKey, deviceName);
      return {
        boardId,
        deviceKey,
        deviceName: response.data.device_name ?? "",
        device_names: response.data.device_names || {},
      };
    } catch (error) {
      return rejectWithValue(
        error.error || error.response?.data?.error || error.message || "Failed to update device name"
      );
    }
  }
);

const initialState = {
  boards: [],
  currentBoard: null,
  loading: false,
  error: null,
  success: false,
};

const boardSlice = createSlice({
  name: "boards",
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
    clearSuccess: (state) => {
      state.success = false;
    },
    setCurrentBoard: (state, action) => {
      state.currentBoard = action.payload;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchBoards.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchBoards.fulfilled, (state, action) => {
        state.loading = false;
        state.boards = action.payload;
        state.error = null;
      })
      .addCase(fetchBoards.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
        state.boards = [];
      })
      .addCase(fetchBoardById.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchBoardById.fulfilled, (state, action) => {
        state.loading = false;
        state.currentBoard = action.payload;
        state.error = null;
      })
      .addCase(fetchBoardById.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(createBoard.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.success = false;
      })
      .addCase(createBoard.fulfilled, (state, action) => {
        state.loading = false;
        state.boards.push(action.payload);
        state.success = true;
        state.error = null;
      })
      .addCase(createBoard.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
        state.success = false;
      })
      .addCase(updateBoard.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.success = false;
      })
      .addCase(updateBoard.fulfilled, (state, action) => {
        state.loading = false;
        const index = state.boards.findIndex(
          (board) => board.id === action.payload.id
        );
        if (index !== -1) {
          state.boards[index] = action.payload;
        }
        if (state.currentBoard?.id === action.payload.id) {
          state.currentBoard = action.payload;
        }
        state.success = true;
        state.error = null;
      })
      .addCase(updateBoard.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
        state.success = false;
      })
      .addCase(deleteBoard.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(deleteBoard.fulfilled, (state, action) => {
        state.loading = false;
        state.boards = state.boards.filter(
          (board) => board.id !== action.payload
        );
        if (state.currentBoard?.id === action.payload) {
          state.currentBoard = null;
        }
        state.error = null;
      })
      .addCase(deleteBoard.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(updateBoardDeviceName.fulfilled, (state, action) => {
        const { boardId, device_names } = action.payload;
        const index = state.boards.findIndex(
          (board) => board.id === boardId || board.boardId === boardId
        );
        if (index !== -1) {
          state.boards[index].device_names = device_names;
        }
        if (
          state.currentBoard?.id === boardId ||
          state.currentBoard?.boardId === boardId
        ) {
          state.currentBoard.device_names = device_names;
        }
      });
  },
});

export const { clearError, clearSuccess, setCurrentBoard } = boardSlice.actions;
export default boardSlice.reducer;
