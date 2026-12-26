import {combineReducers} from '@reduxjs/toolkit'
import boardReducer from '../slices/boardSlice'
import roomReducer from '../slices/roomSlice';
import acReducer from '../slices/acSlice';
import acRoomReducer from '../slices/acRoomSlice';
import curtainReducer from '../slices/curtainSlice';
import curtainRoomReducer from '../slices/curtainRoomSlice';

const rootReducer = combineReducers({
    boards: boardReducer,
    rooms: roomReducer,
    acs: acReducer,
    acRooms: acRoomReducer,
    curtains: curtainReducer,
    curtainRooms: curtainRoomReducer,
})

export default rootReducer