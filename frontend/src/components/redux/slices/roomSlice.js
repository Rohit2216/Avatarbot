

// import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
// import { roomApi } from '../../../api/apiService';

// // Async Thunks
// export const fetchRooms = createAsyncThunk(
//   'rooms/fetchRooms',
//   async (_, { rejectWithValue }) => {
//     try {
//       const response = await roomApi.getRooms();
//       return response.data;
//     } catch (error) {
//       return rejectWithValue(
//         error.response?.data?.message || error.message || 'Failed to fetch rooms'
//       );
//     }
//   }
// );

// export const fetchRoomById = createAsyncThunk(
//   'rooms/fetchRoomById',
//   async (id, { rejectWithValue }) => {
//     try {
//       const response = await roomApi.getRoomById(id);
//       return response.data;
//     } catch (error) {
//       return rejectWithValue(
//         error.response?.data?.message || error.message || 'Failed to fetch room'
//       );
//     }
//   }
// );

// export const createRoom = createAsyncThunk(
//   'rooms/createRoom',
//   async (roomData, { rejectWithValue }) => {
//     try {
//       const response = await roomApi.createRoom(roomData);
//       return response.data;
//     } catch (error) {
//       return rejectWithValue(
//         error.response?.data?.message || error.message || 'Failed to create room'
//       );
//     }
//   }
// );

// export const updateRoom = createAsyncThunk(
//   'rooms/updateRoom',
//   async ({ id, data }, { rejectWithValue }) => {
//     try {
//       const response = await roomApi.updateRoom(id, data);
//       return response.data;
//     } catch (error) {
//       return rejectWithValue(
//         error.response?.data?.message || error.message || 'Failed to update room'
//       );
//     }
//   }
// );

// export const deleteRoom = createAsyncThunk(
//   'rooms/deleteRoom',
//   async (id, { rejectWithValue }) => {
//     try {
//       await roomApi.deleteRoom(id);
//       return id;
//     } catch (error) {
//       return rejectWithValue(
//         error.response?.data?.message || error.message || 'Failed to delete room'
//       );
//     }
//   }
// );

// export const updateDeviceState = createAsyncThunk(
//   "rooms/updateDeviceState",
//   async ({ roomId, deviceName, state }, { rejectWithValue }) => {
//     try {
//       const response = await roomApi.updateDeviceState(roomId, {
//         deviceName,
//         state
//       });

//       return { roomId, deviceName, state };
//     } catch (error) {
//       return rejectWithValue(
//         error.response?.data?.error || error.message
//       );
//     }
//   }
// );


// export const fetchBoards = createAsyncThunk(
//   'rooms/fetchBoards',
//   async (_, { rejectWithValue }) => {
//     try {
//       const { boardApi } = await import('../../../api/apiService');
//       const response = await boardApi.getBoards();
//       return response.data;
//     } catch (error) {
//       return rejectWithValue(
//         error.response?.data?.message || error.message || 'Failed to fetch boards'
//       );
//     }
//   }
// );

// // Initial State
// const initialState = {
//   rooms: [],
//   boards: [],
//   currentRoom: null,
//   loading: false,
//   error: null,
//   success: false,
//   deviceUpdating: {}, // Changed to object to track multiple devices
// };

// // Slice
// const roomSlice = createSlice({
//   name: 'rooms',
//   initialState,
//   reducers: {
//     clearError: (state) => {
//       state.error = null;
//     },
//     clearSuccess: (state) => {
//       state.success = false;
//     },
//     setCurrentRoom: (state, action) => {
//       state.currentRoom = action.payload;
//     },
//     clearCurrentRoom: (state) => {
//       state.currentRoom = null;
//     },

//     toggleDeviceInRoomOptimistic: (state, action) => {
//   const { deviceName } = action.payload;
//   state.deviceUpdating[deviceName] = true;
// },

//     // Clear device updating status
//     clearDeviceUpdating: (state, action) => {
//       const { deviceName } = action.payload;
//       delete state.deviceUpdating[deviceName];
//     },
//   },
//   extraReducers: (builder) => {
//     builder
//       // Fetch Boards
//       .addCase(fetchBoards.pending, (state) => {
//         state.loading = true;
//         state.error = null;
//       })
//       .addCase(fetchBoards.fulfilled, (state, action) => {
//         state.loading = false;
//         state.boards = action.payload.boards || [];
//         state.error = null;
//       })
//       .addCase(fetchBoards.rejected, (state, action) => {
//         state.loading = false;
//         state.error = action.payload;
//       })
//       // Fetch Rooms
//       .addCase(fetchRooms.pending, (state) => {
//         state.loading = true;
//         state.error = null;
//       })
//       .addCase(fetchRooms.fulfilled, (state, action) => {
//         state.loading = false;
//         state.rooms = Array.isArray(action.payload) 
//           ? action.payload 
//           : action.payload.rooms || [];
//         state.error = null;
//       })
//       .addCase(fetchRooms.rejected, (state, action) => {
//         state.loading = false;
//         state.error = action.payload;
//       })
//       // Fetch Room By ID
//       .addCase(fetchRoomById.pending, (state) => {
//         state.loading = true;
//         state.error = null;
//       })
//       .addCase(fetchRoomById.fulfilled, (state, action) => {
//   state.loading = false;
//   state.currentRoom = action.payload;
//   state.error = null;
// })
//       .addCase(fetchRoomById.rejected, (state, action) => {
//         state.loading = false;
//         state.error = action.payload;
//       })
//       // Create Room
//       .addCase(createRoom.pending, (state) => {
//         state.loading = true;
//         state.error = null;
//         state.success = false;
//       })
//       .addCase(createRoom.fulfilled, (state, action) => {
//         state.loading = false;
//         state.success = true;
//         state.error = null;
//       })
//       .addCase(createRoom.rejected, (state, action) => {
//         state.loading = false;
//         state.error = action.payload;
//         state.success = false;
//       })
//       // Update Room
//       .addCase(updateRoom.pending, (state) => {
//         state.loading = true;
//         state.error = null;
//         state.success = false;
//       })
//       .addCase(updateRoom.fulfilled, (state, action) => {
//         state.loading = false;
//         state.success = true;
//         state.error = null;
//       })
//       .addCase(updateRoom.rejected, (state, action) => {
//         state.loading = false;
//         state.error = action.payload;
//         state.success = false;
//       })
//       // Delete Room
//       .addCase(deleteRoom.pending, (state) => {
//         state.loading = true;
//         state.error = null;
//       })
//       .addCase(deleteRoom.fulfilled, (state, action) => {
//         state.loading = false;
//         state.rooms = state.rooms.filter(
//           (room) => room.roomId !== action.payload
//         );
//         state.error = null;
//       })
//       .addCase(deleteRoom.rejected, (state, action) => {
//         state.loading = false;
//         state.error = action.payload;
//       })

// .addCase(updateDeviceState.pending, (state, action) => {
//   const { deviceName } = action.meta.arg;
//   state.deviceUpdating[deviceName] = true;
// })
// .addCase(updateDeviceState.fulfilled, (state, action) => {
//   const { deviceName } = action.payload;
//   delete state.deviceUpdating[deviceName];
// })
// .addCase(updateDeviceState.rejected, (state, action) => {
//   const { deviceName } = action.meta.arg;
//   delete state.deviceUpdating[deviceName];
//   state.error = action.payload;
// });


//   },
// });

// export const { 
//   clearError, 
//   clearSuccess, 
//   setCurrentRoom,
//   clearCurrentRoom,
//   toggleDeviceInRoomOptimistic,
//   clearDeviceUpdating
// } = roomSlice.actions;

// export default roomSlice.reducer;




import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { roomApi } from '../../../api/apiService';

// Async Thunks
export const fetchRooms = createAsyncThunk(
  'rooms/fetchRooms',
  async (_, { rejectWithValue }) => {
    try {
      const response = await roomApi.getRooms();
      return response.data;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || error.message || 'Failed to fetch rooms'
      );
    }
  }
);

export const fetchRoomById = createAsyncThunk(
  'rooms/fetchRoomById',
  async (id, { rejectWithValue }) => {
    try {
      const response = await roomApi.getRoomById(id);
      return response.data;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || error.message || 'Failed to fetch room'
      );
    }
  }
);

export const createRoom = createAsyncThunk(
  'rooms/createRoom',
  async (roomData, { rejectWithValue }) => {
    try {
      const response = await roomApi.createRoom(roomData);
      return response.data;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || error.message || 'Failed to create room'
      );
    }
  }
);

export const updateRoom = createAsyncThunk(
  'rooms/updateRoom',
  async ({ id, data }, { rejectWithValue }) => {
    try {
      const response = await roomApi.updateRoom(id, data);
      return response.data;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || error.message || 'Failed to update room'
      );
    }
  }
);

export const deleteRoom = createAsyncThunk(
  'rooms/deleteRoom',
  async (id, { rejectWithValue }) => {
    try {
      await roomApi.deleteRoom(id);
      return id;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || error.message || 'Failed to delete room'
      );
    }
  }
);

export const updateDeviceState = createAsyncThunk(
  "rooms/updateDeviceState",
  async ({ roomId, boardId, deviceName, state }, { rejectWithValue }) => {
    try {
      const response = await roomApi.updateDeviceState(roomId, {
        board_id: boardId,
        deviceName,
        state
      });

      return { roomId, boardId, deviceName, state };
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.error || error.message
      );
    }
  }
);

export const fetchBoards = createAsyncThunk(
  'rooms/fetchBoards',
  async (_, { rejectWithValue }) => {
    try {
      const { boardApi } = await import('../../../api/apiService');
      const response = await boardApi.getBoards();
      return response.data;
    } catch (error) {
      return rejectWithValue(
        error.response?.data?.message || error.message || 'Failed to fetch boards'
      );
    }
  }
);

// Initial State
const initialState = {
  rooms: [],
  boards: [],
  currentRoom: null,
  loading: false,
  error: null,
  success: false,
  deviceUpdating: {},
};

// Slice
const roomSlice = createSlice({
  name: 'rooms',
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
    clearSuccess: (state) => {
      state.success = false;
    },
    setCurrentRoom: (state, action) => {
      state.currentRoom = action.payload;
    },
    clearCurrentRoom: (state) => {
      state.currentRoom = null;
    },
    toggleDeviceInRoomOptimistic: (state, action) => {
      const { deviceName } = action.payload;
      state.deviceUpdating[deviceName] = true;
    },
    clearDeviceUpdating: (state, action) => {
      const { deviceName } = action.payload;
      delete state.deviceUpdating[deviceName];
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch Boards
      .addCase(fetchBoards.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchBoards.fulfilled, (state, action) => {
        state.loading = false;
        state.boards = action.payload.boards || [];
        state.error = null;
      })
      .addCase(fetchBoards.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // Fetch Rooms
      .addCase(fetchRooms.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchRooms.fulfilled, (state, action) => {
        state.loading = false;
        state.rooms = Array.isArray(action.payload) 
          ? action.payload 
          : action.payload.rooms || [];
        state.error = null;
      })
      .addCase(fetchRooms.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // Fetch Room By ID
      .addCase(fetchRoomById.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchRoomById.fulfilled, (state, action) => {
        state.loading = false;
        state.currentRoom = action.payload;
        state.error = null;
      })
      .addCase(fetchRoomById.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // Create Room
      .addCase(createRoom.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.success = false;
      })
      .addCase(createRoom.fulfilled, (state, action) => {
        state.loading = false;
        state.success = true;
        state.error = null;
      })
      .addCase(createRoom.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
        state.success = false;
      })
      // Update Room
      .addCase(updateRoom.pending, (state) => {
        state.loading = true;
        state.error = null;
        state.success = false;
      })
      .addCase(updateRoom.fulfilled, (state, action) => {
        state.loading = false;
        state.success = true;
        state.error = null;
      })
      .addCase(updateRoom.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
        state.success = false;
      })
      // Delete Room
      .addCase(deleteRoom.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(deleteRoom.fulfilled, (state, action) => {
        state.loading = false;
        state.rooms = state.rooms.filter(
          (room) => room.roomId !== action.payload
        );
        state.error = null;
      })
      .addCase(deleteRoom.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      // Update Device State
      .addCase(updateDeviceState.pending, (state, action) => {
        const { deviceName } = action.meta.arg;
        state.deviceUpdating[deviceName] = true;
      })
      .addCase(updateDeviceState.fulfilled, (state, action) => {
        const { deviceName } = action.payload;
        delete state.deviceUpdating[deviceName];
      })
      .addCase(updateDeviceState.rejected, (state, action) => {
        const { deviceName } = action.meta.arg;
        delete state.deviceUpdating[deviceName];
        state.error = action.payload;
      });
  },
});

export const { 
  clearError, 
  clearSuccess, 
  setCurrentRoom,
  clearCurrentRoom,
  toggleDeviceInRoomOptimistic,
  clearDeviceUpdating
} = roomSlice.actions;

export default roomSlice.reducer;