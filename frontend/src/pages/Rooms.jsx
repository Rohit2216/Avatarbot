// import React, { useState, useEffect } from "react";
// import { useDispatch, useSelector } from 'react-redux';
// import { Layers, Edit2, Trash2, Plus, X, Search, Lightbulb, Fan, Wind, ArrowLeft, Loader2, AlertCircle, CheckCircle } from 'lucide-react';
// import {
//   fetchRooms,
//   fetchRoomById,
//   createRoom,
//   updateRoom,
//   deleteRoom,
//   updateDeviceState,
//   fetchBoards,
//   clearError,
//   clearSuccess,
//   clearCurrentRoom,
//   toggleDeviceInRoomOptimistic,
//   clearDeviceUpdating
// } from "../components/redux/slices/roomSlice";

// import { database } from "../config/firebase";
// import { ref, onValue, off } from "firebase/database";

// const Rooms = () => {
//   const dispatch = useDispatch();

//   // Redux state
//   const { rooms, boards, currentRoom, loading, error, success, deviceUpdating } = useSelector(state => state.rooms);

//   // Local UI state
//   const [showModal, setShowModal] = useState(false);
//   const [editMode, setEditMode] = useState(false);
//   const [currentRoomId, setCurrentRoomId] = useState(null);
//   const [roomName, setRoomName] = useState('');
//   const [selectedBoards, setSelectedBoards] = useState([]); // Changed: array of boards with devices
//   const [searchQuery, setSearchQuery] = useState('');
//   const [errors, setErrors] = useState({});
//   const [viewingRoom, setViewingRoom] = useState(null);
//   const [speedUpdating, setSpeedUpdating] = useState(null);

//   // Firebase real-time state - now tracks multiple boards
//   const [firebaseDeviceStates, setFirebaseDeviceStates] = useState({});
//   const [connectionStatus, setConnectionStatus] = useState('connecting');

//   const userId = localStorage.getItem("userId");

//   // Fetch boards and rooms on mount
//   useEffect(() => {
//     dispatch(fetchBoards());
//     dispatch(fetchRooms());
//   }, [dispatch]);

//   // Auto-clear success message
//   useEffect(() => {
//     if (success) {
//       const timer = setTimeout(() => {
//         dispatch(clearSuccess());
//       }, 3000);
//       return () => clearTimeout(timer);
//     }
//   }, [success, dispatch]);

//   // Auto-clear error message
//   useEffect(() => {
//     if (error) {
//       const timer = setTimeout(() => {
//         dispatch(clearError());
//       }, 5000);
//       return () => clearTimeout(timer);
//     }
//   }, [error, dispatch]);

//   // Fetch current room when viewing
//   useEffect(() => {
//     if (viewingRoom) {
//       dispatch(fetchRoomById(viewingRoom));
//       return () => {
//         dispatch(clearCurrentRoom());
//       };
//     }
//   }, [viewingRoom, dispatch]);

//   // Firebase real-time listener for multiple boards
//   useEffect(() => {
//     if (!viewingRoom || !currentRoom || !currentRoom.boards) return;

//     setConnectionStatus("connecting");

//     const listeners = [];
//     const allDeviceStates = {};

//     currentRoom.boards.forEach(board => {
//       const boardPath = `users/${userId}/${board.board_id}`;
//       const boardRef = ref(database, boardPath);

//       const unsubscribe = onValue(
//         boardRef,
//         (snapshot) => {
//           if (snapshot.exists()) {
//             const boardData = snapshot.val();
//             // Store with board_id prefix to avoid conflicts
//             Object.keys(boardData).forEach(key => {
//               allDeviceStates[`${board.board_id}_${key}`] = boardData[key];
//             });
//             setFirebaseDeviceStates({...allDeviceStates});
//             setConnectionStatus("connected");
//           }
//         },
//         (error) => {
//           console.error("Firebase listener error:", error);
//           setConnectionStatus("error");
//         }
//       );

//       listeners.push({ ref: boardRef, unsubscribe });
//     });

//     return () => {
//       listeners.forEach(({ ref: boardRef }) => {
//         off(boardRef);
//       });
//       setFirebaseDeviceStates({});
//     };
//   }, [viewingRoom, currentRoom, userId]);

//   // Auto-clear updating status when states match
//   useEffect(() => {
//     if (currentRoom && currentRoom.boards) {
//       Object.keys(deviceUpdating).forEach(deviceName => {
//         // Find which board this device belongs to
//         const deviceBoard = currentRoom.boards.find(b => 
//           b.devices && b.devices[deviceName]
//         );

//         if (deviceBoard) {
//           const resDeviceName = `${deviceName}_Res`;
//           const mainStateKey = `${deviceBoard.board_id}_${deviceName}`;
//           const resStateKey = `${deviceBoard.board_id}_${resDeviceName}`;

//           const mainState = firebaseDeviceStates[mainStateKey] ?? deviceBoard.devices[deviceName]?.command;
//           const resState = firebaseDeviceStates[resStateKey] ?? deviceBoard.devices[deviceName]?.status;

//           if (mainState === resState) {
//             dispatch(clearDeviceUpdating({ deviceName }));
//           }
//         }
//       });
//     }
//   }, [firebaseDeviceStates, currentRoom, deviceUpdating, dispatch]);

//   const getAvailableDevices = (boardId) => {
//     if (!boardId) return [];

//     const board = boards.find(b => b.boardId === boardId);
//     if (!board) return [];

//     const fanKeys = board.fanKeys || Object.keys(board).filter(
//       key => key.startsWith("Fan_") && !key.endsWith("_Res")
//     );

//     const switchKeys = board.switchKeys || Object.keys(board).filter(
//       key => key.startsWith("Switch_") && !key.endsWith("_Res")
//     );

//     const devices = [
//       ...fanKeys.map(key => ({
//         id: key,
//         name: key.replace("_", " "),
//         type: "fan",
//         category: "fans",
//       })),
//       ...switchKeys.map(key => ({
//         id: key,
//         name: key.replace("_", " "),
//         type: "switch",
//         category: "switches",
//       }))
//     ];

//     return devices.filter(device =>
//       device.name.toLowerCase().includes(searchQuery.toLowerCase())
//     );
//   };

//   const toggleDeviceSelection = (boardIndex, device) => {
//     const newBoards = [...selectedBoards];
//     const board = newBoards[boardIndex];

//     if (!board.devices) {
//       board.devices = [];
//     }

//     const exists = board.devices.includes(device.id);

//     if (exists) {
//       board.devices = board.devices.filter(id => id !== device.id);
//     } else {
//       board.devices.push(device.id);
//     }

//     setSelectedBoards(newBoards);
//   };

//   const isDeviceSelected = (boardIndex, deviceId) => {
//     return selectedBoards[boardIndex]?.devices?.includes(deviceId) || false;
//   };

//   const addBoard = () => {
//     setSelectedBoards([...selectedBoards, { board_id: '', devices: [] }]);
//   };

//   const removeBoard = (index) => {
//     setSelectedBoards(selectedBoards.filter((_, i) => i !== index));
//   };

//   const updateBoardId = (index, boardId) => {
//     const newBoards = [...selectedBoards];
//     newBoards[index] = { board_id: boardId, devices: [] };
//     setSelectedBoards(newBoards);
//   };

//   const validateForm = () => {
//     const newErrors = {};
//     if (!roomName.trim()) newErrors.roomName = 'Room name is required';
//     if (selectedBoards.length === 0) newErrors.boards = 'Please add at least one board';

//     selectedBoards.forEach((board, index) => {
//       if (!board.board_id) {
//         newErrors[`board_${index}`] = 'Please select a board';
//       }
//       if (!board.devices || board.devices.length === 0) {
//         newErrors[`devices_${index}`] = 'Please select at least one device';
//       }
//     });

//     setErrors(newErrors);
//     return Object.keys(newErrors).length === 0;
//   };

//   const handleSave = async () => {
//     if (!validateForm()) return;

//     try {
//       if (editMode) {
//         await dispatch(updateRoom({
//           id: currentRoomId,
//           data: {
//             room_name: roomName,
//             boards: selectedBoards
//           }
//         })).unwrap();
//       } else {
//         await dispatch(createRoom({
//           room_name: roomName,
//           boards: selectedBoards
//         })).unwrap();
//       }

//       dispatch(fetchRooms());
//       handleClose();
//     } catch (err) {
//       console.error("Save failed:", err);
//     }
//   };

//   const handleClose = () => {
//     setShowModal(false);
//     setEditMode(false);
//     setCurrentRoomId(null);
//     setRoomName('');
//     setSelectedBoards([]);
//     setSearchQuery('');
//     setErrors({});
//   };

//   const handleEdit = async (room) => {
//     try {
//       const roomDetails = await dispatch(fetchRoomById(room.roomId)).unwrap();

//       setEditMode(true);
//       setCurrentRoomId(room.roomId);
//       setRoomName(roomDetails.room_name);

//       // Transform boards data for editing
//       const boardsData = roomDetails.boards.map(board => ({
//         board_id: board.board_id,
//         devices: Object.keys(board.devices || {})
//       }));

//       setSelectedBoards(boardsData);
//       setShowModal(true);
//     } catch (err) {
//       console.error("EDIT FAILED:", err);
//     }
//   };

//   const deleteRoomHandler = async (roomId) => {
//     if (window.confirm('Are you sure you want to delete this room?')) {
//       try {
//         await dispatch(deleteRoom(roomId)).unwrap();
//       } catch (err) {
//         console.error('Failed to delete room:', err);
//       }
//     }
//   };

//   const toggleDevice = async (boardId, deviceId, currentState) => {
//     const newState = currentState === 1 ? 0 : 1;

//     dispatch(toggleDeviceInRoomOptimistic({ deviceName: deviceId }));

//     try {
//       await dispatch(updateDeviceState({
//         roomId: viewingRoom,
//         boardId: boardId,
//         deviceName: deviceId,
//         state: newState
//       })).unwrap();
//     } catch (err) {
//       console.error("Device toggle failed:", err);
//     }
//   };

//   const toggleFanSpeed = async (boardId, deviceId, newSpeed) => {
//     setSpeedUpdating(deviceId);

//     try {
//       await dispatch(updateDeviceState({
//         roomId: viewingRoom,
//         boardId: boardId,
//         deviceName: deviceId,
//         state: newSpeed
//       })).unwrap();
//     } catch (err) {
//       console.error("Failed to update fan speed:", err);
//     } finally {
//       setTimeout(() => setSpeedUpdating(null), 400);
//     }
//   };

//   const getDeviceIcon = (type) => {
//     switch (type) {
//       case 'fan':
//         return <Fan size={20} />;
//       case 'curtain':
//         return <Wind size={20} />;
//       default:
//         return <Lightbulb size={20} />;
//     }
//   };

//   const getBoardName = (boardId) => {
//     const board = boards.find(b => b.boardId === boardId);
//     return board ? board.board_name : boardId;
//   };

//   // ROOM DETAILS VIEW
//   if (viewingRoom) {
//     if (loading || !currentRoom) {
//       return (
//         <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 flex items-center justify-center">
//           <Loader2 className="animate-spin text-teal-600" size={48} />
//         </div>
//       );
//     }

//     // Collect all devices from all boards
//     const devices = [];

//     currentRoom.boards.forEach(board => {
//       Object.keys(board.devices || {}).forEach(deviceId => {
//         const type = deviceId.startsWith("Fan_") ? "fan" : "switch";

//         const mainStateKey = `${board.board_id}_${deviceId}`;
//         const resKey = `${board.board_id}_${deviceId}_Res`;

//         const mainState = firebaseDeviceStates[mainStateKey] ?? board.devices[deviceId]?.command ?? 0;
//         const resState = firebaseDeviceStates[resKey] ?? board.devices[deviceId]?.status ?? mainState;

//         const isStateSynced = mainState === resState;
//         const isUpdating = !isStateSynced;

//         let speed = 0;
//         if (type === "fan" && [1, 2, 3].includes(mainState) && isStateSynced) {
//           speed = mainState;
//         }

//         devices.push({
//           id: deviceId,
//           boardId: board.board_id,
//           name: deviceId.replace("_", " "),
//           type,
//           status: mainState,
//           resStatus: resState,
//           isStateSynced,
//           isUpdating,
//           speed
//         });
//       });
//     });

//     return (
//       <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-3 md:p-4">
//         <div className="max-w-7xl mx-auto">
//           <div className="mb-6">
//             <button
//               onClick={() => setViewingRoom(null)}
//               className="flex items-center gap-2 text-slate-600 hover:text-slate-800 mb-4 transition-colors"
//             >
//               <ArrowLeft size={20} />
//               <span className="font-medium">Back to Rooms</span>
//             </button>

//             <div className="flex items-center justify-between">
//               <div>
//                 <h1 className="text-lg sm:text-lg md:text-lg font-bold text-teal-600 mb-0.5">
//                   {currentRoom.room_name}
//                 </h1>
//                 <p className="text-slate-600 text-sm sm:text-sm md:text-sm">
//                   {currentRoom.boards.length} Board{currentRoom.boards.length !== 1 ? 's' : ''}
//                 </p>
//               </div>

//               {/* Connection Status Indicator */}
//               <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold ${
//                 connectionStatus === 'connected'
//                   ? 'bg-green-100 text-green-700'
//                   : connectionStatus === 'error'
//                   ? 'bg-red-100 text-red-700'
//                   : 'bg-yellow-100 text-yellow-700'
//               }`}>
//                 <div className={`w-2 h-2 rounded-full ${
//                   connectionStatus === 'connected' 
//                     ? 'bg-green-500 animate-pulse' 
//                     : connectionStatus === 'error' 
//                     ? 'bg-red-500' 
//                     : 'bg-yellow-500 animate-pulse'
//                 }`} />
//                 <span>
//                   {connectionStatus === 'connected' 
//                     ? 'Live' 
//                     : connectionStatus === 'error' 
//                     ? 'Error' 
//                     : 'Connecting'}
//                 </span>
//               </div>
//             </div>
//           </div>

//           <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
//             <div className="bg-white rounded-xl p-5 shadow-sm">
//               <p className="text-slate-600 text-sm uppercase tracking-wide mb-1 font-medium">Total Devices</p>
//               <p className="text-3xl font-bold text-slate-800">{devices.length}</p>
//             </div>
//             <div className="bg-white rounded-xl p-5 shadow-sm">
//               <p className="text-green-600 text-sm uppercase tracking-wide mb-1 font-medium">Active Devices</p>
//               <p className="text-3xl font-bold text-green-700">
//                 {devices.filter(d => [1, 2, 3].includes(d.status)).length}
//               </p>
//             </div>
//             <div className="bg-white rounded-xl p-5 shadow-sm">
//               <p className="text-blue-600 text-sm uppercase tracking-wide mb-1 font-medium">Inactive Devices</p>
//               <p className="text-3xl font-bold text-blue-700">
//                 {devices.filter(d => ![1, 2, 3].includes(d.status)).length}
//               </p>
//             </div>
//           </div>

//           <div>
//             <h2 className="text-md font-semibold text-slate-800 mb-2">Device Controls</h2>
//             <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
//               {devices.map(device => {
//                 const isOn = [1, 2, 3].includes(device.status);
//                 const showYellowIndicator = device.isUpdating;
//                 const isSpeedUpdating = speedUpdating === device.id;

//                 return (
//                   <div
//                     key={`${device.boardId}_${device.id}`}
//                     className={`bg-white rounded-2xl p-5 transition-all duration-300 ease-in-out relative overflow-hidden ${
//                       isOn ? 'shadow-lg shadow-teal-500/20' : 'shadow-md'
//                     } ${
//                       showYellowIndicator ? 'opacity-90' : 'hover:shadow-xl hover:-translate-y-1.5'
//                     }`}
//                   >
//                     {showYellowIndicator && (
//                       <div className="absolute top-0 left-0 right-0 h-1 w-full overflow-hidden">
//                         <div className="h-full w-full bg-yellow-400 animate-pulse" />
//                       </div>
//                     )}

//                     <div className="flex items-start justify-between mb-4">
//                       <div className="flex items-center gap-4">
//                         <div className={`p-3.5 rounded-lg transition-colors duration-300 ${
//                           isOn ? "bg-teal-100 text-teal-600" : "bg-slate-100 text-slate-400"
//                         }`}>
//                           {getDeviceIcon(device.type)}
//                         </div>
//                         <div>
//                           <h3 className="font-semibold text-slate-800 text-lg">{device.name}</h3>
//                           <p className="text-sm text-slate-500 capitalize">{device.type}</p>
//                           <p className="text-xs text-slate-400">{getBoardName(device.boardId)}</p>
//                         </div>
//                       </div>
//                       <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
//                         showYellowIndicator
//                           ? "bg-yellow-100 text-yellow-700"
//                           : isOn ? "bg-green-100 text-green-700" : "bg-slate-100 text-slate-600"
//                       }`}>
//                         {showYellowIndicator ? "SYNCING" : (isOn ? "ON" : "OFF")}
//                       </span>
//                     </div>

//                     <div className="mt-6 pt-5 border-t border-slate-100">
//                       <div className="flex items-center justify-between mb-5">
//                         <span className="text-sm font-medium text-slate-700">
//                           {showYellowIndicator ? "Syncing state..." : (isOn ? "Device is ON" : "Device is OFF")}
//                         </span>

//                         <div className="relative w-12 h-7 flex items-center">
//                           {showYellowIndicator ? (
//                             <Loader2 size={24} className="animate-spin text-yellow-600" />
//                           ) : (
//                             <button
//                               onClick={() => toggleDevice(device.boardId, device.id, device.status)}
//                               disabled={showYellowIndicator}
//                               role="switch"
//                               aria-checked={isOn}
//                               className={`relative inline-flex h-7 w-12 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent 
//                                         transition-colors duration-200 ease-in-out group
//                                         focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-offset-2
//                                         ${isOn ? 'bg-teal-600' : 'bg-slate-200'}
//                                         ${showYellowIndicator ? 'cursor-not-allowed opacity-50' : 'hover:bg-opacity-80'}`}
//                             >
//                               <span
//                                 aria-hidden="true"
//                                 className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow ring-0 
//                                           transition duration-200 ease-in-out
//                                           ${isOn ? 'translate-x-5' : 'translate-x-0'}`}
//                               />
//                             </button>
//                           )}
//                         </div>
//                       </div>

//                       {device.type === 'fan' && isOn && device.isStateSynced && (
//                         <div className="mt-5 pt-5 border-t border-slate-100">
//                           <div className="flex items-center justify-between mb-3">
//                             <h4 className="text-sm font-medium text-slate-700">Fan Speed</h4>
//                             {isSpeedUpdating && <Loader2 size={16} className="animate-spin text-teal-600" />}
//                           </div>
//                           <div className="grid grid-cols-3 gap-2">
//                             <button
//                               onClick={() => toggleFanSpeed(device.boardId, device.id, 1)}
//                               disabled={isSpeedUpdating || showYellowIndicator}
//                               className={`w-full py-2.5 rounded-lg font-semibold text-sm transition-all ${
//                                 device.status === 1
//                                   ? 'bg-teal-600 text-white shadow-md'
//                                   : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
//                               } disabled:opacity-50 disabled:cursor-not-allowed`}
//                             >
//                               Slow
//                             </button>

//                             <button
//                               onClick={() => toggleFanSpeed(device.boardId, device.id, 2)}
//                               disabled={isSpeedUpdating || showYellowIndicator}
//                               className={`w-full py-2.5 rounded-lg font-semibold text-sm transition-all ${
//                                 device.status === 2
//                                   ? 'bg-teal-600 text-white shadow-md'
//                                   : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
//                               } disabled:opacity-50 disabled:cursor-not-allowed`}
//                             >
//                               Medium
//                             </button>

//                             <button
//                               onClick={() => toggleFanSpeed(device.boardId, device.id, 3)}
//                               disabled={isSpeedUpdating || showYellowIndicator}
//                               className={`w-full py-2.5 rounded-lg font-semibold text-sm transition-all ${
//                                 device.status === 3
//                                   ? 'bg-teal-600 text-white shadow-md'
//                                   : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
//                               } disabled:opacity-50 disabled:cursor-not-allowed`}
//                             >
//                               High
//                             </button>
//                           </div>
//                         </div>
//                       )}
//                     </div>
//                   </div>
//                 );
//               })}
//             </div>
//           </div>
//         </div>
//       </div>
//     );
//   }

//   // ROOMS LIST VIEW
//   return (
//     <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-3 md:p-4">
//       <div className="max-w-7xl mx-auto space-y-6">
//         {error && (
//           <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded-lg flex items-center gap-3">
//             <AlertCircle className="text-red-500" size={20} />
//             <p className="text-red-700 flex-1">{error}</p>
//             <button onClick={() => dispatch(clearError())} className="text-red-500 hover:text-red-700">
//               <X size={20} />
//             </button>
//           </div>
//         )}

//         {success && (
//           <div className="bg-green-50 border-l-4 border-green-500 p-4 rounded-lg flex items-center gap-3">
//             <CheckCircle className="text-green-500" size={20} />
//             <p className="text-green-700 flex-1">Operation completed successfully!</p>
//             <button onClick={() => dispatch(clearSuccess())} className="text-green-500 hover:text-green-700">
//               <X size={20} />
//             </button>
//           </div>
//         )}

//         <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
//           <div>
//             <h1 className="text-lg sm:text-lg md:text-lg font-bold text-teal-600 mb-0.5">
//               Room Management
//             </h1>
//             <p className="text-slate-600 text-sm sm:text-sm md:text-sm">
//               Track and control devices by room
//             </p>
//           </div>
//           <div>
//             <button
//               onClick={() => setShowModal(true)}
//               disabled={loading}
//               className="bg-gradient-to-r from-teal-500 to-teal-600 hover:from-teal-600 hover:to-teal-700 text-white 
//                          px-3 sm:px-4 md:px-6 py-2 sm:py-2.5 md:py-3 rounded-xl flex items-center gap-2 transition-all 
//                          shadow-lg shadow-teal-500/50 hover:shadow-xl hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed 
//                          text-sm sm:text-base md:text-lg font-semibold"
//             >
//               {loading ? <Loader2 size={20} className="animate-spin" /> : <Plus size={20} />}
//               <span>Add New Room</span>
//             </button>
//           </div>
//         </div>

//         {loading && rooms.length === 0 ? (
//           <div className="flex justify-center items-center py-20">
//             <Loader2 className="animate-spin text-teal-600" size={48} />
//           </div>
//         ) : (
//           <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
//             {rooms.length === 0 ? (
//               <div className="col-span-full bg-white rounded-2xl p-12 text-center shadow-sm">
//                 <div className="max-w-md mx-auto">
//                   <div className="w-20 h-20 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
//                     <Plus size={40} className="text-slate-400" />
//                   </div>
//                   <h3 className="text-xl font-semibold text-slate-800 mb-2">No rooms yet</h3>
//                   <p className="text-slate-600 mb-6">Get started by creating your first room</p>
//                   <button
//                     onClick={() => setShowModal(true)}
//                     className="bg-teal-500 hover:bg-teal-600 text-white px-6 py-3 rounded-xl inline-flex items-center gap-2 transition-colors">
//                     <Plus size={20} />
//                     Create Room
//                   </button>
//                 </div>
//               </div>
//             ) : (
//               rooms.map(room => (
//                 <div key={room.roomId} className="bg-white rounded-2xl p-4 shadow-sm hover:shadow-lg transition-all">
//                   <div className="flex justify-between items-start mb-4">
//                     <div className="flex items-center gap-4">
//                       <div className="bg-gradient-to-br from-purple-100 to-purple-200 p-3 rounded-xl">
//                         <Layers className="text-purple-600" size={24} />
//                       </div>
//                       <div>
//                         <h2 className="text-sm font-semibold text-slate-800">{room.room_name}</h2>
//                         <p className="text-slate-600 text-sm">{room.total_devices} devices</p>
//                       </div>
//                     </div>
//                     <div className="flex gap-2">
//                       <button
//                         onClick={() => handleEdit(room)}
//                         disabled={loading}
//                         className="p-2 text-teal-600 hover:bg-teal-50 rounded-lg transition-colors disabled:opacity-50"
//                         title="Edit Room">
//                         <Edit2 size={18} />
//                       </button>
//                       <button
//                         onClick={() => deleteRoomHandler(room.roomId)}
//                         disabled={loading}
//                         className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-50"
//                         title="Delete Room">
//                         <Trash2 size={18} />
//                       </button>
//                     </div>
//                   </div>

//                   <div className="space-y-4">
//                     <div className="bg-blue-50 p-4 rounded-xl">
//                       <p className="text-sm uppercase font-semibold text-blue-700 mb-1">Active Devices</p>
//                       <p className="text-xs tracking-wide font-medium">{room.active_devices} / {room.total_devices}</p>
//                     </div>
//                   </div>

//                   <button
//                     onClick={() => setViewingRoom(room.roomId)}
//                     className="w-full mt-6 bg-gradient-to-r from-teal-500 to-teal-600 hover:from-teal-600 hover:to-teal-700 text-white py-3 rounded-xl flex items-center justify-center gap-2 transition-all shadow-lg shadow-teal-500/30 hover:shadow-xl font-semibold">
//                     Control Devices
//                     <span>→</span>
//                   </button>
//                 </div>
//               ))
//             )}
//           </div>
//         )}

//         {showModal && (
//           <div className="fixed inset-0 bg-black/40 bg-opacity-50 flex items-center justify-center p-4 z-50 backdrop-blur-sm">
//             <div className="bg-white rounded-xl w-full max-w-4xl max-h-[90vh] overflow-hidden shadow-2xl">
//               <div className="bg-gradient-to-r from-slate-700 to-slate-900 text-white px-6 py-5 flex justify-between items-center">
//                 <h2 className="text-2xl font-bold">{editMode ? 'Edit Room' : 'Add New Room'}</h2>
//                 <button onClick={handleClose} className="hover:bg-white/20 p-2 rounded-lg transition-colors">
//                   <X size={24} />
//                 </button>
//               </div>

//               <div className="p-6 overflow-y-auto max-h-[calc(90vh-180px)]">
//                 <div className="space-y-5">
//                   <div>
//                     <label className="block text-slate-700 font-semibold mb-2">
//                       Room Name <span className="text-red-500">*</span>
//                     </label>
//                     <input
//                       type="text"
//                       value={roomName}
//                       onChange={(e) => setRoomName(e.target.value)}
//                       placeholder="e.g., Living Room"
//                       className={`w-full px-4 py-3 border-2 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 transition-all ${
//                         errors.roomName ? 'border-red-500' : 'border-slate-200'
//                       }`}
//                     />
//                     {errors.roomName && <p className="text-red-500 text-sm mt-1">{errors.roomName}</p>}
//                   </div>

//                   <div className="border-t-2 border-slate-200 pt-5">
//                     <div className="flex justify-between items-center mb-4">
//                       <label className="block text-slate-700 font-semibold">
//                         Boards <span className="text-red-500">*</span>
//                       </label>
//                       <button
//                         onClick={addBoard}
//                         className="flex items-center gap-2 bg-teal-500 hover:bg-teal-600 text-white px-4 py-2 rounded-lg transition-colors"
//                       >
//                         <Plus size={16} />
//                         Add Board
//                       </button>
//                     </div>
//                     {errors.boards && <p className="text-red-500 text-sm mb-2">{errors.boards}</p>}

//                     <div className="space-y-4">
//                       {selectedBoards.map((board, boardIndex) => (
//                         <div key={boardIndex} className="bg-slate-50 p-4 rounded-xl border-2 border-slate-200">
//                           <div className="flex justify-between items-start mb-4">
//                             <h3 className="font-semibold text-slate-800">Board {boardIndex + 1}</h3>
//                             {selectedBoards.length > 1 && (
//                               <button
//                                 onClick={() => removeBoard(boardIndex)}
//                                 className="text-red-600 hover:bg-red-50 p-1 rounded transition-colors"
//                               >
//                                 <X size={20} />
//                               </button>
//                             )}
//                           </div>

//                           <div className="mb-4">
//                             <select
//                               value={board.board_id}
//                               onChange={(e) => updateBoardId(boardIndex, e.target.value)}
//                               className={`w-full px-4 py-3 border-2 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 transition-all ${
//                                 errors[`board_${boardIndex}`] ? 'border-red-500' : 'border-slate-200'
//                               }`}
//                             >
//                               <option value="">Choose a board</option>
//                               {boards.map(b => (
//                                 <option key={b.boardId} value={b.boardId}>
//                                   {b.board_name} - {b.switches} Switches, {b.fans} Fans
//                                 </option>
//                               ))}
//                             </select>
//                             {errors[`board_${boardIndex}`] && (
//                               <p className="text-red-500 text-sm mt-1">{errors[`board_${boardIndex}`]}</p>
//                             )}
//                           </div>

//                           {board.board_id && (
//                             <>
//                               <div className="relative mb-3">
//                                 <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" size={20} />
//                                 <input
//                                   type="text"
//                                   value={searchQuery}
//                                   onChange={(e) => setSearchQuery(e.target.value)}
//                                   placeholder="Search devices..."
//                                   className="w-full pl-10 pr-4 py-2.5 border-2 border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
//                                 />
//                               </div>

//                               <div className="max-h-48 overflow-y-auto bg-white rounded-xl p-3 space-y-2">
//                                 {getAvailableDevices(board.board_id).map(device => (
//                                   <div
//                                     key={device.id}
//                                     onClick={() => toggleDeviceSelection(boardIndex, device)}
//                                     className={`flex items-center justify-between p-3 rounded-lg cursor-pointer transition-all ${
//                                       isDeviceSelected(boardIndex, device.id)
//                                         ? 'bg-teal-100 border-2 border-teal-500'
//                                         : 'bg-slate-50 border-2 border-slate-200 hover:border-teal-300'
//                                     }`}
//                                   >
//                                     <div className="flex items-center gap-3">
//                                       <div className={`p-2 rounded-lg ${
//                                         isDeviceSelected(boardIndex, device.id)
//                                           ? 'bg-teal-200 text-teal-700'
//                                           : 'bg-slate-200 text-slate-600'
//                                       }`}>
//                                         {getDeviceIcon(device.type)}
//                                       </div>
//                                       <div>
//                                         <p className="font-semibold text-slate-800">{device.name}</p>
//                                         <p className="text-xs text-slate-500 capitalize">{device.type}</p>
//                                       </div>
//                                     </div>
//                                     <div className={`w-5 h-5 rounded border-2 flex items-center justify-center ${
//                                       isDeviceSelected(boardIndex, device.id)
//                                         ? 'bg-teal-500 border-teal-500'
//                                         : 'border-slate-300'
//                                     }`}>
//                                       {isDeviceSelected(boardIndex, device.id) && (
//                                         <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
//                                           <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
//                                         </svg>
//                                       )}
//                                     </div>
//                                   </div>
//                                 ))}
//                               </div>
//                               {errors[`devices_${boardIndex}`] && (
//                                 <p className="text-red-500 text-sm mt-2">{errors[`devices_${boardIndex}`]}</p>
//                               )}
//                             </>
//                           )}
//                         </div>
//                       ))}
//                     </div>
//                   </div>
//                 </div>
//               </div>

//               <div className="bg-slate-50 px-6 py-4 flex flex-col-reverse sm:flex-row gap-3 sm:justify-end border-t-2 border-slate-200">
//                 <button
//                   onClick={handleClose}
//                   disabled={loading}
//                   className="px-6 py-3 border-2 border-slate-300 text-slate-700 rounded-xl hover:bg-slate-100 transition-colors font-semibold disabled:opacity-50">
//                   Cancel
//                 </button>
//                 <button
//                   onClick={handleSave}
//                   disabled={loading}
//                   className="bg-gradient-to-r from-teal-500 to-teal-600 hover:from-teal-600 hover:to-teal-700 text-white px-6 py-3 rounded-xl flex items-center justify-center gap-2 transition-all shadow-lg shadow-teal-500/30 font-semibold hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed">
//                   {loading ? (
//                     <Loader2 size={20} className="animate-spin" />
//                   ) : editMode ? (
//                     <Edit2 size={20} />
//                   ) : (
//                     <Plus size={20} />
//                   )}
//                   {editMode ? 'Update Room' : 'Save Room'}
//                 </button>
//               </div>
//             </div>
//           </div>
//         )}
//       </div>
//     </div>
//   );
// };

// export default Rooms;





// import React, { useState, useEffect, useRef } from "react";
// import { useDispatch, useSelector } from 'react-redux';
// import { Layers, Edit2, Trash2, Plus, X, Search, Lightbulb, Fan, Wind, ArrowLeft, Loader2, AlertCircle, CheckCircle } from 'lucide-react';
// import {
//   fetchRooms,
//   fetchRoomById,
//   createRoom,
//   updateRoom,
//   deleteRoom,
//   updateDeviceState,
//   fetchBoards,
//   clearError,
//   clearSuccess,
//   clearCurrentRoom,
//   toggleDeviceInRoomOptimistic,
//   clearDeviceUpdating
// } from "../components/redux/slices/roomSlice";

// import { database } from "../config/firebase";
// import { ref, onValue, off, update } from "firebase/database";

// const Rooms = () => {
//   const dispatch = useDispatch();

//   // Redux state
//   const { rooms, boards, currentRoom, loading, error, success, deviceUpdating } = useSelector(state => state.rooms);

//   // Local UI state
//   const [showModal, setShowModal] = useState(false);
//   const [editMode, setEditMode] = useState(false);
//   const [currentRoomId, setCurrentRoomId] = useState(null);
//   const [roomName, setRoomName] = useState('');
//   const [selectedBoards, setSelectedBoards] = useState([]);
//   const [searchQuery, setSearchQuery] = useState('');
//   const [errors, setErrors] = useState({});
//   const [viewingRoom, setViewingRoom] = useState(null);
//   const [speedUpdating, setSpeedUpdating] = useState(null);

//   // Firebase real-time state - now tracks multiple boards
//   const [firebaseDeviceStates, setFirebaseDeviceStates] = useState({});
//   const [previousFirebaseStates, setPreviousFirebaseStates] = useState({});
//   const [connectionStatus, setConnectionStatus] = useState('connecting');

//   // Track pending commands with timeout
//   const pendingCommandsRef = useRef({});
//   const timeoutRefs = useRef({});

//   const userId = localStorage.getItem("userId");

//   // Fetch boards and rooms on mount
//   useEffect(() => {
//     dispatch(fetchBoards());
//     dispatch(fetchRooms());
//   }, [dispatch]);

//   // Auto-clear success message
//   useEffect(() => {
//     if (success) {
//       const timer = setTimeout(() => {
//         dispatch(clearSuccess());
//       }, 3000);
//       return () => clearTimeout(timer);
//     }
//   }, [success, dispatch]);

//   // Auto-clear error message
//   useEffect(() => {
//     if (error) {
//       const timer = setTimeout(() => {
//         dispatch(clearError());
//       }, 5000);
//       return () => clearTimeout(timer);
//     }
//   }, [error, dispatch]);

//   // Fetch current room when viewing
//   useEffect(() => {
//     if (viewingRoom) {
//       dispatch(fetchRoomById(viewingRoom));
//       return () => {
//         dispatch(clearCurrentRoom());
//       };
//     }
//   }, [viewingRoom, dispatch]);

//   // Cleanup timeouts on unmount
//   useEffect(() => {
//     return () => {
//       Object.values(timeoutRefs.current).forEach(timeout => clearTimeout(timeout));
//       timeoutRefs.current = {};
//       pendingCommandsRef.current = {};
//     };
//   }, []);

//   // Firebase real-time listener for multiple boards
//   useEffect(() => {
//     if (!viewingRoom || !currentRoom || !currentRoom.boards) return;

//     setConnectionStatus("connecting");

//     const listeners = [];
//     const allDeviceStates = {};

//     currentRoom.boards.forEach(board => {
//       const boardPath = `users/${userId}/${board.board_id}`;
//       const boardRef = ref(database, boardPath);

//       const unsubscribe = onValue(
//         boardRef,
//         (snapshot) => {
//           if (snapshot.exists()) {
//             const boardData = snapshot.val();
//             // Store with board_id prefix to avoid conflicts
//             Object.keys(boardData).forEach(key => {
//               allDeviceStates[`${board.board_id}_${key}`] = boardData[key];
//             });
//             setFirebaseDeviceStates({...allDeviceStates});
//             setConnectionStatus("connected");
//           }
//         },
//         (error) => {
//           console.error("Firebase listener error:", error);
//           setConnectionStatus("error");
//         }
//       );

//       listeners.push({ ref: boardRef, unsubscribe });
//     });

//     return () => {
//       listeners.forEach(({ ref: boardRef }) => {
//         off(boardRef);
//       });
//       setFirebaseDeviceStates({});
//       setPreviousFirebaseStates({});
//       Object.values(timeoutRefs.current).forEach(timeout => clearTimeout(timeout));
//       timeoutRefs.current = {};
//       pendingCommandsRef.current = {};
//     };
//   }, [viewingRoom, currentRoom, userId]);

//   // Check for Res response and clear pending commands
//   useEffect(() => {
//     if (!currentRoom || !currentRoom.boards) return;

//     currentRoom.boards.forEach(board => {
//       Object.keys(board.devices || {}).forEach(deviceName => {
//         const resDeviceName = `${deviceName}_Res`;
//         const mainStateKey = `${board.board_id}_${deviceName}`;
//         const resStateKey = `${board.board_id}_${resDeviceName}`;
//         const pendingKey = `${board.board_id}_${deviceName}`;

//         const currentMainState = firebaseDeviceStates[mainStateKey];
//         const currentResState = firebaseDeviceStates[resStateKey];

//         // If Res state matches the main state, clear pending command
//         if (pendingCommandsRef.current[pendingKey] && currentMainState === currentResState) {
//           console.log(`✅ Response received for ${deviceName}, clearing timeout`);

//           // Clear timeout
//           if (timeoutRefs.current[pendingKey]) {
//             clearTimeout(timeoutRefs.current[pendingKey]);
//             delete timeoutRefs.current[pendingKey];
//           }

//           // Clear pending command
//           delete pendingCommandsRef.current[pendingKey];
//         }
//       });
//     });
//   }, [firebaseDeviceStates, currentRoom]);

//   // Detect manual changes in Res field and sync to main state
//   useEffect(() => {
//     if (!currentRoom || !currentRoom.boards || Object.keys(previousFirebaseStates).length === 0) {
//       setPreviousFirebaseStates({...firebaseDeviceStates});
//       return;
//     }

//     currentRoom.boards.forEach(board => {
//       Object.keys(board.devices || {}).forEach(deviceName => {
//         const resDeviceName = `${deviceName}_Res`;
//         const mainStateKey = `${board.board_id}_${deviceName}`;
//         const resStateKey = `${board.board_id}_${resDeviceName}`;
//         const pendingKey = `${board.board_id}_${deviceName}`;

//         const currentMainState = firebaseDeviceStates[mainStateKey];
//         const currentResState = firebaseDeviceStates[resStateKey];
//         const previousResState = previousFirebaseStates[resStateKey];

//         // Check if Res state changed (manual change detected)
//         // AND this is not a pending web command
//         if (
//           currentResState !== undefined &&
//           previousResState !== undefined &&
//           currentResState !== previousResState &&
//           !pendingCommandsRef.current[pendingKey]
//         ) {
//           console.log(`🔧 Manual change detected in ${resDeviceName}: ${previousResState} -> ${currentResState}`);

//           // Only update main state if it doesn't match the new Res state
//           if (currentMainState !== currentResState) {
//             console.log(`🔄 Syncing ${deviceName} from ${currentMainState} to ${currentResState}`);

//             const boardPath = `users/${userId}/${board.board_id}`;
//             const boardRef = ref(database, boardPath);

//             // Update main state in Firebase directly
//             update(boardRef, {
//               [deviceName]: currentResState
//             }).then(() => {
//               console.log(`✅ Successfully synced ${deviceName} to ${currentResState}`);
//             }).catch((error) => {
//               console.error(`❌ Failed to sync ${deviceName}:`, error);
//             });
//           }
//         }
//       });
//     });

//     // Update previous states after processing
//     setPreviousFirebaseStates({...firebaseDeviceStates});
//   }, [firebaseDeviceStates, currentRoom, userId, previousFirebaseStates]);

//   // Auto-clear updating status when states match
//   useEffect(() => {
//     if (currentRoom && currentRoom.boards) {
//       Object.keys(deviceUpdating).forEach(deviceName => {
//         // Find which board this device belongs to
//         const deviceBoard = currentRoom.boards.find(b => 
//           b.devices && b.devices[deviceName]
//         );

//         if (deviceBoard) {
//           const resDeviceName = `${deviceName}_Res`;
//           const mainStateKey = `${deviceBoard.board_id}_${deviceName}`;
//           const resStateKey = `${deviceBoard.board_id}_${resDeviceName}`;

//           const mainState = firebaseDeviceStates[mainStateKey] ?? deviceBoard.devices[deviceName]?.command;
//           const resState = firebaseDeviceStates[resStateKey] ?? deviceBoard.devices[deviceName]?.status;

//           if (mainState === resState) {
//             dispatch(clearDeviceUpdating({ deviceName }));
//           }
//         }
//       });
//     }
//   }, [firebaseDeviceStates, currentRoom, deviceUpdating, dispatch]);

//   const getAvailableDevices = (boardId) => {
//     if (!boardId) return [];

//     const board = boards.find(b => b.boardId === boardId);
//     if (!board) return [];

//     const fanKeys = board.fanKeys || Object.keys(board).filter(
//       key => key.startsWith("Fan_") && !key.endsWith("_Res")
//     );

//     const switchKeys = board.switchKeys || Object.keys(board).filter(
//       key => key.startsWith("Switch_") && !key.endsWith("_Res")
//     );

//     const devices = [
//       ...fanKeys.map(key => ({
//         id: key,
//         name: key.replace("_", " "),
//         type: "fan",
//         category: "fans",
//       })),
//       ...switchKeys.map(key => ({
//         id: key,
//         name: key.replace("_", " "),
//         type: "switch",
//         category: "switches",
//       }))
//     ];

//     return devices.filter(device =>
//       device.name.toLowerCase().includes(searchQuery.toLowerCase())
//     );
//   };

//   const toggleDeviceSelection = (boardIndex, device) => {
//     const newBoards = [...selectedBoards];
//     const board = newBoards[boardIndex];

//     if (!board.devices) {
//       board.devices = [];
//     }

//     const exists = board.devices.includes(device.id);

//     if (exists) {
//       board.devices = board.devices.filter(id => id !== device.id);
//     } else {
//       board.devices.push(device.id);
//     }

//     setSelectedBoards(newBoards);
//   };

//   const isDeviceSelected = (boardIndex, deviceId) => {
//     return selectedBoards[boardIndex]?.devices?.includes(deviceId) || false;
//   };

//   const addBoard = () => {
//     setSelectedBoards([...selectedBoards, { board_id: '', devices: [] }]);
//   };

//   const removeBoard = (index) => {
//     setSelectedBoards(selectedBoards.filter((_, i) => i !== index));
//   };

//   const updateBoardId = (index, boardId) => {
//     const newBoards = [...selectedBoards];
//     newBoards[index] = { board_id: boardId, devices: [] };
//     setSelectedBoards(newBoards);
//   };

//   const validateForm = () => {
//     const newErrors = {};
//     if (!roomName.trim()) newErrors.roomName = 'Room name is required';
//     if (selectedBoards.length === 0) newErrors.boards = 'Please add at least one board';

//     selectedBoards.forEach((board, index) => {
//       if (!board.board_id) {
//         newErrors[`board_${index}`] = 'Please select a board';
//       }
//       if (!board.devices || board.devices.length === 0) {
//         newErrors[`devices_${index}`] = 'Please select at least one device';
//       }
//     });

//     setErrors(newErrors);
//     return Object.keys(newErrors).length === 0;
//   };

//   const handleSave = async () => {
//     if (!validateForm()) return;

//     try {
//       if (editMode) {
//         await dispatch(updateRoom({
//           id: currentRoomId,
//           data: {
//             room_name: roomName,
//             boards: selectedBoards
//           }
//         })).unwrap();
//       } else {
//         await dispatch(createRoom({
//           room_name: roomName,
//           boards: selectedBoards
//         })).unwrap();
//       }

//       dispatch(fetchRooms());
//       handleClose();
//     } catch (err) {
//       console.error("Save failed:", err);
//     }
//   };

//   const handleClose = () => {
//     setShowModal(false);
//     setEditMode(false);
//     setCurrentRoomId(null);
//     setRoomName('');
//     setSelectedBoards([]);
//     setSearchQuery('');
//     setErrors({});
//   };

//   const handleEdit = async (room) => {
//     try {
//       const roomDetails = await dispatch(fetchRoomById(room.roomId)).unwrap();

//       setEditMode(true);
//       setCurrentRoomId(room.roomId);
//       setRoomName(roomDetails.room_name);

//       // Transform boards data for editing
//       const boardsData = roomDetails.boards.map(board => ({
//         board_id: board.board_id,
//         devices: Object.keys(board.devices || {})
//       }));

//       setSelectedBoards(boardsData);
//       setShowModal(true);
//     } catch (err) {
//       console.error("EDIT FAILED:", err);
//     }
//   };

//   const deleteRoomHandler = async (roomId) => {
//     if (window.confirm('Are you sure you want to delete this room?')) {
//       try {
//         await dispatch(deleteRoom(roomId)).unwrap();
//       } catch (err) {
//         console.error('Failed to delete room:', err);
//       }
//     }
//   };

//   const toggleDevice = async (boardId, deviceId, currentState) => {
//     const newState = currentState === 1 ? 0 : 1;
//     const pendingKey = `${boardId}_${deviceId}`;
//     const mainStateKey = `${boardId}_${deviceId}`;

//     // Store the original state for reverting
//     const originalState = firebaseDeviceStates[mainStateKey] ?? currentState;

//     // Mark this as a pending command
//     pendingCommandsRef.current[pendingKey] = {
//       originalState: originalState,
//       newState: newState,
//       timestamp: Date.now()
//     };

//     console.log(`⏳ Setting pending command for ${deviceId}: ${originalState} -> ${newState}`);

//     dispatch(toggleDeviceInRoomOptimistic({ deviceName: deviceId }));

//     try {
//       await dispatch(updateDeviceState({
//         roomId: viewingRoom,
//         boardId: boardId,
//         deviceName: deviceId,
//         state: newState
//       })).unwrap();

//       // Set 10-second timeout for reverting if no Res response
//       timeoutRefs.current[pendingKey] = setTimeout(() => {
//         if (pendingCommandsRef.current[pendingKey]) {
//           console.log(`⚠️ No response for ${deviceId} after 10 seconds, reverting to ${originalState}`);

//           const boardPath = `users/${userId}/${boardId}`;
//           const boardRef = ref(database, boardPath);

//           // Revert to original state
//           update(boardRef, {
//             [deviceId]: originalState
//           }).then(() => {
//             console.log(`↩️ Successfully reverted ${deviceId} to ${originalState}`);
//             delete pendingCommandsRef.current[pendingKey];
//             delete timeoutRefs.current[pendingKey];
//           }).catch((error) => {
//             console.error(`❌ Failed to revert ${deviceId}:`, error);
//           });
//         }
//       }, 10000); // 10 seconds

//     } catch (err) {
//       console.error("Device toggle failed:", err);
//       delete pendingCommandsRef.current[pendingKey];
//       if (timeoutRefs.current[pendingKey]) {
//         clearTimeout(timeoutRefs.current[pendingKey]);
//         delete timeoutRefs.current[pendingKey];
//       }
//     }
//   };

//   const toggleFanSpeed = async (boardId, deviceId, newSpeed) => {
//     setSpeedUpdating(deviceId);
//     const pendingKey = `${boardId}_${deviceId}`;
//     const mainStateKey = `${boardId}_${deviceId}`;

//     // Store the original state for reverting
//     const originalState = firebaseDeviceStates[mainStateKey];

//     // Mark this as a pending command
//     pendingCommandsRef.current[pendingKey] = {
//       originalState: originalState,
//       newState: newSpeed,
//       timestamp: Date.now()
//     };

//     console.log(`⏳ Setting pending fan speed command for ${deviceId}: ${originalState} -> ${newSpeed}`);

//     try {
//       await dispatch(updateDeviceState({
//         roomId: viewingRoom,
//         boardId: boardId,
//         deviceName: deviceId,
//         state: newSpeed
//       })).unwrap();

//       // Set 10-second timeout for reverting if no Res response
//       timeoutRefs.current[pendingKey] = setTimeout(() => {
//         if (pendingCommandsRef.current[pendingKey]) {
//           console.log(`⚠️ No response for ${deviceId} speed after 10 seconds, reverting to ${originalState}`);

//           const boardPath = `users/${userId}/${boardId}`;
//           console.log("boardPath", boardPath)
//           const boardRef = ref(database, boardPath);

//           // Revert to original state
//           update(boardRef, {
//             [deviceId]: originalState
//           }).then(() => {
//             console.log(`↩️ Successfully reverted ${deviceId} speed to ${originalState}`);
//             delete pendingCommandsRef.current[pendingKey];
//             delete timeoutRefs.current[pendingKey];
//           }).catch((error) => {
//             console.error(`❌ Failed to revert ${deviceId} speed:`, error);
//           });
//         }
//       }, 10000); // 10 seconds

//     } catch (err) {
//       console.error("Failed to update fan speed:", err);
//       delete pendingCommandsRef.current[pendingKey];
//       if (timeoutRefs.current[pendingKey]) {
//         clearTimeout(timeoutRefs.current[pendingKey]);
//         delete timeoutRefs.current[pendingKey];
//       }
//     } finally {
//       setTimeout(() => setSpeedUpdating(null), 400);
//     }
//   };

//   const getDeviceIcon = (type) => {
//     switch (type) {
//       case 'fan':
//         return <Fan size={20} />;
//       case 'curtain':
//         return <Wind size={20} />;
//       default:
//         return <Lightbulb size={20} />;
//     }
//   };

//   const getBoardName = (boardId) => {
//     const board = boards.find(b => b.boardId === boardId);
//     return board ? board.board_name : boardId;
//   };

//   // ROOM DETAILS VIEW
//   if (viewingRoom) {
//     if (loading || !currentRoom) {
//       return (
//         <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 flex items-center justify-center">
//           <Loader2 className="animate-spin text-teal-600" size={48} />
//         </div>
//       );
//     }

//     // Collect all devices from all boards
//     const devices = [];

//     currentRoom.boards.forEach(board => {
//       Object.keys(board.devices || {}).forEach(deviceId => {
//         const type = deviceId.startsWith("Fan_") ? "fan" : "switch";

//         const mainStateKey = `${board.board_id}_${deviceId}`;
//         const resKey = `${board.board_id}_${deviceId}_Res`;

//         const mainState = firebaseDeviceStates[mainStateKey] ?? board.devices[deviceId]?.command ?? 0;
//         const resState = firebaseDeviceStates[resKey] ?? board.devices[deviceId]?.status ?? mainState;

//         const isStateSynced = mainState === resState;
//         const isUpdating = !isStateSynced;

//         let speed = 0;
//         if (type === "fan" && [1, 2, 3].includes(mainState) && isStateSynced) {
//           speed = mainState;
//         }

//         devices.push({
//           id: deviceId,
//           boardId: board.board_id,
//           name: deviceId.replace("_", " "),
//           type,
//           status: mainState,
//           resStatus: resState,
//           isStateSynced,
//           isUpdating,
//           speed
//         });
//       });
//     });

//     return (
//       <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-3 md:p-4">
//         <div className="max-w-7xl mx-auto">
//           <div className="mb-6">
//             <button
//               onClick={() => setViewingRoom(null)}
//               className="flex items-center gap-2 text-slate-600 hover:text-slate-800 mb-4 transition-colors"
//             >
//               <ArrowLeft size={20} />
//               <span className="font-medium">Back to Rooms</span>
//             </button>

//             <div className="flex items-center justify-between">
//               <div>
//                 <h1 className="text-lg sm:text-lg md:text-lg font-bold text-teal-600 mb-0.5">
//                   {currentRoom.room_name}
//                 </h1>
//                 <p className="text-slate-600 text-sm sm:text-sm md:text-sm">
//                   {currentRoom.boards.length} Board{currentRoom.boards.length !== 1 ? 's' : ''}
//                 </p>
//               </div>

//               {/* Connection Status Indicator */}
//               <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold ${
//                 connectionStatus === 'connected'
//                   ? 'bg-green-100 text-green-700'
//                   : connectionStatus === 'error'
//                   ? 'bg-red-100 text-red-700'
//                   : 'bg-yellow-100 text-yellow-700'
//               }`}>
//                 <div className={`w-2 h-2 rounded-full ${
//                   connectionStatus === 'connected' 
//                     ? 'bg-green-500 animate-pulse' 
//                     : connectionStatus === 'error' 
//                     ? 'bg-red-500' 
//                     : 'bg-yellow-500 animate-pulse'
//                 }`} />
//                 <span>
//                   {connectionStatus === 'connected' 
//                     ? 'Live' 
//                     : connectionStatus === 'error' 
//                     ? 'Error' 
//                     : 'Connecting'}
//                 </span>
//               </div>
//             </div>
//           </div>

//           <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
//             <div className="bg-white rounded-xl p-5 shadow-sm">
//               <p className="text-slate-600 text-sm uppercase tracking-wide mb-1 font-medium">Total Devices</p>
//               <p className="text-3xl font-bold text-slate-800">{devices.length}</p>
//             </div>
//             <div className="bg-white rounded-xl p-5 shadow-sm">
//               <p className="text-green-600 text-sm uppercase tracking-wide mb-1 font-medium">Active Devices</p>
//               <p className="text-3xl font-bold text-green-700">
//                 {devices.filter(d => [1, 2, 3].includes(d.status)).length}
//               </p>
//             </div>
//             <div className="bg-white rounded-xl p-5 shadow-sm">
//               <p className="text-blue-600 text-sm uppercase tracking-wide mb-1 font-medium">Inactive Devices</p>
//               <p className="text-3xl font-bold text-blue-700">
//                 {devices.filter(d => ![1, 2, 3].includes(d.status)).length}
//               </p>
//             </div>
//           </div>

//           <div>
//             <h2 className="text-md font-semibold text-slate-800 mb-2">Device Controls</h2>
//             <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
//               {devices.map(device => {
//                 const isOn = [1, 2, 3].includes(device.status);
//                 const showYellowIndicator = device.isUpdating;
//                 const isSpeedUpdating = speedUpdating === device.id;

//                 return (
//                   <div
//                     key={`${device.boardId}_${device.id}`}
//                     className={`bg-white rounded-2xl p-5 transition-all duration-300 ease-in-out relative overflow-hidden ${
//                       isOn ? 'shadow-lg shadow-teal-500/20' : 'shadow-md'
//                     } ${
//                       showYellowIndicator ? 'opacity-90' : 'hover:shadow-xl hover:-translate-y-1.5'
//                     }`}
//                   >
//                     {showYellowIndicator && (
//                       <div className="absolute top-0 left-0 right-0 h-1 w-full overflow-hidden">
//                         <div className="h-full w-full bg-yellow-400 animate-pulse" />
//                       </div>
//                     )}

//                     <div className="flex items-start justify-between mb-4">
//                       <div className="flex items-center gap-4">
//                         <div className={`p-3.5 rounded-lg transition-colors duration-300 ${
//                           isOn ? "bg-teal-100 text-teal-600" : "bg-slate-100 text-slate-400"
//                         }`}>
//                           {getDeviceIcon(device.type)}
//                         </div>
//                         <div>
//                           <h3 className="font-semibold text-slate-800 text-lg">{device.name}</h3>
//                           <p className="text-sm text-slate-500 capitalize">{device.type}</p>
//                           <p className="text-xs text-slate-400">{getBoardName(device.boardId)}</p>
//                         </div>
//                       </div>
//                       <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${
//                         showYellowIndicator
//                           ? "bg-yellow-100 text-yellow-700"
//                           : isOn ? "bg-green-100 text-green-700" : "bg-slate-100 text-slate-600"
//                       }`}>
//                         {showYellowIndicator ? "SYNCING" : (isOn ? "ON" : "OFF")}
//                       </span>
//                     </div>

//                     <div className="mt-6 pt-5 border-t border-slate-100">
//                       <div className="flex items-center justify-between mb-5">
//                         <span className="text-sm font-medium text-slate-700">
//                           {showYellowIndicator ? "Syncing state..." : (isOn ? "Device is ON" : "Device is OFF")}
//                         </span>

//                         <div className="relative w-12 h-7 flex items-center">
//                           {showYellowIndicator ? (
//                             <Loader2 size={24} className="animate-spin text-yellow-600" />
//                           ) : (
//                             <button
//                               onClick={() => toggleDevice(device.boardId, device.id, device.status)}
//                               disabled={showYellowIndicator}
//                               role="switch"
//                               aria-checked={isOn}
//                               className={`relative inline-flex h-7 w-12 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent 
//                                         transition-colors duration-200 ease-in-out group
//                                         focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-offset-2
//                                         ${isOn ? 'bg-teal-600' : 'bg-slate-200'}
//                                         ${showYellowIndicator ? 'cursor-not-allowed opacity-50' : 'hover:bg-opacity-80'}`}
//                             >
//                               <span
//                                 aria-hidden="true"
//                                 className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow ring-0 
//                                           transition duration-200 ease-in-out
//                                           ${isOn ? 'translate-x-5' : 'translate-x-0'}`}
//                               />
//                             </button>
//                           )}
//                         </div>
//                       </div>

//                       {device.type === 'fan' && isOn && device.isStateSynced && (
//                         <div className="mt-5 pt-5 border-t border-slate-100">
//                           <div className="flex items-center justify-between mb-3">
//                             <h4 className="text-sm font-medium text-slate-700">Fan Speed</h4>
//                             {isSpeedUpdating && <Loader2 size={16} className="animate-spin text-teal-600" />}
//                           </div>
//                           <div className="grid grid-cols-3 gap-2">
//                             <button
//                               onClick={() => toggleFanSpeed(device.boardId, device.id, 1)}
//                               disabled={isSpeedUpdating || showYellowIndicator}
//                               className={`w-full py-2.5 rounded-lg font-semibold text-sm transition-all ${
//                                 device.status === 1
//                                   ? 'bg-teal-600 text-white shadow-md'
//                                   : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
//                               } disabled:opacity-50 disabled:cursor-not-allowed`}
//                             >
//                               Slow
//                             </button>

//                             <button
//                               onClick={() => toggleFanSpeed(device.boardId, device.id, 2)}
//                               disabled={isSpeedUpdating || showYellowIndicator}
//                               className={`w-full py-2.5 rounded-lg font-semibold text-sm transition-all ${
//                                 device.status === 2
//                                   ? 'bg-teal-600 text-white shadow-md'
//                                   : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
//                               } disabled:opacity-50 disabled:cursor-not-allowed`}
//                             >
//                               Medium
//                             </button>

//                             <button
//                               onClick={() => toggleFanSpeed(device.boardId, device.id, 3)}
//                               disabled={isSpeedUpdating || showYellowIndicator}
//                               className={`w-full py-2.5 rounded-lg font-semibold text-sm transition-all ${
//                                 device.status === 3
//                                   ? 'bg-teal-600 text-white shadow-md'
//                                   : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
//                               } disabled:opacity-50 disabled:cursor-not-allowed`}
//                             >
//                               High
//                             </button>
//                           </div>
//                         </div>
//                       )}
//                     </div>
//                   </div>
//                 );
//               })}
//             </div>
//           </div>
//         </div>
//       </div>
//     );
//   }

//   // ROOMS LIST VIEW
//   return (
//     <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-3 md:p-4">
//       <div className="max-w-7xl mx-auto space-y-6">
//         {error && (
//           <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded-lg flex items-center gap-3">
//             <AlertCircle className="text-red-500" size={20} />
//             <p className="text-red-700 flex-1">{error}</p>
//             <button onClick={() => dispatch(clearError())} className="text-red-500 hover:text-red-700">
//               <X size={20} />
//             </button>
//           </div>
//         )}

//         {success && (
//           <div className="bg-green-50 border-l-4 border-green-500 p-4 rounded-lg flex items-center gap-3">
//             <CheckCircle className="text-green-500" size={20} />
//             <p className="text-green-700 flex-1">Operation completed successfully!</p>
//             <button onClick={() => dispatch(clearSuccess())} className="text-green-500 hover:text-green-700">
//               <X size={20} />
//             </button>
//           </div>
//         )}

//         <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
//           <div>
//             <h1 className="text-lg sm:text-lg md:text-lg font-bold text-teal-600 mb-0.5">
//               Room Management
//             </h1>
//             <p className="text-slate-600 text-sm sm:text-sm md:text-sm">
//               Track and control devices by room
//             </p>
//           </div>
//           <div>
//             <button
//               onClick={() => setShowModal(true)}
//               disabled={loading}
//               className="bg-gradient-to-r from-teal-500 to-teal-600 hover:from-teal-600 hover:to-teal-700 text-white 
//                          px-3 sm:px-4 md:px-6 py-2 sm:py-2.5 md:py-3 rounded-xl flex items-center gap-2 transition-all 
//                          shadow-lg shadow-teal-500/50 hover:shadow-xl hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed 
//                          text-sm sm:text-base md:text-lg font-semibold"
//             >
//               {loading ? <Loader2 size={20} className="animate-spin" /> : <Plus size={20} />}
//               <span>Add New Room</span>
//             </button>
//           </div>
//         </div>

//         {loading && rooms.length === 0 ? (
//           <div className="flex justify-center items-center py-20">
//             <Loader2 className="animate-spin text-teal-600" size={48} />
//           </div>
//         ) : (
//           <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
//             {rooms.length === 0 ? (
//               <div className="col-span-full bg-white rounded-2xl p-12 text-center shadow-sm">
//                 <div className="max-w-md mx-auto">
//                   <div className="w-20 h-20 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
//                     <Plus size={40} className="text-slate-400" />
//                   </div>
//                   <h3 className="text-xl font-semibold text-slate-800 mb-2">No rooms yet</h3>
//                   <p className="text-slate-600 mb-6">Get started by creating your first room</p>
//                   <button
//                     onClick={() => setShowModal(true)}
//                     className="bg-teal-500 hover:bg-teal-600 text-white px-6 py-3 rounded-xl inline-flex items-center gap-2 transition-colors">
//                     <Plus size={20} />
//                     Create Room
//                   </button>
//                 </div>
//               </div>
//             ) : (
//               rooms.map(room => (
//                 <div key={room.roomId} className="bg-white rounded-2xl p-4 shadow-sm hover:shadow-lg transition-all">
//                   <div className="flex justify-between items-start mb-4">
//                     <div className="flex items-center gap-4">
//                       <div className="bg-gradient-to-br from-purple-100 to-purple-200 p-3 rounded-xl">
//                         <Layers className="text-purple-600" size={24} />
//                       </div>
//                       <div>
//                         <h2 className="text-sm font-semibold text-slate-800">{room.room_name}</h2>
//                         <p className="text-slate-600 text-sm">{room.total_devices} devices</p>
//                       </div>
//                     </div>
//                     <div className="flex gap-2">
//                       <button
//                         onClick={() => handleEdit(room)}
//                         disabled={loading}
//                         className="p-2 text-teal-600 hover:bg-teal-50 rounded-lg transition-colors disabled:opacity-50"
//                         title="Edit Room">
//                         <Edit2 size={18} />
//                       </button>
//                       <button
//                         onClick={() => deleteRoomHandler(room.roomId)}
//                         disabled={loading}
//                         className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-50"
//                         title="Delete Room">
//                         <Trash2 size={18} />
//                       </button>
//                     </div>
//                   </div>

//                   <div className="space-y-4">
//                     <div className="bg-blue-50 p-4 rounded-xl">
//                       <p className="text-sm uppercase font-semibold text-blue-700 mb-1">Active Devices</p>
//                       <p className="text-xs tracking-wide font-medium">{room.active_devices} / {room.total_devices}</p>
//                     </div>
//                   </div>

//                   <button
//                     onClick={() => setViewingRoom(room.roomId)}
//                     className="w-full mt-6 bg-gradient-to-r from-teal-500 to-teal-600 hover:from-teal-600 hover:to-teal-700 text-white py-3 rounded-xl flex items-center justify-center gap-2 transition-all shadow-lg shadow-teal-500/30 hover:shadow-xl font-semibold">
//                     Control Devices
//                     <span>→</span>
//                   </button>
//                 </div>
//               ))
//             )}
//           </div>
//         )}

//         {showModal && (
//           <div className="fixed inset-0 bg-black/40 bg-opacity-50 flex items-center justify-center p-4 z-50 backdrop-blur-sm">
//             <div className="bg-white rounded-xl w-full max-w-4xl max-h-[90vh] overflow-hidden shadow-2xl">
//               <div className="bg-gradient-to-r from-slate-700 to-slate-900 text-white px-6 py-5 flex justify-between items-center">
//                 <h2 className="text-2xl font-bold">{editMode ? 'Edit Room' : 'Add New Room'}</h2>
//                 <button onClick={handleClose} className="hover:bg-white/20 p-2 rounded-lg transition-colors">
//                   <X size={24} />
//                 </button>
//               </div>

//               <div className="p-6 overflow-y-auto max-h-[calc(90vh-180px)]">
//                 <div className="space-y-5">
//                   <div>
//                     <label className="block text-slate-700 font-semibold mb-2">
//                       Room Name <span className="text-red-500">*</span>
//                     </label>
//                     <input
//                       type="text"
//                       value={roomName}
//                       onChange={(e) => setRoomName(e.target.value)}
//                       placeholder="e.g., Living Room"
//                       className={`w-full px-4 py-3 border-2 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 transition-all ${
//                         errors.roomName ? 'border-red-500' : 'border-slate-200'
//                       }`}
//                     />
//                     {errors.roomName && <p className="text-red-500 text-sm mt-1">{errors.roomName}</p>}
//                   </div>

//                   <div className="border-t-2 border-slate-200 pt-5">
//                     <div className="flex justify-between items-center mb-4">
//                       <label className="block text-slate-700 font-semibold">
//                         Boards <span className="text-red-500">*</span>
//                       </label>
//                       <button
//                         onClick={addBoard}
//                         className="flex items-center gap-2 bg-teal-500 hover:bg-teal-600 text-white px-4 py-2 rounded-lg transition-colors"
//                       >
//                         <Plus size={16} />
//                         Add Board
//                       </button>
//                     </div>
//                     {errors.boards && <p className="text-red-500 text-sm mb-2">{errors.boards}</p>}

//                     <div className="space-y-4">
//                       {selectedBoards.map((board, boardIndex) => (
//                         <div key={boardIndex} className="bg-slate-50 p-4 rounded-xl border-2 border-slate-200">
//                           <div className="flex justify-between items-start mb-4">
//                             <h3 className="font-semibold text-slate-800">Board {boardIndex + 1}</h3>
//                             {selectedBoards.length > 1 && (
//                               <button
//                                 onClick={() => removeBoard(boardIndex)}
//                                 className="text-red-600 hover:bg-red-50 p-1 rounded transition-colors"
//                               >
//                                 <X size={20} />
//                               </button>
//                             )}
//                           </div>

//                           <div className="mb-4">
//                             <select
//                               value={board.board_id}
//                               onChange={(e) => updateBoardId(boardIndex, e.target.value)}
//                               className={`w-full px-4 py-3 border-2 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 transition-all ${
//                                 errors[`board_${boardIndex}`] ? 'border-red-500' : 'border-slate-200'
//                               }`}
//                             >
//                               <option value="">Choose a board</option>
//                               {boards.map(b => (
//                                 <option key={b.boardId} value={b.boardId}>
//                                   {b.board_name} - {b.switches} Switches, {b.fans} Fans
//                                 </option>
//                               ))}
//                             </select>
//                             {errors[`board_${boardIndex}`] && (
//                               <p className="text-red-500 text-sm mt-1">{errors[`board_${boardIndex}`]}</p>
//                             )}
//                           </div>

//                           {board.board_id && (
//                             <>
//                               <div className="relative mb-3">
//                                 <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" size={20} />
//                                 <input
//                                   type="text"
//                                   value={searchQuery}
//                                   onChange={(e) => setSearchQuery(e.target.value)}
//                                   placeholder="Search devices..."
//                                   className="w-full pl-10 pr-4 py-2.5 border-2 border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
//                                 />
//                               </div>

//                               <div className="max-h-48 overflow-y-auto bg-white rounded-xl p-3 space-y-2">
//                                 {getAvailableDevices(board.board_id).map(device => (
//                                   <div
//                                     key={device.id}
//                                     onClick={() => toggleDeviceSelection(boardIndex, device)}
//                                     className={`flex items-center justify-between p-3 rounded-lg cursor-pointer transition-all ${
//                                       isDeviceSelected(boardIndex, device.id)
//                                         ? 'bg-teal-100 border-2 border-teal-500'
//                                         : 'bg-slate-50 border-2 border-slate-200 hover:border-teal-300'
//                                     }`}
//                                   >
//                                     <div className="flex items-center gap-3">
//                                       <div className={`p-2 rounded-lg ${
//                                         isDeviceSelected(boardIndex, device.id)
//                                           ? 'bg-teal-200 text-teal-700'
//                                           : 'bg-slate-200 text-slate-600'
//                                       }`}>
//                                         {getDeviceIcon(device.type)}
//                                       </div>
//                                       <div>
//                                         <p className="font-semibold text-slate-800">{device.name}</p>
//                                         <p className="text-xs text-slate-500 capitalize">{device.type}</p>
//                                       </div>
//                                     </div>
//                                     <div className={`w-5 h-5 rounded border-2 flex items-center justify-center ${
//                                       isDeviceSelected(boardIndex, device.id)
//                                         ? 'bg-teal-500 border-teal-500'
//                                         : 'border-slate-300'
//                                     }`}>
//                                       {isDeviceSelected(boardIndex, device.id) && (
//                                         <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
//                                           <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
//                                         </svg>
//                                       )}
//                                     </div>
//                                   </div>
//                                 ))}
//                               </div>
//                               {errors[`devices_${boardIndex}`] && (
//                                 <p className="text-red-500 text-sm mt-2">{errors[`devices_${boardIndex}`]}</p>
//                               )}
//                             </>
//                           )}
//                         </div>
//                       ))}
//                     </div>
//                   </div>
//                 </div>
//               </div>

//               <div className="bg-slate-50 px-6 py-4 flex flex-col-reverse sm:flex-row gap-3 sm:justify-end border-t-2 border-slate-200">
//                 <button
//                   onClick={handleClose}
//                   disabled={loading}
//                   className="px-6 py-3 border-2 border-slate-300 text-slate-700 rounded-xl hover:bg-slate-100 transition-colors font-semibold disabled:opacity-50">
//                   Cancel
//                 </button>
//                 <button
//                   onClick={handleSave}
//                   disabled={loading}
//                   className="bg-gradient-to-r from-teal-500 to-teal-600 hover:from-teal-600 hover:to-teal-700 text-white px-6 py-3 rounded-xl flex items-center justify-center gap-2 transition-all shadow-lg shadow-teal-500/30 font-semibold hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed">
//                   {loading ? (
//                     <Loader2 size={20} className="animate-spin" />
//                   ) : editMode ? (
//                     <Edit2 size={20} />
//                   ) : (
//                     <Plus size={20} />
//                   )}
//                   {editMode ? 'Update Room' : 'Save Room'}
//                 </button>
//               </div>
//             </div>
//           </div>
//         )}
//       </div>
//     </div>
//   );
// };

// export default Rooms;

// import React, { useState, useEffect, useRef } from "react";
// import { useDispatch, useSelector } from 'react-redux';
// import { Layers, Edit2, Trash2, Plus, X, Search, Lightbulb, Fan, Wind, ArrowLeft, Loader2, AlertCircle, CheckCircle } from 'lucide-react';
// import {
//   fetchRooms,
//   fetchRoomById,
//   createRoom,
//   updateRoom,
//   deleteRoom,
//   updateDeviceState,
//   fetchBoards,
//   clearError,
//   clearSuccess,
//   clearCurrentRoom,
//   toggleDeviceInRoomOptimistic,
//   clearDeviceUpdating
// } from "../components/redux/slices/roomSlice";

// import { database, auth } from "../config/firebase";
// import { ref, onValue, off } from "firebase/database";

// const Rooms = () => {
//   const dispatch = useDispatch();

//   // Redux state
//   const { rooms, boards, currentRoom, loading, error, success, deviceUpdating } = useSelector(state => state.rooms);

//   // Local UI state
//   const [showModal, setShowModal] = useState(false);
//   const [editMode, setEditMode] = useState(false);
//   const [currentRoomId, setCurrentRoomId] = useState(null);
//   const [roomName, setRoomName] = useState('');
//   const [selectedBoards, setSelectedBoards] = useState([]);
//   const [searchQuery, setSearchQuery] = useState('');
//   const [errors, setErrors] = useState({});
//   const [viewingRoom, setViewingRoom] = useState(null);
//   const [speedUpdating, setSpeedUpdating] = useState(null);

//   // Firebase real-time state - now tracks multiple boards
//   const [firebaseDeviceStates, setFirebaseDeviceStates] = useState({});
//   const [connectionStatus, setConnectionStatus] = useState('connecting');

//   // Track pending commands with timeout
//   const pendingCommandsRef = useRef({});
//   const timeoutRefs = useRef({});
//   const previousFirebaseStatesRef = useRef({});

//   const userId = auth.currentUser?.uid || localStorage.getItem("userId");

//   // Fetch boards and rooms on mount
//   useEffect(() => {
//     dispatch(fetchBoards());
//     dispatch(fetchRooms());
//   }, [dispatch]);

//   // Auto-clear success message
//   useEffect(() => {
//     if (success) {
//       const timer = setTimeout(() => {
//         dispatch(clearSuccess());
//       }, 3000);
//       return () => clearTimeout(timer);
//     }
//   }, [success, dispatch]);

//   // Auto-clear error message
//   useEffect(() => {
//     if (error) {
//       const timer = setTimeout(() => {
//         dispatch(clearError());
//       }, 5000);
//       return () => clearTimeout(timer);
//     }
//   }, [error, dispatch]);

//   // Fetch current room when viewing
//   useEffect(() => {
//     if (viewingRoom) {
//       dispatch(fetchRoomById(viewingRoom));
//       return () => {
//         dispatch(clearCurrentRoom());
//       };
//     }
//   }, [viewingRoom, dispatch]);

//   // Poll backend room state so UI still updates even if Firebase listener is blocked.
//   useEffect(() => {
//     if (!viewingRoom) return;

//     const refreshRoom = () => {
//       dispatch(fetchRoomById(viewingRoom));
//     };

//     refreshRoom();
//     const intervalId = setInterval(refreshRoom, 5000);

//     return () => clearInterval(intervalId);
//   }, [viewingRoom, dispatch]);

//   // Cleanup timeouts on unmount
//   useEffect(() => {
//     return () => {
//       Object.values(timeoutRefs.current).forEach(timeout => clearTimeout(timeout));
//       timeoutRefs.current = {};
//       pendingCommandsRef.current = {};
//     };
//   }, []);

//   // Firebase real-time listener for multiple boards
//   useEffect(() => {
//     if (!viewingRoom || !currentRoom || !currentRoom.boards) return;

//     setConnectionStatus("connecting");

//     const listeners = [];
//     const allDeviceStates = {};

//     currentRoom.boards.forEach(board => {
//       const boardPath = `users/${userId}/${board.board_id}`;
//       const boardRef = ref(database, boardPath);

//       const unsubscribe = onValue(
//         boardRef,
//         (snapshot) => {
//           if (snapshot.exists()) {
//             const boardData = snapshot.val();
//             // Store with board_id prefix to avoid conflicts
//             Object.keys(boardData).forEach(key => {
//               allDeviceStates[`${board.board_id}_${key}`] = boardData[key];
//             });
//             setFirebaseDeviceStates({ ...allDeviceStates });
//             setConnectionStatus("connected");
//           }
//         },
//         (error) => {
//           console.error("Firebase listener error:", error);
//           setConnectionStatus("error");
//         }
//       );

//       listeners.push({ ref: boardRef, unsubscribe });
//     });

//     return () => {
//       listeners.forEach(({ ref: boardRef }) => {
//         off(boardRef);
//       });
//       setFirebaseDeviceStates({});
//       Object.values(timeoutRefs.current).forEach(timeout => clearTimeout(timeout));
//       timeoutRefs.current = {};
//       pendingCommandsRef.current = {};
//     };
//   }, [viewingRoom, currentRoom, userId]);

//   // Check for Res response and clear pending commands
//   useEffect(() => {
//     if (!currentRoom || !currentRoom.boards) return;

//     currentRoom.boards.forEach(board => {
//       Object.keys(board.devices || {}).forEach(deviceName => {
//         const resDeviceName = `${deviceName}_Res`;
//         const mainStateKey = `${board.board_id}_${deviceName}`;
//         const resStateKey = `${board.board_id}_${resDeviceName}`;
//         const pendingKey = `${board.board_id}_${deviceName}`;

//         const currentMainState = firebaseDeviceStates[mainStateKey];
//         const currentResState = firebaseDeviceStates[resStateKey];
//         const backendState = board.devices?.[deviceName]?.status ?? board.devices?.[deviceName]?.command;

//         // If Res state matches the main state, clear pending command
//         if (
//           pendingCommandsRef.current[pendingKey] &&
//           (currentMainState === currentResState || backendState === pendingCommandsRef.current[pendingKey].newState)
//         ) {
//           console.log(`✅ Response received for ${deviceName}, clearing timeout`);

//           // Clear timeout
//           if (timeoutRefs.current[pendingKey]) {
//             clearTimeout(timeoutRefs.current[pendingKey]);
//             delete timeoutRefs.current[pendingKey];
//           }

//           // Clear pending command
//           delete pendingCommandsRef.current[pendingKey];

//           if (backendState !== undefined) {
//             setFirebaseDeviceStates(prev => ({
//               ...prev,
//               [mainStateKey]: backendState
//             }));
//           }
//         }
//       });
//     });
//   }, [firebaseDeviceStates, currentRoom]);

//   // Clear pending state when backend/hardware confirms a new _Res value.
//   useEffect(() => {
//     if (!currentRoom || !currentRoom.boards) return;

//     currentRoom.boards.forEach(board => {
//       Object.keys(board.devices || {}).forEach(deviceName => {
//         const resStateKey = `${board.board_id}_${deviceName}_Res`;
//         const pendingKey = `${board.board_id}_${deviceName}`;

//         const currentResState = firebaseDeviceStates[resStateKey];
//         const previousResState = previousFirebaseStatesRef.current[resStateKey];

//         if (currentResState === undefined || currentResState === previousResState) {
//           return;
//         }

//         if (pendingCommandsRef.current[pendingKey]) {
//           if (timeoutRefs.current[pendingKey]) {
//             clearTimeout(timeoutRefs.current[pendingKey]);
//             delete timeoutRefs.current[pendingKey];
//           }
//           delete pendingCommandsRef.current[pendingKey];
//         }

//       });
//     });

//     previousFirebaseStatesRef.current = { ...firebaseDeviceStates };
//   }, [firebaseDeviceStates, currentRoom, userId]);

//   // Auto-clear updating status when states match
//   useEffect(() => {
//     if (currentRoom && currentRoom.boards) {
//       Object.keys(deviceUpdating).forEach(deviceName => {
//         // Find which board this device belongs to
//         const deviceBoard = currentRoom.boards.find(b =>
//           b.devices && b.devices[deviceName]
//         );

//         if (deviceBoard) {
//           const resDeviceName = `${deviceName}_Res`;
//           const mainStateKey = `${deviceBoard.board_id}_${deviceName}`;
//           const resStateKey = `${deviceBoard.board_id}_${resDeviceName}`;

//           const mainState = firebaseDeviceStates[mainStateKey] ?? deviceBoard.devices[deviceName]?.command;
//           const resState = firebaseDeviceStates[resStateKey] ?? deviceBoard.devices[deviceName]?.status;

//           if (mainState === resState) {
//             dispatch(clearDeviceUpdating({ deviceName }));
//           }
//         }
//       });
//     }
//   }, [firebaseDeviceStates, currentRoom, deviceUpdating, dispatch]);

//   const getAvailableDevices = (boardId) => {
//     if (!boardId) return [];

//     const board = boards.find(b => b.boardId === boardId);
//     if (!board) return [];

//     const fanKeys = board.fanKeys || Object.keys(board).filter(
//       key => key.startsWith("Fan_") && !key.endsWith("_Res")
//     );

//     const switchKeys = board.switchKeys || Object.keys(board).filter(
//       key => key.startsWith("Switch_") && !key.endsWith("_Res")
//     );

//     const devices = [
//       ...fanKeys.map(key => ({
//         id: key,
//         name: key.replace("_", " "),
//         type: "fan",
//         category: "fans",
//       })),
//       ...switchKeys.map(key => ({
//         id: key,
//         name: key.replace("_", " "),
//         type: "switch",
//         category: "switches",
//       }))
//     ];

//     return devices.filter(device =>
//       device.name.toLowerCase().includes(searchQuery.toLowerCase())
//     );
//   };

//   const toggleDeviceSelection = (boardIndex, device) => {
//     const newBoards = [...selectedBoards];
//     const board = newBoards[boardIndex];

//     if (!board.devices) {
//       board.devices = [];
//     }

//     const exists = board.devices.includes(device.id);

//     if (exists) {
//       board.devices = board.devices.filter(id => id !== device.id);
//     } else {
//       board.devices.push(device.id);
//     }

//     setSelectedBoards(newBoards);
//   };

//   const isDeviceSelected = (boardIndex, deviceId) => {
//     return selectedBoards[boardIndex]?.devices?.includes(deviceId) || false;
//   };

//   const addBoard = () => {
//     setSelectedBoards([...selectedBoards, { board_id: '', devices: [] }]);
//   };

//   const removeBoard = (index) => {
//     setSelectedBoards(selectedBoards.filter((_, i) => i !== index));
//   };

//   const updateBoardId = (index, boardId) => {
//     const newBoards = [...selectedBoards];
//     newBoards[index] = { board_id: boardId, devices: [] };
//     setSelectedBoards(newBoards);
//   };

//   const validateForm = () => {
//     const newErrors = {};
//     if (!roomName.trim()) newErrors.roomName = 'Room name is required';
//     if (selectedBoards.length === 0) newErrors.boards = 'Please add at least one board';

//     selectedBoards.forEach((board, index) => {
//       if (!board.board_id) {
//         newErrors[`board_${index}`] = 'Please select a board';
//       }
//       if (!board.devices || board.devices.length === 0) {
//         newErrors[`devices_${index}`] = 'Please select at least one device';
//       }
//     });

//     setErrors(newErrors);
//     return Object.keys(newErrors).length === 0;
//   };

//   const handleSave = async () => {
//     if (!validateForm()) return;

//     try {
//       if (editMode) {
//         await dispatch(updateRoom({
//           id: currentRoomId,
//           data: {
//             room_name: roomName,
//             boards: selectedBoards
//           }
//         })).unwrap();
//       } else {
//         await dispatch(createRoom({
//           room_name: roomName,
//           boards: selectedBoards
//         })).unwrap();
//       }

//       dispatch(fetchRooms());
//       handleClose();
//     } catch (err) {
//       console.error("Save failed:", err);
//     }
//   };

//   const handleClose = () => {
//     setShowModal(false);
//     setEditMode(false);
//     setCurrentRoomId(null);
//     setRoomName('');
//     setSelectedBoards([]);
//     setSearchQuery('');
//     setErrors({});
//   };

//   const handleEdit = async (room) => {
//     try {
//       const roomDetails = await dispatch(fetchRoomById(room.roomId)).unwrap();

//       setEditMode(true);
//       setCurrentRoomId(room.roomId);
//       setRoomName(roomDetails.room_name);

//       // Transform boards data for editing
//       const boardsData = roomDetails.boards.map(board => ({
//         board_id: board.board_id,
//         devices: Object.keys(board.devices || {})
//       }));

//       setSelectedBoards(boardsData);
//       setShowModal(true);
//     } catch (err) {
//       console.error("EDIT FAILED:", err);
//     }
//   };

//   const deleteRoomHandler = async (roomId) => {
//     if (window.confirm('Are you sure you want to delete this room?')) {
//       try {
//         await dispatch(deleteRoom(roomId)).unwrap();
//       } catch (err) {
//         console.error('Failed to delete room:', err);
//       }
//     }
//   };

//   const toggleDevice = async (boardId, deviceId, currentState) => {
//     // const newState = currentState === 1 ? 0 : 1;
//     const newState = [1, 2, 3].includes(currentState) ? 0 : 1;
//     const pendingKey = `${boardId}_${deviceId}`;
//     const mainStateKey = `${boardId}_${deviceId}`;

//     // Store the original state for reverting
//     const originalState = firebaseDeviceStates[mainStateKey] ?? currentState;

//     // Mark this as a pending command
//     pendingCommandsRef.current[pendingKey] = {
//       originalState: originalState,
//       newState: newState,
//       timestamp: Date.now()
//     };

//     setFirebaseDeviceStates(prev => ({
//       ...prev,
//       [mainStateKey]: newState
//     }));

//     console.log(`⏳ Setting pending command for ${deviceId}: ${originalState} -> ${newState}`);

//     dispatch(toggleDeviceInRoomOptimistic({ deviceName: deviceId }));

//     try {
//       await dispatch(updateDeviceState({
//         roomId: viewingRoom,
//         boardId: boardId,
//         deviceName: deviceId,
//         state: newState
//       })).unwrap();

//       // Set 10-second timeout for reverting if no Res response
//       timeoutRefs.current[pendingKey] = setTimeout(() => {
//         if (pendingCommandsRef.current[pendingKey]) {
//           console.log(`⚠️ No response for ${deviceId} after 10 seconds, clearing pending state`);
//           setFirebaseDeviceStates(prev => ({
//             ...prev,
//             [mainStateKey]: originalState
//           }));
//           delete pendingCommandsRef.current[pendingKey];
//           delete timeoutRefs.current[pendingKey];
//         }
//       }, 10000); // 10 seconds

//     } catch (err) {
//       console.error("Device toggle failed:", err);
//       delete pendingCommandsRef.current[pendingKey];
//       if (timeoutRefs.current[pendingKey]) {
//         clearTimeout(timeoutRefs.current[pendingKey]);
//         delete timeoutRefs.current[pendingKey];
//       }
//     }
//   };

//   const toggleFanSpeed = async (boardId, deviceId, newSpeed) => {
//     setSpeedUpdating(deviceId);
//     const pendingKey = `${boardId}_${deviceId}`;
//     const mainStateKey = `${boardId}_${deviceId}`;

//     // Store the original state for reverting
//     const originalState = firebaseDeviceStates[mainStateKey];

//     // Mark this as a pending command
//     pendingCommandsRef.current[pendingKey] = {
//       originalState: originalState,
//       newState: newSpeed,
//       timestamp: Date.now()
//     };

//     setFirebaseDeviceStates(prev => ({
//       ...prev,
//       [mainStateKey]: newSpeed
//     }));

//     console.log(`⏳ Setting pending fan speed command for ${deviceId}: ${originalState} -> ${newSpeed}`);

//     try {
//       await dispatch(updateDeviceState({
//         roomId: viewingRoom,
//         boardId: boardId,
//         deviceName: deviceId,
//         state: newSpeed
//       })).unwrap();

//       // Set 10-second timeout for reverting if no Res response
//       timeoutRefs.current[pendingKey] = setTimeout(() => {
//         if (pendingCommandsRef.current[pendingKey]) {
//           console.log(`⚠️ No response for ${deviceId} speed after 10 seconds, clearing pending state`);
//           setFirebaseDeviceStates(prev => ({
//             ...prev,
//             [mainStateKey]: originalState
//           }));
//           delete pendingCommandsRef.current[pendingKey];
//           delete timeoutRefs.current[pendingKey];
//         }
//       }, 10000); // 10 seconds

//     } catch (err) {
//       console.error("Failed to update fan speed:", err);
//       delete pendingCommandsRef.current[pendingKey];
//       if (timeoutRefs.current[pendingKey]) {
//         clearTimeout(timeoutRefs.current[pendingKey]);
//         delete timeoutRefs.current[pendingKey];
//       }
//     } finally {
//       setTimeout(() => setSpeedUpdating(null), 400);
//     }
//   };

//   const getDeviceIcon = (type) => {
//     switch (type) {
//       case 'fan':
//         return <Fan size={20} />;
//       case 'curtain':
//         return <Wind size={20} />;
//       default:
//         return <Lightbulb size={20} />;
//     }
//   };

//   const getBoardName = (boardId) => {
//     const board = boards.find(b => b.boardId === boardId);
//     return board ? board.board_name : boardId;
//   };

//   // ROOM DETAILS VIEW
//   if (viewingRoom) {
//     if (loading || !currentRoom) {
//       return (
//         <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 flex items-center justify-center">
//           <Loader2 className="animate-spin text-teal-600" size={48} />
//         </div>
//       );
//     }

//     // Collect all devices from all boards
//     const devices = [];

//     currentRoom.boards.forEach(board => {
//       Object.keys(board.devices || {}).forEach(deviceId => {
//         const type = deviceId.startsWith("Fan_") ? "fan" : "switch";

//         const mainStateKey = `${board.board_id}_${deviceId}`;
//         const resKey = `${board.board_id}_${deviceId}_Res`;
//         const pendingKey = `${board.board_id}_${deviceId}`;

//         const isPending = Boolean(pendingCommandsRef.current[pendingKey]);
//         const confirmedState = firebaseDeviceStates[resKey] ?? board.devices[deviceId]?.status ?? board.devices[deviceId]?.command ?? 0;
//         const optimisticState = firebaseDeviceStates[mainStateKey] ?? board.devices[deviceId]?.command ?? confirmedState;
//         const displayState = isPending ? optimisticState : confirmedState;
//         const isUpdating = isPending;

//         let speed = 0;
//         if (type === "fan" && [1, 2, 3].includes(displayState)) {
//           speed = displayState;
//         }

//         devices.push({
//           id: deviceId,
//           boardId: board.board_id,
//           name: deviceId.replace("_", " "),
//           type,
//           status: displayState,
//           commandStatus: optimisticState,
//           resStatus: confirmedState,
//           isUpdating,
//           speed
//         });
//       });
//     });

//     return (
//       <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-3 md:p-4">
//         <div className="max-w-7xl mx-auto">
//           <div className="mb-6">
//             <button
//               onClick={() => setViewingRoom(null)}
//               className="flex items-center gap-2 text-slate-600 hover:text-slate-800 mb-4 transition-colors"
//             >
//               <ArrowLeft size={20} />
//               <span className="font-medium">Back to Rooms</span>
//             </button>

//             <div className="flex items-center justify-between">
//               <div>
//                 <h1 className="text-lg sm:text-lg md:text-lg font-bold text-teal-600 mb-0.5">
//                   {currentRoom.room_name}
//                 </h1>
//                 <p className="text-slate-600 text-sm sm:text-sm md:text-sm">
//                   {currentRoom.boards.length} Board{currentRoom.boards.length !== 1 ? 's' : ''}
//                 </p>
//               </div>

//               {/* Connection Status Indicator */}
//               <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold ${connectionStatus === 'connected'
//                   ? 'bg-green-100 text-green-700'
//                   : connectionStatus === 'error'
//                     ? 'bg-red-100 text-red-700'
//                     : 'bg-yellow-100 text-yellow-700'
//                 }`}>
//                 <div className={`w-2 h-2 rounded-full ${connectionStatus === 'connected'
//                     ? 'bg-green-500 animate-pulse'
//                     : connectionStatus === 'error'
//                       ? 'bg-red-500'
//                       : 'bg-yellow-500 animate-pulse'
//                   }`} />
//                 <span>
//                   {connectionStatus === 'connected'
//                     ? 'Live'
//                     : connectionStatus === 'error'
//                       ? 'Error'
//                       : 'Connecting'}
//                 </span>
//               </div>
//             </div>
//           </div>

//           <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
//             <div className="bg-white rounded-xl p-5 shadow-sm">
//               <p className="text-slate-600 text-sm uppercase tracking-wide mb-1 font-medium">Total Devices</p>
//               <p className="text-3xl font-bold text-slate-800">{devices.length}</p>
//             </div>
//             <div className="bg-white rounded-xl p-5 shadow-sm">
//               <p className="text-green-600 text-sm uppercase tracking-wide mb-1 font-medium">Active Devices</p>
//               <p className="text-3xl font-bold text-green-700">
//                 {devices.filter(d => [1, 2, 3].includes(d.status)).length}
//               </p>
//             </div>
//             <div className="bg-white rounded-xl p-5 shadow-sm">
//               <p className="text-blue-600 text-sm uppercase tracking-wide mb-1 font-medium">Inactive Devices</p>
//               <p className="text-3xl font-bold text-blue-700">
//                 {devices.filter(d => ![1, 2, 3].includes(d.status)).length}
//               </p>
//             </div>
//           </div>

//           <div>
//             <h2 className="text-md font-semibold text-slate-800 mb-2">Device Controls</h2>
//             <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
//               {devices.map(device => {
//                 const isOn = [1, 2, 3].includes(device.status);
//                 const showYellowIndicator = device.isUpdating;
//                 const isSpeedUpdating = speedUpdating === device.id;

//                 return (
//                   <div
//                     key={`${device.boardId}_${device.id}`}
//                     className={`bg-white rounded-2xl p-5 transition-all duration-300 ease-in-out relative overflow-hidden ${isOn ? 'shadow-lg shadow-teal-500/20' : 'shadow-md'
//                       } ${showYellowIndicator ? 'opacity-90' : 'hover:shadow-xl hover:-translate-y-1.5'
//                       }`}
//                   >
//                     {showYellowIndicator && (
//                       <div className="absolute top-0 left-0 right-0 h-1 w-full overflow-hidden">
//                         <div className="h-full w-full bg-yellow-400 animate-pulse" />
//                       </div>
//                     )}

//                     <div className="flex items-start justify-between mb-4">
//                       <div className="flex items-center gap-4">
//                         <div className={`p-3.5 rounded-lg transition-colors duration-300 ${isOn ? "bg-teal-100 text-teal-600" : "bg-slate-100 text-slate-400"
//                           }`}>
//                           {getDeviceIcon(device.type)}
//                         </div>
//                         <div>
//                           <h3 className="font-semibold text-slate-800 text-lg">{device.name}</h3>
//                           <p className="text-sm text-slate-500 capitalize">{device.type}</p>
//                           <p className="text-xs text-slate-400">{getBoardName(device.boardId)}</p>
//                         </div>
//                       </div>
//                       <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${showYellowIndicator
//                           ? "bg-yellow-100 text-yellow-700"
//                           : isOn ? "bg-green-100 text-green-700" : "bg-slate-100 text-slate-600"
//                         }`}>
//                         {showYellowIndicator ? "SYNCING" : (isOn ? "ON" : "OFF")}
//                       </span>
//                     </div>

//                     <div className="mt-6 pt-5 border-t border-slate-100">
//                       <div className="flex items-center justify-between mb-5">
//                         <span className="text-sm font-medium text-slate-700">
//                           {showYellowIndicator ? "Syncing state..." : (isOn ? "Device is ON" : "Device is OFF")}
//                         </span>

//                         <div className="relative w-12 h-7 flex items-center">
//                           {showYellowIndicator ? (
//                             <Loader2 size={24} className="animate-spin text-yellow-600" />
//                           ) : (
//                             <button
//                               onClick={() => toggleDevice(device.boardId, device.id, device.status)}
//                               disabled={showYellowIndicator}
//                               role="switch"
//                               aria-checked={isOn}
//                               className={`relative inline-flex h-7 w-12 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent 
//                                         transition-colors duration-200 ease-in-out group
//                                         focus:outline-none focus:ring-2 focus:ring-teal-500 focus:ring-offset-2
//                                         ${isOn ? 'bg-teal-600' : 'bg-slate-200'}
//                                         ${showYellowIndicator ? 'cursor-not-allowed opacity-50' : 'hover:bg-opacity-80'}`}
//                             >
//                               <span
//                                 aria-hidden="true"
//                                 className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow ring-0 
//                                           transition duration-200 ease-in-out
//                                           ${isOn ? 'translate-x-5' : 'translate-x-0'}`}
//                               />
//                             </button>
//                           )}
//                         </div>
//                       </div>

//                       {device.type === 'fan' && isOn && !device.isUpdating && (
//                         <div className="mt-5 pt-5 border-t border-slate-100">
//                           <div className="flex items-center justify-between mb-3">
//                             <h4 className="text-sm font-medium text-slate-700">Fan Speed</h4>
//                             {isSpeedUpdating && <Loader2 size={16} className="animate-spin text-teal-600" />}
//                           </div>
//                           <div className="grid grid-cols-3 gap-2">
//                             <button
//                               onClick={() => toggleFanSpeed(device.boardId, device.id, 1)}
//                               disabled={isSpeedUpdating || showYellowIndicator}
//                               className={`w-full py-2.5 rounded-lg font-semibold text-sm transition-all ${device.status === 1
//                                   ? 'bg-teal-600 text-white shadow-md'
//                                   : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
//                                 } disabled:opacity-50 disabled:cursor-not-allowed`}
//                             >
//                               Slow
//                             </button>

//                             <button
//                               onClick={() => toggleFanSpeed(device.boardId, device.id, 2)}
//                               disabled={isSpeedUpdating || showYellowIndicator}
//                               className={`w-full py-2.5 rounded-lg font-semibold text-sm transition-all ${device.status === 2
//                                   ? 'bg-teal-600 text-white shadow-md'
//                                   : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
//                                 } disabled:opacity-50 disabled:cursor-not-allowed`}
//                             >
//                               Medium
//                             </button>

//                             <button
//                               onClick={() => toggleFanSpeed(device.boardId, device.id, 3)}
//                               disabled={isSpeedUpdating || showYellowIndicator}
//                               className={`w-full py-2.5 rounded-lg font-semibold text-sm transition-all ${device.status === 3
//                                   ? 'bg-teal-600 text-white shadow-md'
//                                   : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
//                                 } disabled:opacity-50 disabled:cursor-not-allowed`}
//                             >
//                               High
//                             </button>
//                           </div>
//                         </div>
//                       )}
//                     </div>
//                   </div>
//                 );
//               })}
//             </div>
//           </div>
//         </div>
//       </div>
//     );
//   }

//   // ROOMS LIST VIEW
//   return (
//     <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-3 md:p-4">
//       <div className="max-w-7xl mx-auto space-y-6">
//         {error && (
//           <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded-lg flex items-center gap-3">
//             <AlertCircle className="text-red-500" size={20} />
//             <p className="text-red-700 flex-1">{error}</p>
//             <button onClick={() => dispatch(clearError())} className="text-red-500 hover:text-red-700">
//               <X size={20} />
//             </button>
//           </div>
//         )}

//         {success && (
//           <div className="bg-green-50 border-l-4 border-green-500 p-4 rounded-lg flex items-center gap-3">
//             <CheckCircle className="text-green-500" size={20} />
//             <p className="text-green-700 flex-1">Operation completed successfully!</p>
//             <button onClick={() => dispatch(clearSuccess())} className="text-green-500 hover:text-green-700">
//               <X size={20} />
//             </button>
//           </div>
//         )}

//         <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
//           <div>
//             <h1 className="text-lg sm:text-lg md:text-lg font-bold text-teal-600 mb-0.5">
//               Room Management
//             </h1>
//             <p className="text-slate-600 text-sm sm:text-sm md:text-sm">
//               Track and control devices by room
//             </p>
//           </div>
//           <div>
//             <button
//               onClick={() => setShowModal(true)}
//               disabled={loading}
//               className="bg-gradient-to-r from-teal-500 to-teal-600 hover:from-teal-600 hover:to-teal-700 text-white 
//                          px-3 sm:px-4 md:px-6 py-2 sm:py-2.5 md:py-3 rounded-xl flex items-center gap-2 transition-all 
//                          shadow-lg shadow-teal-500/50 hover:shadow-xl hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed 
//                          text-sm sm:text-base md:text-lg font-semibold"
//             >
//               {loading ? <Loader2 size={20} className="animate-spin" /> : <Plus size={20} />}
//               <span>Add New Room</span>
//             </button>
//           </div>
//         </div>

//         {loading && rooms.length === 0 ? (
//           <div className="flex justify-center items-center py-20">
//             <Loader2 className="animate-spin text-teal-600" size={48} />
//           </div>
//         ) : (
//           <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
//             {rooms.length === 0 ? (
//               <div className="col-span-full bg-white rounded-2xl p-12 text-center shadow-sm">
//                 <div className="max-w-md mx-auto">
//                   <div className="w-20 h-20 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
//                     <Plus size={40} className="text-slate-400" />
//                   </div>
//                   <h3 className="text-xl font-semibold text-slate-800 mb-2">No rooms yet</h3>
//                   <p className="text-slate-600 mb-6">Get started by creating your first room</p>
//                   <button
//                     onClick={() => setShowModal(true)}
//                     className="bg-teal-500 hover:bg-teal-600 text-white px-6 py-3 rounded-xl inline-flex items-center gap-2 transition-colors">
//                     <Plus size={20} />
//                     Create Room
//                   </button>
//                 </div>
//               </div>
//             ) : (
//               rooms.map(room => (
//                 <div key={room.roomId} className="bg-white rounded-2xl p-4 shadow-sm hover:shadow-lg transition-all">
//                   <div className="flex justify-between items-start mb-4">
//                     <div className="flex items-center gap-4">
//                       <div className="bg-gradient-to-br from-purple-100 to-purple-200 p-3 rounded-xl">
//                         <Layers className="text-purple-600" size={24} />
//                       </div>
//                       <div>
//                         <h2 className="text-sm font-semibold text-slate-800">{room.room_name}</h2>
//                         <p className="text-slate-600 text-sm">{room.total_devices} devices</p>
//                       </div>
//                     </div>
//                     <div className="flex gap-2">
//                       <button
//                         onClick={() => handleEdit(room)}
//                         disabled={loading}
//                         className="p-2 text-teal-600 hover:bg-teal-50 rounded-lg transition-colors disabled:opacity-50"
//                         title="Edit Room">
//                         <Edit2 size={18} />
//                       </button>
//                       <button
//                         onClick={() => deleteRoomHandler(room.roomId)}
//                         disabled={loading}
//                         className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors disabled:opacity-50"
//                         title="Delete Room">
//                         <Trash2 size={18} />
//                       </button>
//                     </div>
//                   </div>

//                   <div className="space-y-4">
//                     <div className="bg-blue-50 p-4 rounded-xl">
//                       <p className="text-sm uppercase font-semibold text-blue-700 mb-1">Active Devices</p>
//                       <p className="text-xs tracking-wide font-medium">{room.active_devices} / {room.total_devices}</p>
//                     </div>
//                   </div>

//                   <button
//                     onClick={() => setViewingRoom(room.roomId)}
//                     className="w-full mt-6 bg-gradient-to-r from-teal-500 to-teal-600 hover:from-teal-600 hover:to-teal-700 text-white py-3 rounded-xl flex items-center justify-center gap-2 transition-all shadow-lg shadow-teal-500/30 hover:shadow-xl font-semibold">
//                     Control Devices
//                     <span>→</span>
//                   </button>
//                 </div>
//               ))
//             )}
//           </div>
//         )}

//         {showModal && (
//           <div className="fixed inset-0 bg-black/40 bg-opacity-50 flex items-center justify-center p-4 z-50 backdrop-blur-sm">
//             <div className="bg-white rounded-xl w-full max-w-4xl max-h-[90vh] overflow-hidden shadow-2xl">
//               <div className="bg-gradient-to-r from-slate-700 to-slate-900 text-white px-6 py-5 flex justify-between items-center">
//                 <h2 className="text-2xl font-bold">{editMode ? 'Edit Room' : 'Add New Room'}</h2>
//                 <button onClick={handleClose} className="hover:bg-white/20 p-2 rounded-lg transition-colors">
//                   <X size={24} />
//                 </button>
//               </div>

//               <div className="p-6 overflow-y-auto max-h-[calc(90vh-180px)]">
//                 <div className="space-y-5">
//                   <div>
//                     <label className="block text-slate-700 font-semibold mb-2">
//                       Room Name <span className="text-red-500">*</span>
//                     </label>
//                     <input
//                       type="text"
//                       value={roomName}
//                       onChange={(e) => setRoomName(e.target.value)}
//                       placeholder="e.g., Living Room"
//                       className={`w-full px-4 py-3 border-2 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 transition-all ${errors.roomName ? 'border-red-500' : 'border-slate-200'
//                         }`}
//                     />
//                     {errors.roomName && <p className="text-red-500 text-sm mt-1">{errors.roomName}</p>}
//                   </div>

//                   <div className="border-t-2 border-slate-200 pt-5">
//                     <div className="flex justify-between items-center mb-4">
//                       <label className="block text-slate-700 font-semibold">
//                         Boards <span className="text-red-500">*</span>
//                       </label>
//                       <button
//                         onClick={addBoard}
//                         className="flex items-center gap-2 bg-teal-500 hover:bg-teal-600 text-white px-4 py-2 rounded-lg transition-colors"
//                       >
//                         <Plus size={16} />
//                         Add Board
//                       </button>
//                     </div>
//                     {errors.boards && <p className="text-red-500 text-sm mb-2">{errors.boards}</p>}

//                     <div className="space-y-4">
//                       {selectedBoards.map((board, boardIndex) => (
//                         <div key={boardIndex} className="bg-slate-50 p-4 rounded-xl border-2 border-slate-200">
//                           <div className="flex justify-between items-start mb-4">
//                             <h3 className="font-semibold text-slate-800">Board {boardIndex + 1}</h3>
//                             {selectedBoards.length > 1 && (
//                               <button
//                                 onClick={() => removeBoard(boardIndex)}
//                                 className="text-red-600 hover:bg-red-50 p-1 rounded transition-colors"
//                               >
//                                 <X size={20} />
//                               </button>
//                             )}
//                           </div>

//                           <div className="mb-4">
//                             <select
//                               value={board.board_id}
//                               onChange={(e) => updateBoardId(boardIndex, e.target.value)}
//                               className={`w-full px-4 py-3 border-2 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 transition-all ${errors[`board_${boardIndex}`] ? 'border-red-500' : 'border-slate-200'
//                                 }`}
//                             >
//                               <option value="">Choose a board</option>
//                               {boards.map(b => (
//                                 <option key={b.boardId} value={b.boardId}>
//                                   {b.board_name} - {b.switches} Switches, {b.fans} Fans
//                                 </option>
//                               ))}
//                             </select>
//                             {errors[`board_${boardIndex}`] && (
//                               <p className="text-red-500 text-sm mt-1">{errors[`board_${boardIndex}`]}</p>
//                             )}
//                           </div>

//                           {board.board_id && (
//                             <>
//                               <div className="relative mb-3">
//                                 <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-slate-400" size={20} />
//                                 <input
//                                   type="text"
//                                   value={searchQuery}
//                                   onChange={(e) => setSearchQuery(e.target.value)}
//                                   placeholder="Search devices..."
//                                   className="w-full pl-10 pr-4 py-2.5 border-2 border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
//                                 />
//                               </div>

//                               <div className="max-h-48 overflow-y-auto bg-white rounded-xl p-3 space-y-2">
//                                 {getAvailableDevices(board.board_id).map(device => (
//                                   <div
//                                     key={device.id}
//                                     onClick={() => toggleDeviceSelection(boardIndex, device)}
//                                     className={`flex items-center justify-between p-3 rounded-lg cursor-pointer transition-all ${isDeviceSelected(boardIndex, device.id)
//                                         ? 'bg-teal-100 border-2 border-teal-500'
//                                         : 'bg-slate-50 border-2 border-slate-200 hover:border-teal-300'
//                                       }`}
//                                   >
//                                     <div className="flex items-center gap-3">
//                                       <div className={`p-2 rounded-lg ${isDeviceSelected(boardIndex, device.id)
//                                           ? 'bg-teal-200 text-teal-700'
//                                           : 'bg-slate-200 text-slate-600'
//                                         }`}>
//                                         {getDeviceIcon(device.type)}
//                                       </div>
//                                       <div>
//                                         <p className="font-semibold text-slate-800">{device.name}</p>
//                                         <p className="text-xs text-slate-500 capitalize">{device.type}</p>
//                                       </div>
//                                     </div>
//                                     <div className={`w-5 h-5 rounded border-2 flex items-center justify-center ${isDeviceSelected(boardIndex, device.id)
//                                         ? 'bg-teal-500 border-teal-500'
//                                         : 'border-slate-300'
//                                       }`}>
//                                       {isDeviceSelected(boardIndex, device.id) && (
//                                         <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor">
//                                           <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={3} d="M5 13l4 4L19 7" />
//                                         </svg>
//                                       )}
//                                     </div>
//                                   </div>
//                                 ))}
//                               </div>
//                               {errors[`devices_${boardIndex}`] && (
//                                 <p className="text-red-500 text-sm mt-2">{errors[`devices_${boardIndex}`]}</p>
//                               )}
//                             </>
//                           )}
//                         </div>
//                       ))}
//                     </div>
//                   </div>
//                 </div>
//               </div>

//               <div className="bg-slate-50 px-6 py-4 flex flex-col-reverse sm:flex-row gap-3 sm:justify-end border-t-2 border-slate-200">
//                 <button
//                   onClick={handleClose}
//                   disabled={loading}
//                   className="px-6 py-3 border-2 border-slate-300 text-slate-700 rounded-xl hover:bg-slate-100 transition-colors font-semibold disabled:opacity-50">
//                   Cancel
//                 </button>
//                 <button
//                   onClick={handleSave}
//                   disabled={loading}
//                   className="bg-gradient-to-r from-teal-500 to-teal-600 hover:from-teal-600 hover:to-teal-700 text-white px-6 py-3 rounded-xl flex items-center justify-center gap-2 transition-all shadow-lg shadow-teal-500/30 font-semibold hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed">
//                   {loading ? (
//                     <Loader2 size={20} className="animate-spin" />
//                   ) : editMode ? (
//                     <Edit2 size={20} />
//                   ) : (
//                     <Plus size={20} />
//                   )}
//                   {editMode ? 'Update Room' : 'Save Room'}
//                 </button>
//               </div>
//             </div>
//           </div>
//         )}
//       </div>
//     </div>
//   );
// };

// export default Rooms;





// import React, { useState, useEffect, useRef } from "react";
// import { useDispatch, useSelector } from 'react-redux';
// import { Layers, Edit2, Trash2, Plus, X, Search, Lightbulb, Fan, Wind, ArrowLeft, Loader2, AlertCircle, CheckCircle } from 'lucide-react';
// import {
//   fetchRooms,
//   fetchRoomById,
//   createRoom,
//   updateRoom,
//   deleteRoom,
//   updateDeviceState,
//   fetchBoards,
//   clearError,
//   clearSuccess,
//   clearCurrentRoom,
//   toggleDeviceInRoomOptimistic,
//   clearDeviceUpdating
// } from "../components/redux/slices/roomSlice";

// import { database, auth } from "../config/firebase";
// import { ref, onValue, off, set } from "firebase/database";

// const Rooms = () => {
//   const dispatch = useDispatch();

//   // Redux state
//   const { rooms, boards, currentRoom, loading, error, success, deviceUpdating } = useSelector(state => state.rooms);

//   // Local UI state
//   const [showModal, setShowModal] = useState(false);
//   const [editMode, setEditMode] = useState(false);
//   const [currentRoomId, setCurrentRoomId] = useState(null);
//   const [roomName, setRoomName] = useState('');
//   const [selectedBoards, setSelectedBoards] = useState([]);
//   const [searchQuery, setSearchQuery] = useState('');
//   const [errors, setErrors] = useState({});
//   const [viewingRoom, setViewingRoom] = useState(null);
//   const [speedUpdating, setSpeedUpdating] = useState(null);

//   // Auth User ID State
//   const [currentUid, setCurrentUid] = useState(auth.currentUser?.uid);

//   // Real-time Firebase Device States
//   const [firebaseDeviceStates, setFirebaseDeviceStates] = useState({});
//   const [connectionStatus, setConnectionStatus] = useState('connecting');

//   // Track pending commands and timeouts
//   const pendingCommandsRef = useRef({});
//   const timeoutRefs = useRef({});

//   // Force re-render state for immediate UI feedback
//   const [, forceUpdate] = useState({});

//   // 1. Auth Observer
//   useEffect(() => {
//     const unsubscribeAuth = auth.onAuthStateChanged((user) => {
//       if (user) {
//         setCurrentUid(user.uid);
//       } else {
//         const localUid = localStorage.getItem("userId");
//         setCurrentUid(localUid || null);
//       }
//     });
//     return () => unsubscribeAuth();
//   }, []);

//   // Fetch initial boards and rooms
//   useEffect(() => {
//     dispatch(fetchBoards());
//     dispatch(fetchRooms());
//   }, [dispatch]);

//   // Auto-clear messages
//   useEffect(() => {
//     if (success) {
//       const timer = setTimeout(() => dispatch(clearSuccess()), 3000);
//       return () => clearTimeout(timer);
//     }
//   }, [success, dispatch]);

//   useEffect(() => {
//     if (error) {
//       const timer = setTimeout(() => dispatch(clearError()), 5000);
//       return () => clearTimeout(timer);
//     }
//   }, [error, dispatch]);

//   // Fetch current room details
//   useEffect(() => {
//     if (viewingRoom) {
//       dispatch(fetchRoomById(viewingRoom));
//       return () => {
//         dispatch(clearCurrentRoom());
//       };
//     }
//   }, [viewingRoom, dispatch]);

//   // Cleanup pending timeouts on unmount
//   useEffect(() => {
//     return () => {
//       Object.values(timeoutRefs.current).forEach(timeout => clearTimeout(timeout));
//       timeoutRefs.current = {};
//       pendingCommandsRef.current = {};
//     };
//   }, []);

//   // 2. REALTIME FIREBASE LISTENER & HARDWARE-FIRST SYNC LOGIC
//   useEffect(() => {
//     if (!viewingRoom || !currentRoom || !currentRoom.boards || !currentUid) return;

//     setConnectionStatus("connecting");
//     const listeners = [];

//     currentRoom.boards.forEach(board => {
//       const boardPath = `users/${currentUid}/${board.board_id}`;
//       const boardRef = ref(database, boardPath);

//       const unsubscribe = onValue(
//         boardRef,
//         (snapshot) => {
//           if (snapshot.exists()) {
//             const boardData = snapshot.val();

//             setFirebaseDeviceStates(prev => {
//               const updated = { ...prev };
//               Object.keys(boardData).forEach(key => {
//                 updated[`${board.board_id}_${key}`] = boardData[key];
//               });
//               return updated;
//             });

//             // HARDWARE-FIRST DETECTION:
//             Object.keys(board.devices || {}).forEach(deviceName => {
//               const resKey = `${deviceName}_Res`;
//               const pendingKey = `${board.board_id}_${deviceName}`;

//               if (boardData[resKey] !== undefined) {
//                 const resValue = boardData[resKey];
//                 const mainValue = boardData[deviceName];

//                 if (!pendingCommandsRef.current[pendingKey] && mainValue !== resValue) {
//                   console.log(`🔌 Physical Hardware Update detected for ${deviceName}: _Res is ${resValue}. Syncing command key.`);

//                   const deviceRef = ref(database, `users/${currentUid}/${board.board_id}/${deviceName}`);
//                   set(deviceRef, resValue).catch(err => console.error("Auto sync main key error:", err));
//                 }
//               }
//             });

//             setConnectionStatus("connected");
//           } else {
//             setConnectionStatus("connected");
//           }
//         },
//         (error) => {
//           console.error("Firebase Listener Error:", error);
//           setConnectionStatus("error");
//         }
//       );

//       listeners.push({ ref: boardRef, unsubscribe });
//     });

//     return () => {
//       listeners.forEach(({ ref: boardRef }) => off(boardRef));
//       setFirebaseDeviceStates({});
//       Object.values(timeoutRefs.current).forEach(timeout => clearTimeout(timeout));
//       timeoutRefs.current = {};
//       pendingCommandsRef.current = {};
//     };
//   }, [viewingRoom, currentRoom, currentUid]);

//   // 3. APP TOGGLE & SPEED CONFIRMATION (_Res) WITH 10-SEC TIMEOUT CLEARER
//   useEffect(() => {
//     if (!currentRoom || !currentRoom.boards) return;

//     currentRoom.boards.forEach(board => {
//       Object.keys(board.devices || {}).forEach(deviceName => {
//         const pendingKey = `${board.board_id}_${deviceName}`;
//         const resStateKey = `${board.board_id}_${deviceName}_Res`;

//         const pending = pendingCommandsRef.current[pendingKey];
//         const resVal = firebaseDeviceStates[resStateKey];

//         if (pending && resVal !== undefined) {
//           if (resVal === pending.newState) {
//             console.log(`✅ Target state (${pending.newState}) Confirmed by Hardware for ${deviceName}. Clearing 10s timer.`);

//             if (timeoutRefs.current[pendingKey]) {
//               clearTimeout(timeoutRefs.current[pendingKey]);
//               delete timeoutRefs.current[pendingKey];
//             }

//             delete pendingCommandsRef.current[pendingKey];
//             dispatch(clearDeviceUpdating({ deviceName }));
//             setSpeedUpdating(null);
//             forceUpdate({});
//           }
//         }
//       });
//     });
//   }, [firebaseDeviceStates, currentRoom, dispatch]);

//   const getAvailableDevices = (boardId) => {
//     if (!boardId) return [];
//     const board = boards.find(b => b.boardId === boardId);
//     if (!board) return [];

//     const fanKeys = board.fanKeys || Object.keys(board).filter(key => key.startsWith("Fan_") && !key.endsWith("_Res"));
//     const switchKeys = board.switchKeys || Object.keys(board).filter(key => key.startsWith("Switch_") && !key.endsWith("_Res"));

//     const devices = [
//       ...fanKeys.map(key => ({ id: key, name: key.replace("_", " "), type: "fan" })),
//       ...switchKeys.map(key => ({ id: key, name: key.replace("_", " "), type: "switch" }))
//     ];

//     return devices.filter(device => device.name.toLowerCase().includes(searchQuery.toLowerCase()));
//   };

//   const toggleDeviceSelection = (boardIndex, device) => {
//     const newBoards = [...selectedBoards];
//     const board = newBoards[boardIndex];
//     if (!board.devices) board.devices = [];

//     if (board.devices.includes(device.id)) {
//       board.devices = board.devices.filter(id => id !== device.id);
//     } else {
//       board.devices.push(device.id);
//     }
//     setSelectedBoards(newBoards);
//   };

//   const isDeviceSelected = (boardIndex, deviceId) => selectedBoards[boardIndex]?.devices?.includes(deviceId) || false;
//   const addBoard = () => setSelectedBoards([...selectedBoards, { board_id: '', devices: [] }]);
//   const removeBoard = (index) => setSelectedBoards(selectedBoards.filter((_, i) => i !== index));

//   const updateBoardId = (index, boardId) => {
//     const newBoards = [...selectedBoards];
//     newBoards[index] = { board_id: boardId, devices: [] };
//     setSelectedBoards(newBoards);
//   };

//   const validateForm = () => {
//     const newErrors = {};
//     if (!roomName.trim()) newErrors.roomName = 'Room name is required';
//     if (selectedBoards.length === 0) newErrors.boards = 'Please add at least one board';

//     selectedBoards.forEach((board, index) => {
//       if (!board.board_id) newErrors[`board_${index}`] = 'Please select a board';
//       if (!board.devices || board.devices.length === 0) newErrors[`devices_${index}`] = 'Please select at least one device';
//     });

//     setErrors(newErrors);
//     return Object.keys(newErrors).length === 0;
//   };

//   const handleSave = async () => {
//     if (!validateForm()) return;
//     try {
//       if (editMode) {
//         await dispatch(updateRoom({ id: currentRoomId, data: { room_name: roomName, boards: selectedBoards } })).unwrap();
//       } else {
//         await dispatch(createRoom({ room_name: roomName, boards: selectedBoards })).unwrap();
//       }
//       dispatch(fetchRooms());
//       handleClose();
//     } catch (err) {
//       console.error("Save failed:", err);
//     }
//   };

//   const handleClose = () => {
//     setShowModal(false);
//     setEditMode(false);
//     setCurrentRoomId(null);
//     setRoomName('');
//     setSelectedBoards([]);
//     setSearchQuery('');
//     setErrors({});
//   };

//   const handleEdit = async (room) => {
//     try {
//       const roomDetails = await dispatch(fetchRoomById(room.roomId)).unwrap();
//       setEditMode(true);
//       setCurrentRoomId(room.roomId);
//       setRoomName(roomDetails.room_name);
//       setSelectedBoards(roomDetails.boards.map(b => ({ board_id: b.board_id, devices: Object.keys(b.devices || {}) })));
//       setShowModal(true);
//     } catch (err) {
//       console.error("Edit failed:", err);
//     }
//   };

//   const deleteRoomHandler = async (roomId) => {
//     if (window.confirm('Are you sure you want to delete this room?')) {
//       try {
//         await dispatch(deleteRoom(roomId)).unwrap();
//       } catch (err) {
//         console.error('Delete failed:', err);
//       }
//     }
//   };

//   // APP TOGGLE POWER (ON / OFF) WITH 10s VERIFICATION & DEFAULT SPEED 1
//   const toggleDevice = async (boardId, deviceId, currentState) => {
//     const isCurrentlyOn = [1, 2, 3].includes(currentState);
//     const newState = isCurrentlyOn ? 0 : 1;

//     const pendingKey = `${boardId}_${deviceId}`;
//     const mainStateKey = `${boardId}_${deviceId}`;

//     const originalState = firebaseDeviceStates[mainStateKey] ?? currentState;

//     pendingCommandsRef.current[pendingKey] = {
//       originalState,
//       newState,
//       timestamp: Date.now()
//     };

//     setFirebaseDeviceStates(prev => ({ ...prev, [mainStateKey]: newState }));
//     forceUpdate({});

//     console.log(`⏳ App Power Toggle Sent for ${deviceId}: ${originalState} -> ${newState}. Waiting 10s for _Res.`);
//     dispatch(toggleDeviceInRoomOptimistic({ deviceName: deviceId }));

//     try {
//       await dispatch(updateDeviceState({
//         roomId: viewingRoom,
//         boardId,
//         deviceName: deviceId,
//         state: newState
//       })).unwrap();

//       timeoutRefs.current[pendingKey] = setTimeout(() => {
//         if (pendingCommandsRef.current[pendingKey]) {
//           console.warn(`⚠️ 10s Timeout: No response for ${deviceId}. Reverting state back to ${originalState}`);
//           setFirebaseDeviceStates(prev => ({ ...prev, [mainStateKey]: originalState }));
//           delete pendingCommandsRef.current[pendingKey];
//           delete timeoutRefs.current[pendingKey];
//           dispatch(clearDeviceUpdating({ deviceName: deviceId }));
//           forceUpdate({});
//         }
//       }, 10000);

//     } catch (err) {
//       console.error("Toggle API failed:", err);
//       delete pendingCommandsRef.current[pendingKey];
//       if (timeoutRefs.current[pendingKey]) clearTimeout(timeoutRefs.current[pendingKey]);
//       setFirebaseDeviceStates(prev => ({ ...prev, [mainStateKey]: originalState }));
//       forceUpdate({});
//     }
//   };

//   // FAN SPEED CONTROL (1: Slow, 2: Medium, 3: High) WITH 10s VERIFICATION & ROLLBACK
//   const toggleFanSpeed = async (boardId, deviceId, targetSpeed) => {
//     const pendingKey = `${boardId}_${deviceId}`;
//     const mainStateKey = `${boardId}_${deviceId}`;

//     const previousSpeed = firebaseDeviceStates[mainStateKey] ?? 1;

//     if (previousSpeed === targetSpeed) return;

//     setSpeedUpdating(deviceId);

//     pendingCommandsRef.current[pendingKey] = {
//       originalState: previousSpeed,
//       newState: targetSpeed,
//       timestamp: Date.now()
//     };

//     setFirebaseDeviceStates(prev => ({ ...prev, [mainStateKey]: targetSpeed }));
//     forceUpdate({});

//     console.log(`⏳ Fan Speed change for ${deviceId}: ${previousSpeed} -> ${targetSpeed}. Waiting 10s for _Res.`);

//     try {
//       await dispatch(updateDeviceState({
//         roomId: viewingRoom,
//         boardId,
//         deviceName: deviceId,
//         state: targetSpeed
//       })).unwrap();

//       timeoutRefs.current[pendingKey] = setTimeout(() => {
//         if (pendingCommandsRef.current[pendingKey]) {
//           console.warn(`⚠️ 10s Speed Timeout for ${deviceId}. Reverting back to speed ${previousSpeed}`);
//           setFirebaseDeviceStates(prev => ({ ...prev, [mainStateKey]: previousSpeed }));
//           delete pendingCommandsRef.current[pendingKey];
//           delete timeoutRefs.current[pendingKey];
//           setSpeedUpdating(null);
//           forceUpdate({});
//         }
//       }, 10000);

//     } catch (err) {
//       console.error("Speed update failed:", err);
//       delete pendingCommandsRef.current[pendingKey];
//       if (timeoutRefs.current[pendingKey]) clearTimeout(timeoutRefs.current[pendingKey]);
//       setFirebaseDeviceStates(prev => ({ ...prev, [mainStateKey]: previousSpeed }));
//       setSpeedUpdating(null);
//       forceUpdate({});
//     }
//   };

//   const getDeviceIcon = (type) => {
//     switch (type) {
//       case 'fan': return <Fan size={20} />;
//       case 'curtain': return <Wind size={20} />;
//       default: return <Lightbulb size={20} />;
//     }
//   };

//   const getBoardName = (boardId) => {
//     const board = boards.find(b => b.boardId === boardId);
//     return board ? board.board_name : boardId;
//   };

//   // ROOM DETAILS VIEW
//   if (viewingRoom) {
//     if (loading || !currentRoom) {
//       return (
//         <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 flex items-center justify-center">
//           <Loader2 className="animate-spin text-teal-600" size={48} />
//         </div>
//       );
//     }

//     const devices = [];

//     currentRoom.boards.forEach(board => {
//       Object.keys(board.devices || {}).forEach(deviceId => {
//         const type = deviceId.startsWith("Fan_") ? "fan" : "switch";

//         const mainStateKey = `${board.board_id}_${deviceId}`;
//         const resKey = `${board.board_id}_${deviceId}_Res`;
//         const pendingKey = `${board.board_id}_${deviceId}`;

//         const isPending = Boolean(pendingCommandsRef.current[pendingKey]);

//         const hardwareResState = firebaseDeviceStates[resKey];
//         const mainState = firebaseDeviceStates[mainStateKey];

//         const confirmedState = hardwareResState ?? mainState ?? board.devices[deviceId]?.status ?? board.devices[deviceId]?.command ?? 0;
//         const optimisticState = pendingCommandsRef.current[pendingKey]?.newState ?? mainState ?? confirmedState;

//         const displayState = isPending ? optimisticState : confirmedState;

//         devices.push({
//           id: deviceId,
//           boardId: board.board_id,
//           name: deviceId.replace("_", " "),
//           type,
//           status: Number(displayState),
//           isUpdating: isPending
//         });
//       });
//     });

//     return (
//       <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-3 md:p-4">
//         <div className="max-w-7xl mx-auto">
//           <div className="mb-6">
//             <button
//               onClick={() => setViewingRoom(null)}
//               className="flex items-center gap-2 text-slate-600 hover:text-slate-800 mb-4 transition-colors"
//             >
//               <ArrowLeft size={20} />
//               <span className="font-medium">Back to Rooms</span>
//             </button>

//             <div className="flex items-center justify-between">
//               <div>
//                 <h1 className="text-lg font-bold text-teal-600 mb-0.5">
//                   {currentRoom.room_name}
//                 </h1>
//                 <p className="text-slate-600 text-sm">
//                   {currentRoom.boards.length} Board{currentRoom.boards.length !== 1 ? 's' : ''}
//                 </p>
//               </div>

//               {/* Realtime Live Indicator */}
//               <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold ${connectionStatus === 'connected' ? 'bg-green-100 text-green-700' :
//                   connectionStatus === 'error' ? 'bg-red-100 text-red-700' : 'bg-yellow-100 text-yellow-700'
//                 }`}>
//                 <div className={`w-2 h-2 rounded-full ${connectionStatus === 'connected' ? 'bg-green-500 animate-pulse' :
//                     connectionStatus === 'error' ? 'bg-red-500' : 'bg-yellow-500 animate-pulse'
//                   }`} />
//                 <span>{connectionStatus === 'connected' ? 'Live' : connectionStatus === 'error' ? 'Error' : 'Connecting'}</span>
//               </div>
//             </div>
//           </div>

//           <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
//             <div className="bg-white rounded-xl p-5 shadow-sm">
//               <p className="text-slate-600 text-sm uppercase tracking-wide mb-1 font-medium">Total Devices</p>
//               <p className="text-3xl font-bold text-slate-800">{devices.length}</p>
//             </div>
//             <div className="bg-white rounded-xl p-5 shadow-sm">
//               <p className="text-green-600 text-sm uppercase tracking-wide mb-1 font-medium">Active Devices</p>
//               <p className="text-3xl font-bold text-green-700">
//                 {devices.filter(d => [1, 2, 3].includes(d.status)).length}
//               </p>
//             </div>
//             <div className="bg-white rounded-xl p-5 shadow-sm">
//               <p className="text-blue-600 text-sm uppercase tracking-wide mb-1 font-medium">Inactive Devices</p>
//               <p className="text-3xl font-bold text-blue-700">
//                 {devices.filter(d => ![1, 2, 3].includes(d.status)).length}
//               </p>
//             </div>
//           </div>

//           <div>
//             <h2 className="text-md font-semibold text-slate-800 mb-2">Device Controls</h2>
//             <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
//               {devices.map(device => {
//                 const isOn = [1, 2, 3].includes(device.status);
//                 const showYellowIndicator = device.isUpdating;
//                 const isThisSpeedUpdating = speedUpdating === device.id;

//                 return (
//                   <div
//                     key={`${device.boardId}_${device.id}`}
//                     className={`bg-white rounded-2xl p-5 transition-all duration-300 relative overflow-hidden ${isOn ? 'shadow-lg shadow-teal-500/20' : 'shadow-md'
//                       } ${showYellowIndicator ? 'opacity-90' : 'hover:shadow-xl hover:-translate-y-1.5'}`}
//                   >
//                     {showYellowIndicator && (
//                       <div className="absolute top-0 left-0 right-0 h-1 w-full bg-yellow-400 animate-pulse" />
//                     )}

//                     <div className="flex items-start justify-between mb-4">
//                       <div className="flex items-center gap-4">
//                         <div className={`p-3.5 rounded-lg ${isOn ? "bg-teal-100 text-teal-600" : "bg-slate-100 text-slate-400"}`}>
//                           {getDeviceIcon(device.type)}
//                         </div>
//                         <div>
//                           <h3 className="font-semibold text-slate-800 text-lg">{device.name}</h3>
//                           <p className="text-sm text-slate-500 capitalize">{device.type}</p>
//                           <p className="text-xs text-slate-400">{getBoardName(device.boardId)}</p>
//                         </div>
//                       </div>
//                       <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${showYellowIndicator ? "bg-yellow-100 text-yellow-700" :
//                           isOn ? "bg-green-100 text-green-700" : "bg-slate-100 text-slate-600"
//                         }`}>
//                         {showYellowIndicator ? "SYNCING" : (isOn ? "ON" : "OFF")}
//                       </span>
//                     </div>

//                     <div className="mt-6 pt-5 border-t border-slate-100">
//                       <div className="flex items-center justify-between mb-5">
//                         <span className="text-sm font-medium text-slate-700">
//                           {showYellowIndicator ? "Syncing hardware..." : (isOn ? "Device is ON" : "Device is OFF")}
//                         </span>

//                         <div className="relative w-12 h-7 flex items-center">
//                           {showYellowIndicator ? (
//                             <Loader2 size={24} className="animate-spin text-yellow-600" />
//                           ) : (
//                             <button
//                               onClick={() => toggleDevice(device.boardId, device.id, device.status)}
//                               role="switch"
//                               aria-checked={isOn}
//                               className={`relative inline-flex h-7 w-12 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out ${isOn ? 'bg-teal-600' : 'bg-slate-200'
//                                 }`}
//                             >
//                               <span
//                                 className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${isOn ? 'translate-x-5' : 'translate-x-0'
//                                   }`}
//                               />
//                             </button>
//                           )}
//                         </div>
//                       </div>

//                       {/* FAN SPEED CONTROLS (1: Slow, 2: Medium, 3: High) */}
//                       {device.type === 'fan' && isOn && (
//                         <div className="mt-5 pt-5 border-t border-slate-100">
//                           <div className="flex items-center justify-between mb-3">
//                             <h4 className="text-sm font-medium text-slate-700">Fan Speed</h4>
//                             {(isThisSpeedUpdating || showYellowIndicator) && (
//                               <Loader2 size={16} className="animate-spin text-teal-600" />
//                             )}
//                           </div>
//                           <div className="grid grid-cols-3 gap-2">
//                             {[
//                               { label: 'Slow', value: 1 },
//                               { label: 'Medium', value: 2 },
//                               { label: 'High', value: 3 }
//                             ].map(speedObj => (
//                               <button
//                                 key={speedObj.value}
//                                 onClick={() => toggleFanSpeed(device.boardId, device.id, speedObj.value)}
//                                 disabled={showYellowIndicator}
//                                 className={`w-full py-2.5 rounded-lg font-semibold text-sm transition-all ${device.status === speedObj.value
//                                     ? 'bg-teal-600 text-white shadow-md'
//                                     : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
//                                   } disabled:opacity-50 disabled:cursor-not-allowed`}
//                               >
//                                 {speedObj.label}
//                               </button>
//                             ))}
//                           </div>
//                         </div>
//                       )}
//                     </div>
//                   </div>
//                 );
//               })}
//             </div>
//           </div>
//         </div>
//       </div>
//     );
//   }

//   // ROOMS LIST VIEW
//   return (
//     <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-3 md:p-4">
//       <div className="max-w-7xl mx-auto space-y-6">
//         {error && (
//           <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded-lg flex items-center gap-3">
//             <AlertCircle className="text-red-500" size={20} />
//             <p className="text-red-700 flex-1">{error}</p>
//             <button onClick={() => dispatch(clearError())} className="text-red-500 hover:text-red-700">
//               <X size={20} />
//             </button>
//           </div>
//         )}

//         {success && (
//           <div className="bg-green-50 border-l-4 border-green-500 p-4 rounded-lg flex items-center gap-3">
//             <CheckCircle className="text-green-500" size={20} />
//             <p className="text-green-700 flex-1">Operation completed successfully!</p>
//             <button onClick={() => dispatch(clearSuccess())} className="text-green-500 hover:text-green-700">
//               <X size={20} />
//             </button>
//           </div>
//         )}

//         <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
//           <div>
//             <h1 className="text-lg font-bold text-teal-600 mb-0.5">Room Management</h1>
//             <p className="text-slate-600 text-sm">Track and control devices by room</p>
//           </div>
//           <button
//             onClick={() => setShowModal(true)}
//             disabled={loading}
//             className="bg-gradient-to-r from-teal-500 to-teal-600 hover:from-teal-600 hover:to-teal-700 text-white px-4 py-2.5 rounded-xl flex items-center gap-2 transition-all shadow-lg font-semibold"
//           >
//             {loading ? <Loader2 size={20} className="animate-spin" /> : <Plus size={20} />}
//             <span>Add New Room</span>
//           </button>
//         </div>

//         {loading && rooms.length === 0 ? (
//           <div className="flex justify-center items-center py-20">
//             <Loader2 className="animate-spin text-teal-600" size={48} />
//           </div>
//         ) : (
//           <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
//             {rooms.length === 0 ? (
//               <div className="col-span-full bg-white rounded-2xl p-12 text-center shadow-sm">
//                 <p className="text-slate-600 mb-6">No rooms created yet.</p>
//               </div>
//             ) : (
//               rooms.map(room => (
//                 <div key={room.roomId} className="bg-white rounded-2xl p-4 shadow-sm hover:shadow-lg transition-all">
//                   <div className="flex justify-between items-start mb-4">
//                     <div className="flex items-center gap-4">
//                       <div className="bg-purple-100 p-3 rounded-xl">
//                         <Layers className="text-purple-600" size={24} />
//                       </div>
//                       <div>
//                         <h2 className="text-sm font-semibold text-slate-800">{room.room_name}</h2>
//                         <p className="text-slate-600 text-sm">{room.total_devices} devices</p>
//                       </div>
//                     </div>
//                     <div className="flex gap-2">
//                       <button onClick={() => handleEdit(room)} className="p-2 text-teal-600 hover:bg-teal-50 rounded-lg">
//                         <Edit2 size={18} />
//                       </button>
//                       <button onClick={() => deleteRoomHandler(room.roomId)} className="p-2 text-red-600 hover:bg-red-50 rounded-lg">
//                         <Trash2 size={18} />
//                       </button>
//                     </div>
//                   </div>

//                   {/* RESTORED: Active Devices Card & Stats */}
//                   <div className="space-y-4">
//                     <div className="bg-blue-50 p-4 rounded-xl flex items-center justify-between">
//                       <div>
//                         <p className="text-xs uppercase font-semibold text-blue-700 mb-0.5">Active Devices</p>
//                         <p className="text-sm tracking-wide font-bold text-slate-800">
//                           {room.active_devices ?? 0} / {room.total_devices ?? 0}
//                         </p>
//                       </div>
//                       <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${(room.active_devices ?? 0) > 0 ? 'bg-green-100 text-green-700' : 'bg-slate-200 text-slate-600'
//                         }`}>
//                         {(room.active_devices ?? 0) > 0 ? 'In Use' : 'All Off'}
//                       </span>
//                     </div>
//                   </div>

//                   <button
//                     onClick={() => setViewingRoom(room.roomId)}
//                     className="w-full mt-4 bg-teal-600 hover:bg-teal-700 text-white py-3 rounded-xl flex items-center justify-center gap-2 transition-all font-semibold"
//                   >
//                     Control Devices <span>→</span>
//                   </button>
//                 </div>
//               ))
//             )}
//           </div>
//         )}

//         {/* CREATE / EDIT MODAL */}
//         {showModal && (
//           <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50 backdrop-blur-sm">
//             <div className="bg-white rounded-xl w-full max-w-4xl overflow-hidden shadow-2xl">
//               <div className="bg-slate-800 text-white px-6 py-5 flex justify-between items-center">
//                 <h2 className="text-2xl font-bold">{editMode ? 'Edit Room' : 'Add New Room'}</h2>
//                 <button onClick={handleClose}><X size={24} /></button>
//               </div>
//               <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
//                 <input
//                   type="text"
//                   value={roomName}
//                   onChange={(e) => setRoomName(e.target.value)}
//                   placeholder="Room Name"
//                   className="w-full px-4 py-3 border-2 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
//                 />
//                 <div className="flex justify-between items-center">
//                   <label className="font-semibold text-slate-700">Boards</label>
//                   <button onClick={addBoard} className="bg-teal-500 text-white px-3 py-1.5 rounded-lg flex items-center gap-1">
//                     <Plus size={16} /> Add Board
//                   </button>
//                 </div>
//                 {selectedBoards.map((board, boardIndex) => (
//                   <div key={boardIndex} className="bg-slate-50 p-4 rounded-xl border space-y-3">
//                     <select
//                       value={board.board_id}
//                       onChange={(e) => updateBoardId(boardIndex, e.target.value)}
//                       className="w-full p-3 border rounded-xl"
//                     >
//                       <option value="">Select Board</option>
//                       {boards.map(b => (
//                         <option key={b.boardId} value={b.boardId}>{b.board_name}</option>
//                       ))}
//                     </select>

//                     {board.board_id && (
//                       <div className="max-h-40 overflow-y-auto bg-white p-2 rounded-xl space-y-1">
//                         {getAvailableDevices(board.board_id).map(device => (
//                           <div
//                             key={device.id}
//                             onClick={() => toggleDeviceSelection(boardIndex, device)}
//                             className={`p-2.5 rounded-lg cursor-pointer flex justify-between ${isDeviceSelected(boardIndex, device.id) ? 'bg-teal-100 border-teal-500' : 'bg-slate-50'
//                               }`}
//                           >
//                             <span>{device.name}</span>
//                             <input type="checkbox" checked={isDeviceSelected(boardIndex, device.id)} readOnly />
//                           </div>
//                         ))}
//                       </div>
//                     )}
//                   </div>
//                 ))}
//               </div>
//               <div className="bg-slate-50 px-6 py-4 flex justify-end gap-3">
//                 <button onClick={handleClose} className="px-5 py-2.5 border rounded-xl font-semibold">Cancel</button>
//                 <button onClick={handleSave} className="bg-teal-600 text-white px-6 py-2.5 rounded-xl font-semibold">Save</button>
//               </div>
//             </div>
//           </div>
//         )}
//       </div>
//     </div>
//   );
// };

// export default Rooms;






// working hai yrr

// import React, { useState, useEffect, useRef } from "react";
// import { useDispatch, useSelector } from 'react-redux';
// import { Layers, Edit2, Trash2, Plus, X, Search, Lightbulb, Fan, Wind, ArrowLeft, Loader2, AlertCircle, CheckCircle } from 'lucide-react';
// import {
//   fetchRooms,
//   fetchRoomById,
//   createRoom,
//   updateRoom,
//   deleteRoom,
//   updateDeviceState,
//   fetchBoards,
//   clearError,
//   clearSuccess,
//   clearCurrentRoom,
//   toggleDeviceInRoomOptimistic,
//   clearDeviceUpdating
// } from "../components/redux/slices/roomSlice";

// import { database, auth } from "../config/firebase";
// import { ref, onValue, off, set } from "firebase/database";

// const Rooms = () => {
//   const dispatch = useDispatch();

//   // Redux state
//   const { rooms, boards, currentRoom, loading, error, success, deviceUpdating } = useSelector(state => state.rooms);

//   // Local UI state
//   const [showModal, setShowModal] = useState(false);
//   const [editMode, setEditMode] = useState(false);
//   const [currentRoomId, setCurrentRoomId] = useState(null);
//   const [roomName, setRoomName] = useState('');
//   const [selectedBoards, setSelectedBoards] = useState([]);
//   const [searchQuery, setSearchQuery] = useState('');
//   const [errors, setErrors] = useState({});
//   const [viewingRoom, setViewingRoom] = useState(null);
//   const [speedUpdating, setSpeedUpdating] = useState(null);

//   // Auth User ID State
//   const [currentUid, setCurrentUid] = useState(auth.currentUser?.uid);

//   // Real-time Firebase Device States
//   const [firebaseDeviceStates, setFirebaseDeviceStates] = useState({});
//   const [connectionStatus, setConnectionStatus] = useState('connecting');

//   // Track pending commands and timeouts
//   const pendingCommandsRef = useRef({});
//   const timeoutRefs = useRef({});

//   // Force re-render state for immediate UI feedback
//   const [, forceUpdate] = useState({});

//   // 1. Auth Observer
//   useEffect(() => {
//     const unsubscribeAuth = auth.onAuthStateChanged((user) => {
//       if (user) {
//         setCurrentUid(user.uid);
//       } else {
//         const localUid = localStorage.getItem("userId");
//         setCurrentUid(localUid || null);
//       }
//     });
//     return () => unsubscribeAuth();
//   }, []);

//   // Fetch initial boards and rooms
//   useEffect(() => {
//     dispatch(fetchBoards());
//     dispatch(fetchRooms());
//   }, [dispatch]);

//   // Auto-clear messages
//   useEffect(() => {
//     if (success) {
//       const timer = setTimeout(() => dispatch(clearSuccess()), 3000);
//       return () => clearTimeout(timer);
//     }
//   }, [success, dispatch]);

//   useEffect(() => {
//     if (error) {
//       const timer = setTimeout(() => dispatch(clearError()), 5000);
//       return () => clearTimeout(timer);
//     }
//   }, [error, dispatch]);

//   // Fetch current room details
//   useEffect(() => {
//     if (viewingRoom) {
//       dispatch(fetchRoomById(viewingRoom));
//       return () => {
//         dispatch(clearCurrentRoom());
//       };
//     }
//   }, [viewingRoom, dispatch]);

//   // Cleanup pending timeouts on unmount
//   useEffect(() => {
//     return () => {
//       Object.values(timeoutRefs.current).forEach(timeout => clearTimeout(timeout));
//       timeoutRefs.current = {};
//       pendingCommandsRef.current = {};
//     };
//   }, []);

//   // 2. REALTIME FIREBASE LISTENER & HARDWARE-FIRST SYNC LOGIC
//   useEffect(() => {
//     if (!viewingRoom || !currentRoom || !currentRoom.boards || !currentUid) return;

//     setConnectionStatus("connecting");
//     const listeners = [];

//     currentRoom.boards.forEach(board => {
//       const boardPath = `users/${currentUid}/${board.board_id}`;
//       const boardRef = ref(database, boardPath);

//       const unsubscribe = onValue(
//         boardRef,
//         (snapshot) => {
//           if (snapshot.exists()) {
//             const boardData = snapshot.val();

//             setFirebaseDeviceStates(prev => {
//               const updated = { ...prev };
//               Object.keys(boardData).forEach(key => {
//                 updated[`${board.board_id}_${key}`] = boardData[key];
//               });
//               return updated;
//             });

//             // HARDWARE-FIRST DETECTION:
//             Object.keys(board.devices || {}).forEach(deviceName => {
//               const resKey = `${deviceName}_Res`;
//               const pendingKey = `${board.board_id}_${deviceName}`;

//               if (boardData[resKey] !== undefined) {
//                 const resValue = boardData[resKey];
//                 const mainValue = boardData[deviceName];

//                 if (!pendingCommandsRef.current[pendingKey] && mainValue !== resValue) {
//                   console.log(`🔌 Physical Hardware Update detected for ${deviceName}: _Res is ${resValue}. Syncing command key.`);

//                   const deviceRef = ref(database, `users/${currentUid}/${board.board_id}/${deviceName}`);
//                   set(deviceRef, resValue).catch(err => console.error("Auto sync main key error:", err));
//                 }
//               }
//             });

//             setConnectionStatus("connected");
//           } else {
//             setConnectionStatus("connected");
//           }
//         },
//         (error) => {
//           console.error("Firebase Listener Error:", error);
//           setConnectionStatus("error");
//         }
//       );

//       listeners.push({ ref: boardRef, unsubscribe });
//     });

//     return () => {
//       listeners.forEach(({ ref: boardRef }) => off(boardRef));
//       setFirebaseDeviceStates({});
//       Object.values(timeoutRefs.current).forEach(timeout => clearTimeout(timeout));
//       timeoutRefs.current = {};
//       pendingCommandsRef.current = {};
//     };
//   }, [viewingRoom, currentRoom, currentUid]);

//   // 3. APP TOGGLE & SPEED CONFIRMATION (_Res) WITH 10-SEC TIMEOUT CLEARER
//   useEffect(() => {
//     if (!currentRoom || !currentRoom.boards) return;

//     currentRoom.boards.forEach(board => {
//       Object.keys(board.devices || {}).forEach(deviceName => {
//         const pendingKey = `${board.board_id}_${deviceName}`;
//         const resStateKey = `${board.board_id}_${deviceName}_Res`;

//         const pending = pendingCommandsRef.current[pendingKey];
//         const resVal = firebaseDeviceStates[resStateKey];

//         if (pending && resVal !== undefined) {
//           if (resVal === pending.newState) {
//             console.log(`✅ Target state (${pending.newState}) Confirmed by Hardware for ${deviceName}. Clearing 10s timer.`);

//             if (timeoutRefs.current[pendingKey]) {
//               clearTimeout(timeoutRefs.current[pendingKey]);
//               delete timeoutRefs.current[pendingKey];
//             }

//             delete pendingCommandsRef.current[pendingKey];
//             dispatch(clearDeviceUpdating({ deviceName }));
//             setSpeedUpdating(null);
//             forceUpdate({});
//           }
//         }
//       });
//     });
//   }, [firebaseDeviceStates, currentRoom, dispatch]);

//   const getAvailableDevices = (boardId) => {
//     if (!boardId) return [];
//     const board = boards.find(b => b.boardId === boardId);
//     if (!board) return [];

//     const fanKeys = board.fanKeys || Object.keys(board).filter(key => key.startsWith("Fan_") && !key.endsWith("_Res"));
//     const switchKeys = board.switchKeys || Object.keys(board).filter(key => key.startsWith("Switch_") && !key.endsWith("_Res"));

//     const devices = [
//       ...fanKeys.map(key => ({ id: key, name: key.replace("_", " "), type: "fan" })),
//       ...switchKeys.map(key => ({ id: key, name: key.replace("_", " "), type: "switch" }))
//     ];

//     return devices.filter(device => device.name.toLowerCase().includes(searchQuery.toLowerCase()));
//   };

//   const toggleDeviceSelection = (boardIndex, device) => {
//     const newBoards = [...selectedBoards];
//     const board = newBoards[boardIndex];
//     if (!board.devices) board.devices = [];

//     if (board.devices.includes(device.id)) {
//       board.devices = board.devices.filter(id => id !== device.id);
//     } else {
//       board.devices.push(device.id);
//     }
//     setSelectedBoards(newBoards);
//   };

//   const isDeviceSelected = (boardIndex, deviceId) => selectedBoards[boardIndex]?.devices?.includes(deviceId) || false;
//   const addBoard = () => setSelectedBoards([...selectedBoards, { board_id: '', devices: [] }]);
//   const removeBoard = (index) => setSelectedBoards(selectedBoards.filter((_, i) => i !== index));

//   const updateBoardId = (index, boardId) => {
//     const newBoards = [...selectedBoards];
//     newBoards[index] = { board_id: boardId, devices: [] };
//     setSelectedBoards(newBoards);
//   };

//   const validateForm = () => {
//     const newErrors = {};
//     if (!roomName.trim()) newErrors.roomName = 'Room name is required';
//     if (selectedBoards.length === 0) newErrors.boards = 'Please add at least one board';

//     selectedBoards.forEach((board, index) => {
//       if (!board.board_id) newErrors[`board_${index}`] = 'Please select a board';
//       if (!board.devices || board.devices.length === 0) newErrors[`devices_${index}`] = 'Please select at least one device';
//     });

//     setErrors(newErrors);
//     return Object.keys(newErrors).length === 0;
//   };

//   const handleSave = async () => {
//     if (!validateForm()) return;
//     try {
//       if (editMode) {
//         await dispatch(updateRoom({ id: currentRoomId, data: { room_name: roomName, boards: selectedBoards } })).unwrap();
//       } else {
//         await dispatch(createRoom({ room_name: roomName, boards: selectedBoards })).unwrap();
//       }
//       dispatch(fetchRooms());
//       handleClose();
//     } catch (err) {
//       console.error("Save failed:", err);
//     }
//   };

//   const handleClose = () => {
//     setShowModal(false);
//     setEditMode(false);
//     setCurrentRoomId(null);
//     setRoomName('');
//     setSelectedBoards([]);
//     setSearchQuery('');
//     setErrors({});
//   };

//   const handleEdit = async (room) => {
//     try {
//       const roomDetails = await dispatch(fetchRoomById(room.roomId)).unwrap();
//       setEditMode(true);
//       setCurrentRoomId(room.roomId);
//       setRoomName(roomDetails.room_name);
//       setSelectedBoards(roomDetails.boards.map(b => ({ board_id: b.board_id, devices: Object.keys(b.devices || {}) })));
//       setShowModal(true);
//     } catch (err) {
//       console.error("Edit failed:", err);
//     }
//   };

//   const deleteRoomHandler = async (roomId) => {
//     if (window.confirm('Are you sure you want to delete this room?')) {
//       try {
//         await dispatch(deleteRoom(roomId)).unwrap();
//       } catch (err) {
//         console.error('Delete failed:', err);
//       }
//     }
//   };

//   // APP TOGGLE POWER (ON / OFF) WITH 10s VERIFICATION & DEFAULT SPEED 1
//   const toggleDevice = async (boardId, deviceId, currentState) => {
//     const isCurrentlyOn = [1, 2, 3].includes(currentState);
//     const newState = isCurrentlyOn ? 0 : 1;

//     const pendingKey = `${boardId}_${deviceId}`;
//     const mainStateKey = `${boardId}_${deviceId}`;

//     const originalState = firebaseDeviceStates[mainStateKey] ?? currentState;

//     pendingCommandsRef.current[pendingKey] = {
//       originalState,
//       newState,
//       timestamp: Date.now()
//     };

//     setFirebaseDeviceStates(prev => ({ ...prev, [mainStateKey]: newState }));
//     forceUpdate({});

//     console.log(`⏳ App Power Toggle Sent for ${deviceId}: ${originalState} -> ${newState}. Waiting 10s for _Res.`);
//     dispatch(toggleDeviceInRoomOptimistic({ deviceName: deviceId }));

//     try {
//       await dispatch(updateDeviceState({
//         roomId: viewingRoom,
//         boardId,
//         deviceName: deviceId,
//         state: newState
//       })).unwrap();

//       timeoutRefs.current[pendingKey] = setTimeout(() => {
//         if (pendingCommandsRef.current[pendingKey]) {
//           console.warn(`⚠️ 10s Timeout: No response for ${deviceId}. Reverting state back to ${originalState}`);
//           setFirebaseDeviceStates(prev => ({ ...prev, [mainStateKey]: originalState }));
//           delete pendingCommandsRef.current[pendingKey];
//           delete timeoutRefs.current[pendingKey];
//           dispatch(clearDeviceUpdating({ deviceName: deviceId }));
//           forceUpdate({});
//         }
//       }, 10000);

//     } catch (err) {
//       console.error("Toggle API failed:", err);
//       delete pendingCommandsRef.current[pendingKey];
//       if (timeoutRefs.current[pendingKey]) clearTimeout(timeoutRefs.current[pendingKey]);
//       setFirebaseDeviceStates(prev => ({ ...prev, [mainStateKey]: originalState }));
//       forceUpdate({});
//     }
//   };

//   // FAN SPEED CONTROL (1: Slow, 2: Medium, 3: High) WITH 10s VERIFICATION & ROLLBACK
//   const toggleFanSpeed = async (boardId, deviceId, targetSpeed) => {
//     const pendingKey = `${boardId}_${deviceId}`;
//     const mainStateKey = `${boardId}_${deviceId}`;

//     const previousSpeed = firebaseDeviceStates[mainStateKey] ?? 1;

//     if (previousSpeed === targetSpeed) return;

//     setSpeedUpdating(deviceId);

//     pendingCommandsRef.current[pendingKey] = {
//       originalState: previousSpeed,
//       newState: targetSpeed,
//       timestamp: Date.now()
//     };

//     setFirebaseDeviceStates(prev => ({ ...prev, [mainStateKey]: targetSpeed }));
//     forceUpdate({});

//     console.log(`⏳ Fan Speed change for ${deviceId}: ${previousSpeed} -> ${targetSpeed}. Waiting 10s for _Res.`);

//     try {
//       await dispatch(updateDeviceState({
//         roomId: viewingRoom,
//         boardId,
//         deviceName: deviceId,
//         state: targetSpeed
//       })).unwrap();

//       timeoutRefs.current[pendingKey] = setTimeout(() => {
//         if (pendingCommandsRef.current[pendingKey]) {
//           console.warn(`⚠️ 10s Speed Timeout for ${deviceId}. Reverting back to speed ${previousSpeed}`);
//           setFirebaseDeviceStates(prev => ({ ...prev, [mainStateKey]: previousSpeed }));
//           delete pendingCommandsRef.current[pendingKey];
//           delete timeoutRefs.current[pendingKey];
//           setSpeedUpdating(null);
//           forceUpdate({});
//         }
//       }, 10000);

//     } catch (err) {
//       console.error("Speed update failed:", err);
//       delete pendingCommandsRef.current[pendingKey];
//       if (timeoutRefs.current[pendingKey]) clearTimeout(timeoutRefs.current[pendingKey]);
//       setFirebaseDeviceStates(prev => ({ ...prev, [mainStateKey]: previousSpeed }));
//       setSpeedUpdating(null);
//       forceUpdate({});
//     }
//   };

//   const getDeviceIcon = (type) => {
//     switch (type) {
//       case 'fan': return <Fan size={20} />;
//       case 'curtain': return <Wind size={20} />;
//       default: return <Lightbulb size={20} />;
//     }
//   };

//   const getBoardName = (boardId) => {
//     const board = boards.find(b => b.boardId === boardId);
//     return board ? board.board_name : boardId;
//   };

//   // ROOM DETAILS VIEW
//   if (viewingRoom) {
//     if (loading || !currentRoom) {
//       return (
//         <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 flex items-center justify-center">
//           <Loader2 className="animate-spin text-teal-600" size={48} />
//         </div>
//       );
//     }

//     const devices = [];

//     currentRoom.boards.forEach(board => {
//       Object.keys(board.devices || {}).forEach(deviceId => {
//         const type = deviceId.startsWith("Fan_") ? "fan" : "switch";

//         const mainStateKey = `${board.board_id}_${deviceId}`;
//         const resKey = `${board.board_id}_${deviceId}_Res`;
//         const pendingKey = `${board.board_id}_${deviceId}`;

//         const isPending = Boolean(pendingCommandsRef.current[pendingKey]);

//         const hardwareResState = firebaseDeviceStates[resKey];
//         const mainState = firebaseDeviceStates[mainStateKey];

//         const confirmedState = hardwareResState ?? mainState ?? board.devices[deviceId]?.status ?? board.devices[deviceId]?.command ?? 0;
//         const optimisticState = pendingCommandsRef.current[pendingKey]?.newState ?? mainState ?? confirmedState;

//         const displayState = isPending ? optimisticState : confirmedState;

//         devices.push({
//           id: deviceId,
//           boardId: board.board_id,
//           name: deviceId.replace("_", " "),
//           type,
//           status: Number(displayState),
//           isUpdating: isPending
//         });
//       });
//     });

//     return (
//       <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-3 md:p-4">
//         <div className="max-w-7xl mx-auto">
//           <div className="mb-6">
//             <button
//               onClick={() => setViewingRoom(null)}
//               className="flex items-center gap-2 text-slate-600 hover:text-slate-800 mb-4 transition-colors"
//             >
//               <ArrowLeft size={20} />
//               <span className="font-medium">Back to Rooms</span>
//             </button>

//             <div className="flex items-center justify-between">
//               <div>
//                 <h1 className="text-lg font-bold text-teal-600 mb-0.5">
//                   {currentRoom.room_name}
//                 </h1>
//                 <p className="text-slate-600 text-sm">
//                   {currentRoom.boards.length} Board{currentRoom.boards.length !== 1 ? 's' : ''}
//                 </p>
//               </div>

//               {/* Realtime Live Indicator */}
//               <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold ${connectionStatus === 'connected' ? 'bg-green-100 text-green-700' :
//                 connectionStatus === 'error' ? 'bg-red-100 text-red-700' : 'bg-yellow-100 text-yellow-700'
//                 }`}>
//                 <div className={`w-2 h-2 rounded-full ${connectionStatus === 'connected' ? 'bg-green-500 animate-pulse' :
//                   connectionStatus === 'error' ? 'bg-red-500' : 'bg-yellow-500 animate-pulse'
//                   }`} />
//                 <span>{connectionStatus === 'connected' ? 'Live' : connectionStatus === 'error' ? 'Error' : 'Connecting'}</span>
//               </div>
//             </div>
//           </div>

//           <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
//             <div className="bg-white rounded-xl p-5 shadow-sm">
//               <p className="text-slate-600 text-sm uppercase tracking-wide mb-1 font-medium">Total Devices</p>
//               <p className="text-3xl font-bold text-slate-800">{devices.length}</p>
//             </div>
//             <div className="bg-white rounded-xl p-5 shadow-sm">
//               <p className="text-green-600 text-sm uppercase tracking-wide mb-1 font-medium">Active Devices</p>
//               <p className="text-3xl font-bold text-green-700">
//                 {devices.filter(d => [1, 2, 3].includes(d.status)).length}
//               </p>
//             </div>
//             <div className="bg-white rounded-xl p-5 shadow-sm">
//               <p className="text-blue-600 text-sm uppercase tracking-wide mb-1 font-medium">Inactive Devices</p>
//               <p className="text-3xl font-bold text-blue-700">
//                 {devices.filter(d => ![1, 2, 3].includes(d.status)).length}
//               </p>
//             </div>
//           </div>

//           <div>
//             <h2 className="text-md font-semibold text-slate-800 mb-2">Device Controls</h2>
//             <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
//               {devices.map(device => {
//                 const isOn = [1, 2, 3].includes(device.status);
//                 const showYellowIndicator = device.isUpdating;
//                 const isThisSpeedUpdating = speedUpdating === device.id;

//                 return (
//                   <div
//                     key={`${device.boardId}_${device.id}`}
//                     className={`bg-white rounded-2xl p-5 transition-all duration-300 relative overflow-hidden ${isOn ? 'shadow-lg shadow-teal-500/20' : 'shadow-md'
//                       } ${showYellowIndicator ? 'opacity-90' : 'hover:shadow-xl hover:-translate-y-1.5'}`}
//                   >
//                     {showYellowIndicator && (
//                       <div className="absolute top-0 left-0 right-0 h-1 w-full bg-yellow-400 animate-pulse" />
//                     )}

//                     <div className="flex items-start justify-between mb-4">
//                       <div className="flex items-center gap-4">
//                         <div className={`p-3.5 rounded-lg ${isOn ? "bg-teal-100 text-teal-600" : "bg-slate-100 text-slate-400"}`}>
//                           {getDeviceIcon(device.type)}
//                         </div>
//                         <div>
//                           <h3 className="font-semibold text-slate-800 text-lg">{device.name}</h3>
//                           <p className="text-sm text-slate-500 capitalize">{device.type}</p>
//                           <p className="text-xs text-slate-400">{getBoardName(device.boardId)}</p>
//                         </div>
//                       </div>
//                       <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${showYellowIndicator ? "bg-yellow-100 text-yellow-700" :
//                         isOn ? "bg-green-100 text-green-700" : "bg-slate-100 text-slate-600"
//                         }`}>
//                         {showYellowIndicator ? "SYNCING" : (isOn ? "ON" : "OFF")}
//                       </span>
//                     </div>

//                     <div className="mt-6 pt-5 border-t border-slate-100">
//                       <div className="flex items-center justify-between mb-5">
//                         <span className="text-sm font-medium text-slate-700">
//                           {showYellowIndicator ? "Syncing hardware..." : (isOn ? "Device is ON" : "Device is OFF")}
//                         </span>

//                         <div className="relative w-12 h-7 flex items-center">
//                           {showYellowIndicator ? (
//                             <Loader2 size={24} className="animate-spin text-yellow-600" />
//                           ) : (
//                             <button
//                               onClick={() => toggleDevice(device.boardId, device.id, device.status)}
//                               role="switch"
//                               aria-checked={isOn}
//                               className={`relative inline-flex h-7 w-12 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out ${isOn ? 'bg-teal-600' : 'bg-slate-200'
//                                 }`}
//                             >
//                               <span
//                                 className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${isOn ? 'translate-x-5' : 'translate-x-0'
//                                   }`}
//                               />
//                             </button>
//                           )}
//                         </div>
//                       </div>

//                       {/* FAN SPEED CONTROLS (1: Slow, 2: Medium, 3: High) */}
//                       {device.type === 'fan' && isOn && (
//                         <div className="mt-5 pt-5 border-t border-slate-100">
//                           <div className="flex items-center justify-between mb-3">
//                             <h4 className="text-sm font-medium text-slate-700">Fan Speed</h4>
//                             {(isThisSpeedUpdating || showYellowIndicator) && (
//                               <Loader2 size={16} className="animate-spin text-teal-600" />
//                             )}
//                           </div>
//                           <div className="grid grid-cols-3 gap-2">
//                             {[
//                               { label: 'Slow', value: 1 },
//                               { label: 'Medium', value: 2 },
//                               { label: 'High', value: 3 }
//                             ].map(speedObj => (
//                               <button
//                                 key={speedObj.value}
//                                 onClick={() => toggleFanSpeed(device.boardId, device.id, speedObj.value)}
//                                 disabled={showYellowIndicator}
//                                 className={`w-full py-2.5 rounded-lg font-semibold text-sm transition-all ${device.status === speedObj.value
//                                   ? 'bg-teal-600 text-white shadow-md'
//                                   : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
//                                   } disabled:opacity-50 disabled:cursor-not-allowed`}
//                               >
//                                 {speedObj.label}
//                               </button>
//                             ))}
//                           </div>
//                         </div>
//                       )}
//                     </div>
//                   </div>
//                 );
//               })}
//             </div>
//           </div>
//         </div>
//       </div>
//     );
//   }

//   // ROOMS LIST VIEW
//   return (
//     <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-3 md:p-4">
//       <div className="max-w-7xl mx-auto space-y-6">
//         {error && (
//           <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded-lg flex items-center gap-3">
//             <AlertCircle className="text-red-500" size={20} />
//             <p className="text-red-700 flex-1">{error}</p>
//             <button onClick={() => dispatch(clearError())} className="text-red-500 hover:text-red-700">
//               <X size={20} />
//             </button>
//           </div>
//         )}

//         {success && (
//           <div className="bg-green-50 border-l-4 border-green-500 p-4 rounded-lg flex items-center gap-3">
//             <CheckCircle className="text-green-500" size={20} />
//             <p className="text-green-700 flex-1">Operation completed successfully!</p>
//             <button onClick={() => dispatch(clearSuccess())} className="text-green-500 hover:text-green-700">
//               <X size={20} />
//             </button>
//           </div>
//         )}

//         <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
//           <div>
//             <h1 className="text-lg font-bold text-teal-600 mb-0.5">Room Management</h1>
//             <p className="text-slate-600 text-sm">Track and control devices by room</p>
//           </div>
//           <button
//             onClick={() => setShowModal(true)}
//             disabled={loading}
//             className="bg-gradient-to-r from-teal-500 to-teal-600 hover:from-teal-600 hover:to-teal-700 text-white px-4 py-2.5 rounded-xl flex items-center gap-2 transition-all shadow-lg font-semibold"
//           >
//             {loading ? <Loader2 size={20} className="animate-spin" /> : <Plus size={20} />}
//             <span>Add New Room</span>
//           </button>
//         </div>

//         {loading && rooms.length === 0 ? (
//           <div className="flex justify-center items-center py-20">
//             <Loader2 className="animate-spin text-teal-600" size={48} />
//           </div>
//         ) : (
//           <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
//             {rooms.length === 0 ? (
//               <div className="col-span-full bg-white rounded-2xl p-12 text-center shadow-sm">
//                 <p className="text-slate-600 mb-6">No rooms created yet.</p>
//               </div>
//             ) : (
//               rooms.map(room => (
//                 <div key={room.roomId} className="bg-white rounded-2xl p-4 shadow-sm hover:shadow-lg transition-all">
//                   <div className="flex justify-between items-start mb-4">
//                     <div className="flex items-center gap-4">
//                       <div className="bg-purple-100 p-3 rounded-xl">
//                         <Layers className="text-purple-600" size={24} />
//                       </div>
//                       <div>
//                         <h2 className="text-sm font-semibold text-slate-800">{room.room_name}</h2>
//                         <p className="text-slate-600 text-sm">{room.total_devices} devices</p>
//                       </div>
//                     </div>
//                     <div className="flex gap-2">
//                       <button onClick={() => handleEdit(room)} className="p-2 text-teal-600 hover:bg-teal-50 rounded-lg">
//                         <Edit2 size={18} />
//                       </button>
//                       <button onClick={() => deleteRoomHandler(room.roomId)} className="p-2 text-red-600 hover:bg-red-50 rounded-lg">
//                         <Trash2 size={18} />
//                       </button>
//                     </div>
//                   </div>

//                   {/* RESTORED: Active Devices Card & Stats */}
//                   <div className="space-y-4">
//                     <div className="bg-blue-50 p-4 rounded-xl flex items-center justify-between">
//                       <div>
//                         <p className="text-xs uppercase font-semibold text-blue-700 mb-0.5">Active Devices</p>
//                         <p className="text-sm tracking-wide font-bold text-slate-800">
//                           {room.active_devices ?? 0} / {room.total_devices ?? 0}
//                         </p>
//                       </div>
//                       <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${(room.active_devices ?? 0) > 0 ? 'bg-green-100 text-green-700' : 'bg-slate-200 text-slate-600'
//                         }`}>
//                         {(room.active_devices ?? 0) > 0 ? 'In Use' : 'All Off'}
//                       </span>
//                     </div>
//                   </div>

//                   <button
//                     onClick={() => setViewingRoom(room.roomId)}
//                     className="w-full mt-4 bg-teal-600 hover:bg-teal-700 text-white py-3 rounded-xl flex items-center justify-center gap-2 transition-all font-semibold"
//                   >
//                     Control Devices <span>→</span>
//                   </button>
//                 </div>
//               ))
//             )}
//           </div>
//         )}

//         {/* CREATE / EDIT MODAL */}
//         {showModal && (
//           <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50 backdrop-blur-sm">
//             <div className="bg-white rounded-xl w-full max-w-4xl overflow-hidden shadow-2xl">
//               <div className="bg-slate-800 text-white px-6 py-5 flex justify-between items-center">
//                 <h2 className="text-2xl font-bold">{editMode ? 'Edit Room' : 'Add New Room'}</h2>
//                 <button onClick={handleClose}><X size={24} /></button>
//               </div>
//               <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
//                 <input
//                   type="text"
//                   value={roomName}
//                   onChange={(e) => setRoomName(e.target.value)}
//                   placeholder="Room Name"
//                   className="w-full px-4 py-3 border-2 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
//                 />
//                 <div className="flex justify-between items-center">
//                   <label className="font-semibold text-slate-700">Boards</label>
//                   <button onClick={addBoard} className="bg-teal-500 text-white px-3 py-1.5 rounded-lg flex items-center gap-1">
//                     <Plus size={16} /> Add Board
//                   </button>
//                 </div>
//                 {selectedBoards.map((board, boardIndex) => (
//                   <div key={boardIndex} className="bg-slate-50 p-4 rounded-xl border space-y-3">
//                     <select
//                       value={board.board_id}
//                       onChange={(e) => updateBoardId(boardIndex, e.target.value)}
//                       className="w-full p-3 border rounded-xl"
//                     >
//                       <option value="">Select Board</option>
//                       {boards.map(b => (
//                         <option key={b.boardId} value={b.boardId}>{b.board_name}</option>
//                       ))}
//                     </select>

//                     {board.board_id && (
//                       <div className="max-h-40 overflow-y-auto bg-white p-2 rounded-xl space-y-1">
//                         {getAvailableDevices(board.board_id).map(device => (
//                           <div
//                             key={device.id}
//                             onClick={() => toggleDeviceSelection(boardIndex, device)}
//                             className={`p-2.5 rounded-lg cursor-pointer flex justify-between ${isDeviceSelected(boardIndex, device.id) ? 'bg-teal-100 border-teal-500' : 'bg-slate-50'
//                               }`}
//                           >
//                             <span>{device.name}</span>
//                             <input type="checkbox" checked={isDeviceSelected(boardIndex, device.id)} readOnly />
//                           </div>
//                         ))}
//                       </div>
//                     )}
//                   </div>
//                 ))}
//               </div>
//               <div className="bg-slate-50 px-6 py-4 flex justify-end gap-3">
//                 <button onClick={handleClose} className="px-5 py-2.5 border rounded-xl font-semibold">Cancel</button>
//                 <button onClick={handleSave} className="bg-teal-600 text-white px-6 py-2.5 rounded-xl font-semibold">Save</button>
//               </div>
//             </div>
//           </div>
//         )}
//       </div>
//     </div>
//   );
// };

// export default Rooms;



// import React, { useState, useEffect, useRef } from "react";
// import { useDispatch, useSelector } from 'react-redux';
// import { Layers, Edit2, Trash2, Plus, X, Search, Lightbulb, Fan, Wind, ArrowLeft, Loader2, AlertCircle, CheckCircle } from 'lucide-react';
// import {
//   fetchRooms,
//   fetchRoomById,
//   createRoom,
//   updateRoom,
//   deleteRoom,
//   updateDeviceState,
//   fetchBoards,
//   clearError,
//   clearSuccess,
//   clearCurrentRoom,
//   toggleDeviceInRoomOptimistic,
//   clearDeviceUpdating
// } from "../components/redux/slices/roomSlice";

// import { database, auth } from "../config/firebase";
// import { ref, onValue, off } from "firebase/database";

// const Rooms = () => {
//   const dispatch = useDispatch();

//   // Redux state
//   const { rooms, boards, currentRoom, loading, error, success, deviceUpdating } = useSelector(state => state.rooms);

//   // Local UI state
//   const [showModal, setShowModal] = useState(false);
//   const [editMode, setEditMode] = useState(false);
//   const [currentRoomId, setCurrentRoomId] = useState(null);
//   const [roomName, setRoomName] = useState('');
//   const [selectedBoards, setSelectedBoards] = useState([]);
//   const [searchQuery, setSearchQuery] = useState('');
//   const [errors, setErrors] = useState({});
//   const [viewingRoom, setViewingRoom] = useState(null);
//   const [speedUpdating, setSpeedUpdating] = useState(null);

//   // Auth User ID State
//   const [currentUid, setCurrentUid] = useState(auth.currentUser?.uid);

//   // Real-time Firebase Device States
//   const [firebaseDeviceStates, setFirebaseDeviceStates] = useState({});
//   const [connectionStatus, setConnectionStatus] = useState('connecting');

//   // Track pending commands (free-hand, no timeouts)
//   const pendingCommandsRef = useRef({});

//   // Force re-render state for immediate UI feedback
//   const [, forceUpdate] = useState({});

//   // 1. Auth Observer
//   useEffect(() => {
//     const unsubscribeAuth = auth.onAuthStateChanged((user) => {
//       if (user) {
//         setCurrentUid(user.uid);
//       } else {
//         const localUid = localStorage.getItem("userId");
//         setCurrentUid(localUid || null);
//       }
//     });
//     return () => unsubscribeAuth();
//   }, []);

//   // Fetch initial boards and rooms
//   useEffect(() => {
//     dispatch(fetchBoards());
//     dispatch(fetchRooms());
//   }, [dispatch]);

//   // Auto-clear messages
//   useEffect(() => {
//     if (success) {
//       const timer = setTimeout(() => dispatch(clearSuccess()), 3000);
//       return () => clearTimeout(timer);
//     }
//   }, [success, dispatch]);

//   useEffect(() => {
//     if (error) {
//       const timer = setTimeout(() => dispatch(clearError()), 5000);
//       return () => clearTimeout(timer);
//     }
//   }, [error, dispatch]);

//   // Fetch current room details
//   useEffect(() => {
//     if (viewingRoom) {
//       dispatch(fetchRoomById(viewingRoom));
//       return () => {
//         dispatch(clearCurrentRoom());
//       };
//     }
//   }, [viewingRoom, dispatch]);

//   // Cleanup on unmount
//   useEffect(() => {
//     return () => {
//       pendingCommandsRef.current = {};
//     };
//   }, []);

//   // 2. REALTIME FIREBASE LISTENER
//   useEffect(() => {
//     if (!viewingRoom || !currentRoom || !currentRoom.boards || !currentUid) return;

//     setConnectionStatus("connecting");
//     const listeners = [];

//     currentRoom.boards.forEach(board => {
//       const boardPath = `users/${currentUid}/${board.board_id}`;
//       const boardRef = ref(database, boardPath);

//       const unsubscribe = onValue(
//         boardRef,
//         (snapshot) => {
//           if (snapshot.exists()) {
//             const boardData = snapshot.val();

//             setFirebaseDeviceStates(prev => {
//               const updated = { ...prev };
//               Object.keys(boardData).forEach(key => {
//                 updated[`${board.board_id}_${key}`] = boardData[key];
//               });
//               return updated;
//             });

//             setConnectionStatus("connected");
//           } else {
//             setConnectionStatus("connected");
//           }
//         },
//         (error) => {
//           console.error("Firebase Listener Error:", error);
//           setConnectionStatus("error");
//         }
//       );

//       listeners.push({ ref: boardRef, unsubscribe });
//     });

//     return () => {
//       listeners.forEach(({ ref: boardRef }) => off(boardRef));
//       setFirebaseDeviceStates({});
//       pendingCommandsRef.current = {};
//     };
//   }, [viewingRoom, currentRoom, currentUid]);

//   // 3. APP TOGGLE & SPEED CONFIRMATION (_Res)
//   // useEffect(() => {
//   //   if (!currentRoom || !currentRoom.boards) return;

//   //   currentRoom.boards.forEach(board => {
//   //     Object.keys(board.devices || {}).forEach(deviceName => {
//   //       const pendingKey = `${board.board_id}_${deviceName}`;
//   //       const resStateKey = `${board.board_id}_${deviceName}_Res`;

//   //       const pending = pendingCommandsRef.current[pendingKey];
//   //       const resVal = firebaseDeviceStates[resStateKey];

//   //       if (pending && resVal !== undefined) {
//   //         if (Number(resVal) === Number(pending.newState)) {
//   //           console.log(`✅ Target state (${pending.newState}) Confirmed by Hardware for ${deviceName}`);
//   //           delete pendingCommandsRef.current[pendingKey];
//   //           dispatch(clearDeviceUpdating({ deviceName }));
//   //           setSpeedUpdating(null);
//   //           forceUpdate({});
//   //         }
//   //       }
//   //     });
//   //   });
//   // }, [firebaseDeviceStates, currentRoom, dispatch]);
//   // Rooms.js ke Effect 3 me:
//   useEffect(() => {
//     if (!currentRoom || !currentRoom.boards) return;

//     currentRoom.boards.forEach(board => {
//       Object.keys(board.devices || {}).forEach(deviceName => {
//         const pendingKey = `${board.board_id}_${deviceName}`;
//         const resStateKey = `${board.board_id}_${deviceName}_Res`;

//         const pending = pendingCommandsRef.current[pendingKey];
//         const resVal = firebaseDeviceStates[resStateKey];

//         // Sirf aur sirf tab clear hoga jab actual hardware _Res response dega
//         if (pending && resVal !== undefined) {
//           if (Number(resVal) === Number(pending.newState)) {
//             console.log(`✅ Target state confirmed by Hardware for ${deviceName}`);
//             delete pendingCommandsRef.current[pendingKey];
//             dispatch(clearDeviceUpdating({ deviceName }));
//             setSpeedUpdating(null);
//             forceUpdate({});
//           }
//         }
//       });
//     });
//   }, [firebaseDeviceStates, currentRoom, dispatch]);

//   const getAvailableDevices = (boardId) => {
//     if (!boardId) return [];
//     const board = boards.find(b => b.boardId === boardId);
//     if (!board) return [];

//     const fanKeys = board.fanKeys || Object.keys(board).filter(key => key.startsWith("Fan_") && !key.endsWith("_Res"));
//     const switchKeys = board.switchKeys || Object.keys(board).filter(key => key.startsWith("Switch_") && !key.endsWith("_Res"));

//     const devices = [
//       ...fanKeys.map(key => ({ id: key, name: key.replace("_", " "), type: "fan" })),
//       ...switchKeys.map(key => ({ id: key, name: key.replace("_", " "), type: "switch" }))
//     ];

//     return devices.filter(device => device.name.toLowerCase().includes(searchQuery.toLowerCase()));
//   };

//   const toggleDeviceSelection = (boardIndex, device) => {
//     const newBoards = [...selectedBoards];
//     const board = newBoards[boardIndex];
//     if (!board.devices) board.devices = [];

//     if (board.devices.includes(device.id)) {
//       board.devices = board.devices.filter(id => id !== device.id);
//     } else {
//       board.devices.push(device.id);
//     }
//     setSelectedBoards(newBoards);
//   };

//   const isDeviceSelected = (boardIndex, deviceId) => selectedBoards[boardIndex]?.devices?.includes(deviceId) || false;
//   const addBoard = () => setSelectedBoards([...selectedBoards, { board_id: '', devices: [] }]);
//   const removeBoard = (index) => setSelectedBoards(selectedBoards.filter((_, i) => i !== index));

//   const updateBoardId = (index, boardId) => {
//     const newBoards = [...selectedBoards];
//     newBoards[index] = { board_id: boardId, devices: [] };
//     setSelectedBoards(newBoards);
//   };

//   const validateForm = () => {
//     const newErrors = {};
//     if (!roomName.trim()) newErrors.roomName = 'Room name is required';
//     if (selectedBoards.length === 0) newErrors.boards = 'Please add at least one board';

//     selectedBoards.forEach((board, index) => {
//       if (!board.board_id) newErrors[`board_${index}`] = 'Please select a board';
//       if (!board.devices || board.devices.length === 0) newErrors[`devices_${index}`] = 'Please select at least one device';
//     });

//     setErrors(newErrors);
//     return Object.keys(newErrors).length === 0;
//   };

//   const handleSave = async () => {
//     if (!validateForm()) return;
//     try {
//       if (editMode) {
//         await dispatch(updateRoom({ id: currentRoomId, data: { room_name: roomName, boards: selectedBoards } })).unwrap();
//       } else {
//         await dispatch(createRoom({ room_name: roomName, boards: selectedBoards })).unwrap();
//       }
//       dispatch(fetchRooms());
//       handleClose();
//     } catch (err) {
//       console.error("Save failed:", err);
//     }
//   };

//   const handleClose = () => {
//     setShowModal(false);
//     setEditMode(false);
//     setCurrentRoomId(null);
//     setRoomName('');
//     setSelectedBoards([]);
//     setSearchQuery('');
//     setErrors({});
//   };

//   const handleEdit = async (room) => {
//     try {
//       const roomDetails = await dispatch(fetchRoomById(room.roomId)).unwrap();
//       setEditMode(true);
//       setCurrentRoomId(room.roomId);
//       setRoomName(roomDetails.room_name);
//       setSelectedBoards(roomDetails.boards.map(b => ({ board_id: b.board_id, devices: Object.keys(b.devices || {}) })));
//       setShowModal(true);
//     } catch (err) {
//       console.error("Edit failed:", err);
//     }
//   };

//   const deleteRoomHandler = async (roomId) => {
//     if (window.confirm('Are you sure you want to delete this room?')) {
//       try {
//         await dispatch(deleteRoom(roomId)).unwrap();
//       } catch (err) {
//         console.error('Delete failed:', err);
//       }
//     }
//   };

//   // APP TOGGLE POWER (ON / OFF) - FREE HAND
//   const toggleDevice = async (boardId, deviceId, currentState) => {
//     const isCurrentlyOn = [1, 2, 3].includes(currentState);
//     const newState = isCurrentlyOn ? 0 : 1;

//     const pendingKey = `${boardId}_${deviceId}`;
//     const mainStateKey = `${boardId}_${deviceId}`;

//     const originalState = firebaseDeviceStates[mainStateKey] ?? currentState;

//     pendingCommandsRef.current[pendingKey] = {
//       originalState,
//       newState,
//       timestamp: Date.now()
//     };

//     setFirebaseDeviceStates(prev => ({ ...prev, [mainStateKey]: newState }));
//     forceUpdate({});

//     console.log(`⏳ App Power Toggle Sent for ${deviceId}: ${originalState} -> ${newState}. Waiting for _Res.`);
//     dispatch(toggleDeviceInRoomOptimistic({ deviceName: deviceId }));

//     try {
//       await dispatch(updateDeviceState({
//         roomId: viewingRoom,
//         boardId,
//         deviceName: deviceId,
//         state: newState
//       })).unwrap();
//     } catch (err) {
//       console.error("Toggle API failed:", err);
//       delete pendingCommandsRef.current[pendingKey];
//       setFirebaseDeviceStates(prev => ({ ...prev, [mainStateKey]: originalState }));
//       dispatch(clearDeviceUpdating({ deviceName: deviceId }));
//       forceUpdate({});
//     }
//   };

//   // FAN SPEED CONTROL (1, 2, 3) - FREE HAND
//   const toggleFanSpeed = async (boardId, deviceId, targetSpeed) => {
//     const pendingKey = `${boardId}_${deviceId}`;
//     const mainStateKey = `${boardId}_${deviceId}`;

//     const previousSpeed = firebaseDeviceStates[mainStateKey] ?? 1;

//     if (previousSpeed === targetSpeed) return;

//     setSpeedUpdating(deviceId);

//     pendingCommandsRef.current[pendingKey] = {
//       originalState: previousSpeed,
//       newState: targetSpeed,
//       timestamp: Date.now()
//     };

//     setFirebaseDeviceStates(prev => ({ ...prev, [mainStateKey]: targetSpeed }));
//     forceUpdate({});

//     console.log(`⏳ Fan Speed change for ${deviceId}: ${previousSpeed} -> ${targetSpeed}. Waiting for _Res.`);

//     try {
//       await dispatch(updateDeviceState({
//         roomId: viewingRoom,
//         boardId,
//         deviceName: deviceId,
//         state: targetSpeed
//       })).unwrap();
//     } catch (err) {
//       console.error("Speed update failed:", err);
//       delete pendingCommandsRef.current[pendingKey];
//       setFirebaseDeviceStates(prev => ({ ...prev, [mainStateKey]: previousSpeed }));
//       setSpeedUpdating(null);
//       forceUpdate({});
//     }
//   };

//   const getDeviceIcon = (type) => {
//     switch (type) {
//       case 'fan': return <Fan size={20} />;
//       case 'curtain': return <Wind size={20} />;
//       default: return <Lightbulb size={20} />;
//     }
//   };

//   const getBoardName = (boardId) => {
//     const board = boards.find(b => b.boardId === boardId);
//     return board ? board.board_name : boardId;
//   };

//   // ROOM DETAILS VIEW
//   if (viewingRoom) {
//     if (loading || !currentRoom) {
//       return (
//         <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 flex items-center justify-center">
//           <Loader2 className="animate-spin text-teal-600" size={48} />
//         </div>
//       );
//     }

//     const devices = [];

//     currentRoom.boards.forEach(board => {
//       Object.keys(board.devices || {}).forEach(deviceId => {
//         const type = deviceId.startsWith("Fan_") ? "fan" : "switch";

//         const mainStateKey = `${board.board_id}_${deviceId}`;
//         const resKey = `${board.board_id}_${deviceId}_Res`;
//         const pendingKey = `${board.board_id}_${deviceId}`;

//         const isPending = Boolean(pendingCommandsRef.current[pendingKey]);

//         const hardwareResState = firebaseDeviceStates[resKey];
//         const mainState = firebaseDeviceStates[mainStateKey];

//         const valA = Number(mainState ?? board.devices[deviceId]?.status ?? 0);
//         const valRes = hardwareResState !== undefined ? Number(hardwareResState) : valA;

//         // INDICATOR STATUS RESOLUTION:
//         // 1. Different -> Yellow (Syncing)
//         // 2. Both 0 -> Red (Off)
//         // 3. Both equal & non-zero (1-1, 2-2, etc.) -> Green (Active)
//         let indicatorColor = 'red';
//         let indicatorText = 'OFF';

//         if (valA !== valRes || isPending) {
//           indicatorColor = 'yellow';
//           indicatorText = 'SYNCING';
//         } else if (valA === 0 && valRes === 0) {
//           indicatorColor = 'red';
//           indicatorText = 'OFF';
//         } else if (valA === valRes && valA > 0) {
//           indicatorColor = 'green';
//           indicatorText = 'ON';
//         }

//         // Toggle state optimistic rehta hai jab tak pending ho
//         const displayState = isPending ? (pendingCommandsRef.current[pendingKey]?.newState ?? valA) : valA;

//         devices.push({
//           id: deviceId,
//           boardId: board.board_id,
//           name: deviceId.replace("_", " "),
//           type,
//           status: Number(displayState),
//           indicatorColor,
//           indicatorText,
//           isUpdating: indicatorColor === 'yellow'
//         });
//       });
//     });

//     return (
//       <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-3 md:p-4">
//         <div className="max-w-7xl mx-auto">
//           <div className="mb-6">
//             <button
//               onClick={() => setViewingRoom(null)}
//               className="flex items-center gap-2 text-slate-600 hover:text-slate-800 mb-4 transition-colors"
//             >
//               <ArrowLeft size={20} />
//               <span className="font-medium">Back to Rooms</span>
//             </button>

//             <div className="flex items-center justify-between">
//               <div>
//                 <h1 className="text-lg font-bold text-teal-600 mb-0.5">
//                   {currentRoom.room_name}
//                 </h1>
//                 <p className="text-slate-600 text-sm">
//                   {currentRoom.boards.length} Board{currentRoom.boards.length !== 1 ? 's' : ''}
//                 </p>
//               </div>

//               {/* Realtime Live Indicator */}
//               <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold ${connectionStatus === 'connected' ? 'bg-green-100 text-green-700' :
//                 connectionStatus === 'error' ? 'bg-red-100 text-red-700' : 'bg-yellow-100 text-yellow-700'
//                 }`}>
//                 <div className={`w-2 h-2 rounded-full ${connectionStatus === 'connected' ? 'bg-green-500 animate-pulse' :
//                   connectionStatus === 'error' ? 'bg-red-500' : 'bg-yellow-500 animate-pulse'
//                   }`} />
//                 <span>{connectionStatus === 'connected' ? 'Live' : connectionStatus === 'error' ? 'Error' : 'Connecting'}</span>
//               </div>
//             </div>
//           </div>

//           <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
//             <div className="bg-white rounded-xl p-5 shadow-sm">
//               <p className="text-slate-600 text-sm uppercase tracking-wide mb-1 font-medium">Total Devices</p>
//               <p className="text-3xl font-bold text-slate-800">{devices.length}</p>
//             </div>
//             <div className="bg-white rounded-xl p-5 shadow-sm">
//               <p className="text-green-600 text-sm uppercase tracking-wide mb-1 font-medium">Active Devices</p>
//               <p className="text-3xl font-bold text-green-700">
//                 {devices.filter(d => [1, 2, 3].includes(d.status)).length}
//               </p>
//             </div>
//             <div className="bg-white rounded-xl p-5 shadow-sm">
//               <p className="text-blue-600 text-sm uppercase tracking-wide mb-1 font-medium">Inactive Devices</p>
//               <p className="text-3xl font-bold text-blue-700">
//                 {devices.filter(d => ![1, 2, 3].includes(d.status)).length}
//               </p>
//             </div>
//           </div>

//           <div>
//             <h2 className="text-md font-semibold text-slate-800 mb-2">Device Controls</h2>
//             <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
//               {devices.map(device => {
//                 const isOn = [1, 2, 3].includes(device.status);
//                 const isSyncing = device.indicatorColor === 'yellow';
//                 const isThisSpeedUpdating = speedUpdating === device.id;

//                 return (
//                   <div
//                     key={`${device.boardId}_${device.id}`}
//                     className={`bg-white rounded-2xl p-5 transition-all duration-300 relative overflow-hidden ${isOn ? 'shadow-lg shadow-teal-500/20' : 'shadow-md'
//                       } ${isSyncing ? 'opacity-95' : 'hover:shadow-xl hover:-translate-y-1.5'}`}
//                   >
//                     {isSyncing && (
//                       <div className="absolute top-0 left-0 right-0 h-1 w-full bg-yellow-400 animate-pulse" />
//                     )}

//                     <div className="flex items-start justify-between mb-4">
//                       <div className="flex items-center gap-4">
//                         <div className={`p-3.5 rounded-lg ${isOn ? "bg-teal-100 text-teal-600" : "bg-slate-100 text-slate-400"}`}>
//                           {getDeviceIcon(device.type)}
//                         </div>
//                         <div>
//                           <h3 className="font-semibold text-slate-800 text-lg">{device.name}</h3>
//                           <p className="text-sm text-slate-500 capitalize">{device.type}</p>
//                           <p className="text-xs text-slate-400">{getBoardName(device.boardId)}</p>
//                         </div>
//                       </div>

//                       {/* RED / YELLOW / GREEN BADGE */}
//                       <span className={`text-xs font-semibold px-2.5 py-1 rounded-full flex items-center gap-1.5 ${device.indicatorColor === 'yellow'
//                           ? 'bg-yellow-100 text-yellow-800 border border-yellow-300'
//                           : device.indicatorColor === 'green'
//                             ? 'bg-green-100 text-green-700 border border-green-300'
//                             : 'bg-red-100 text-red-700 border border-red-300'
//                         }`}>
//                         <span className={`w-2 h-2 rounded-full ${device.indicatorColor === 'yellow'
//                             ? 'bg-yellow-500 animate-pulse'
//                             : device.indicatorColor === 'green'
//                               ? 'bg-green-500'
//                               : 'bg-red-500'
//                           }`} />
//                         {device.indicatorText}
//                       </span>
//                     </div>

//                     <div className="mt-6 pt-5 border-t border-slate-100">
//                       <div className="flex items-center justify-between mb-5">
//                         <span className="text-sm font-medium text-slate-700">
//                           {isSyncing ? "Syncing with hardware..." : (isOn ? "Device is ON" : "Device is OFF")}
//                         </span>

//                         <div className="relative w-12 h-7 flex items-center">
//                           <button
//                             onClick={() => toggleDevice(device.boardId, device.id, device.status)}
//                             role="switch"
//                             aria-checked={isOn}
//                             className={`relative inline-flex h-7 w-12 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out ${isOn ? 'bg-teal-600' : 'bg-slate-200'
//                               }`}
//                           >
//                             <span
//                               className={`pointer-events-none inline-block h-6 w-6 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${isOn ? 'translate-x-5' : 'translate-x-0'
//                                 }`}
//                             />
//                           </button>
//                         </div>
//                       </div>

//                       {/* FAN SPEED CONTROLS (1: Slow, 2: Medium, 3: High) */}
//                       {device.type === 'fan' && isOn && (
//                         <div className="mt-5 pt-5 border-t border-slate-100">
//                           <div className="flex items-center justify-between mb-3">
//                             <h4 className="text-sm font-medium text-slate-700">Fan Speed</h4>
//                             {(isThisSpeedUpdating || isSyncing) && (
//                               <Loader2 size={16} className="animate-spin text-teal-600" />
//                             )}
//                           </div>
//                           <div className="grid grid-cols-3 gap-2">
//                             {[
//                               { label: 'Slow', value: 1 },
//                               { label: 'Medium', value: 2 },
//                               { label: 'High', value: 3 }
//                             ].map(speedObj => (
//                               <button
//                                 key={speedObj.value}
//                                 onClick={() => toggleFanSpeed(device.boardId, device.id, speedObj.value)}
//                                 className={`w-full py-2.5 rounded-lg font-semibold text-sm transition-all ${device.status === speedObj.value
//                                   ? 'bg-teal-600 text-white shadow-md'
//                                   : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
//                                   }`}
//                               >
//                                 {speedObj.label}
//                               </button>
//                             ))}
//                           </div>
//                         </div>
//                       )}
//                     </div>
//                   </div>
//                 );
//               })}
//             </div>
//           </div>
//         </div>
//       </div>
//     );
//   }

//   // ROOMS LIST VIEW
//   return (
//     <div className="min-h-screen bg-gradient-to-br from-slate-50 to-slate-100 p-3 md:p-4">
//       <div className="max-w-7xl mx-auto space-y-6">
//         {error && (
//           <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded-lg flex items-center gap-3">
//             <AlertCircle className="text-red-500" size={20} />
//             <p className="text-red-700 flex-1">{error}</p>
//             <button onClick={() => dispatch(clearError())} className="text-red-500 hover:text-red-700">
//               <X size={20} />
//             </button>
//           </div>
//         )}

//         {success && (
//           <div className="bg-green-50 border-l-4 border-green-500 p-4 rounded-lg flex items-center gap-3">
//             <CheckCircle className="text-green-500" size={20} />
//             <p className="text-green-700 flex-1">Operation completed successfully!</p>
//             <button onClick={() => dispatch(clearSuccess())} className="text-green-500 hover:text-green-700">
//               <X size={20} />
//             </button>
//           </div>
//         )}

//         <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
//           <div>
//             <h1 className="text-lg font-bold text-teal-600 mb-0.5">Room Management</h1>
//             <p className="text-slate-600 text-sm">Track and control devices by room</p>
//           </div>
//           <button
//             onClick={() => setShowModal(true)}
//             disabled={loading}
//             className="bg-gradient-to-r from-teal-500 to-teal-600 hover:from-teal-600 hover:to-teal-700 text-white px-4 py-2.5 rounded-xl flex items-center gap-2 transition-all shadow-lg font-semibold"
//           >
//             {loading ? <Loader2 size={20} className="animate-spin" /> : <Plus size={20} />}
//             <span>Add New Room</span>
//           </button>
//         </div>

//         {loading && rooms.length === 0 ? (
//           <div className="flex justify-center items-center py-20">
//             <Loader2 className="animate-spin text-teal-600" size={48} />
//           </div>
//         ) : (
//           <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
//             {rooms.length === 0 ? (
//               <div className="col-span-full bg-white rounded-2xl p-12 text-center shadow-sm">
//                 <p className="text-slate-600 mb-6">No rooms created yet.</p>
//               </div>
//             ) : (
//               rooms.map(room => (
//                 <div key={room.roomId} className="bg-white rounded-2xl p-4 shadow-sm hover:shadow-lg transition-all">
//                   <div className="flex justify-between items-start mb-4">
//                     <div className="flex items-center gap-4">
//                       <div className="bg-purple-100 p-3 rounded-xl">
//                         <Layers className="text-purple-600" size={24} />
//                       </div>
//                       <div>
//                         <h2 className="text-sm font-semibold text-slate-800">{room.room_name}</h2>
//                         <p className="text-slate-600 text-sm">{room.total_devices} devices</p>
//                       </div>
//                     </div>
//                     <div className="flex gap-2">
//                       <button onClick={() => handleEdit(room)} className="p-2 text-teal-600 hover:bg-teal-50 rounded-lg">
//                         <Edit2 size={18} />
//                       </button>
//                       <button onClick={() => deleteRoomHandler(room.roomId)} className="p-2 text-red-600 hover:bg-red-50 rounded-lg">
//                         <Trash2 size={18} />
//                       </button>
//                     </div>
//                   </div>

//                   <div className="space-y-4">
//                     <div className="bg-blue-50 p-4 rounded-xl flex items-center justify-between">
//                       <div>
//                         <p className="text-xs uppercase font-semibold text-blue-700 mb-0.5">Active Devices</p>
//                         <p className="text-sm tracking-wide font-bold text-slate-800">
//                           {room.active_devices ?? 0} / {room.total_devices ?? 0}
//                         </p>
//                       </div>
//                       <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${(room.active_devices ?? 0) > 0 ? 'bg-green-100 text-green-700' : 'bg-slate-200 text-slate-600'
//                         }`}>
//                         {(room.active_devices ?? 0) > 0 ? 'In Use' : 'All Off'}
//                       </span>
//                     </div>
//                   </div>

//                   <button
//                     onClick={() => setViewingRoom(room.roomId)}
//                     className="w-full mt-4 bg-teal-600 hover:bg-teal-700 text-white py-3 rounded-xl flex items-center justify-center gap-2 transition-all font-semibold"
//                   >
//                     Control Devices <span>→</span>
//                   </button>
//                 </div>
//               ))
//             )}
//           </div>
//         )}

//         {/* CREATE / EDIT MODAL */}
//         {showModal && (
//           <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50 backdrop-blur-sm">
//             <div className="bg-white rounded-xl w-full max-w-4xl overflow-hidden shadow-2xl">
//               <div className="bg-slate-800 text-white px-6 py-5 flex justify-between items-center">
//                 <h2 className="text-2xl font-bold">{editMode ? 'Edit Room' : 'Add New Room'}</h2>
//                 <button onClick={handleClose}><X size={24} /></button>
//               </div>
//               <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
//                 <input
//                   type="text"
//                   value={roomName}
//                   onChange={(e) => setRoomName(e.target.value)}
//                   placeholder="Room Name"
//                   className="w-full px-4 py-3 border-2 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500"
//                 />
//                 <div className="flex justify-between items-center">
//                   <label className="font-semibold text-slate-700">Boards</label>
//                   <button onClick={addBoard} className="bg-teal-500 text-white px-3 py-1.5 rounded-lg flex items-center gap-1">
//                     <Plus size={16} /> Add Board
//                   </button>
//                 </div>
//                 {selectedBoards.map((board, boardIndex) => (
//                   <div key={boardIndex} className="bg-slate-50 p-4 rounded-xl border space-y-3">
//                     <select
//                       value={board.board_id}
//                       onChange={(e) => updateBoardId(boardIndex, e.target.value)}
//                       className="w-full p-3 border rounded-xl"
//                     >
//                       <option value="">Select Board</option>
//                       {boards.map(b => (
//                         <option key={b.boardId} value={b.boardId}>{b.board_name}</option>
//                       ))}
//                     </select>

//                     {board.board_id && (
//                       <div className="max-h-40 overflow-y-auto bg-white p-2 rounded-xl space-y-1">
//                         {getAvailableDevices(board.board_id).map(device => (
//                           <div
//                             key={device.id}
//                             onClick={() => toggleDeviceSelection(boardIndex, device)}
//                             className={`p-2.5 rounded-lg cursor-pointer flex justify-between ${isDeviceSelected(boardIndex, device.id) ? 'bg-teal-100 border-teal-500' : 'bg-slate-50'
//                               }`}
//                           >
//                             <span>{device.name}</span>
//                             <input type="checkbox" checked={isDeviceSelected(boardIndex, device.id)} readOnly />
//                           </div>
//                         ))}
//                       </div>
//                     )}
//                   </div>
//                 ))}
//               </div>
//               <div className="bg-slate-50 px-6 py-4 flex justify-end gap-3">
//                 <button onClick={handleClose} className="px-5 py-2.5 border rounded-xl font-semibold">Cancel</button>
//                 <button onClick={handleSave} className="bg-teal-600 text-white px-6 py-2.5 rounded-xl font-semibold">Save</button>
//               </div>
//             </div>
//           </div>
//         )}
//       </div>
//     </div>
//   );
// };

// export default Rooms;


// import React, { useState, useEffect, useRef } from "react";
// import { useDispatch, useSelector } from "react-redux";
// import {
//   Layers,
//   Edit3,
//   Trash2,
//   Plus,
//   X,
//   Lightbulb,
//   Fan,
//   Wind,
//   ArrowLeft,
//   Loader2,
//   AlertCircle,
//   CheckCircle2,
//   Power,
//   Sliders,
//   Check
// } from "lucide-react";
// import {
//   fetchRooms,
//   fetchRoomById,
//   createRoom,
//   updateRoom,
//   deleteRoom,
//   updateDeviceState,
//   fetchBoards,
//   clearError,
//   clearSuccess,
//   clearCurrentRoom,
//   toggleDeviceInRoomOptimistic,
//   clearDeviceUpdating
// } from "../components/redux/slices/roomSlice";

// import { database, auth } from "../config/firebase";
// import { ref, onValue, off, set } from "firebase/database";

// const Rooms = () => {
//   const dispatch = useDispatch();

//   const { rooms, boards, currentRoom, loading, error, success } = useSelector(
//     (state) => state.rooms
//   );

//   const [showModal, setShowModal] = useState(false);
//   const [editMode, setEditMode] = useState(false);
//   const [currentRoomId, setCurrentRoomId] = useState(null);
//   const [roomName, setRoomName] = useState("");
//   const [selectedBoards, setSelectedBoards] = useState([]);
//   const [searchQuery, setSearchQuery] = useState("");
//   const [errors, setErrors] = useState({});
//   const [viewingRoom, setViewingRoom] = useState(null);
//   const [speedUpdating, setSpeedUpdating] = useState(null);

//   const [currentUid, setCurrentUid] = useState(auth.currentUser?.uid);
//   const [firebaseDeviceStates, setFirebaseDeviceStates] = useState({});
//   const [connectionStatus, setConnectionStatus] = useState("connecting");

//   const pendingCommandsRef = useRef({});
//   const [, forceUpdate] = useState({});

//   useEffect(() => {
//     const unsubscribeAuth = auth.onAuthStateChanged((user) => {
//       if (user) {
//         setCurrentUid(user.uid);
//       } else {
//         const localUid = localStorage.getItem("userId");
//         setCurrentUid(localUid || null);
//       }
//     });
//     return () => unsubscribeAuth();
//   }, []);

//   useEffect(() => {
//     dispatch(fetchBoards());
//     dispatch(fetchRooms());
//   }, [dispatch]);

//   useEffect(() => {
//     if (success) {
//       const timer = setTimeout(() => dispatch(clearSuccess()), 3000);
//       return () => clearTimeout(timer);
//     }
//   }, [success, dispatch]);

//   useEffect(() => {
//     if (error) {
//       const timer = setTimeout(() => dispatch(clearError()), 5000);
//       return () => clearTimeout(timer);
//     }
//   }, [error, dispatch]);

//   useEffect(() => {
//     if (viewingRoom) {
//       dispatch(fetchRoomById(viewingRoom));
//       return () => {
//         dispatch(clearCurrentRoom());
//       };
//     }
//   }, [viewingRoom, dispatch]);

//   useEffect(() => {
//     return () => {
//       pendingCommandsRef.current = {};
//     };
//   }, []);

//   // 2. Realtime Firebase Listener & Hardware Auto-Sync
//   useEffect(() => {
//     if (!viewingRoom || !currentRoom || !currentRoom.boards || !currentUid) return;

//     setConnectionStatus("connecting");
//     const listeners = [];

//     currentRoom.boards.forEach((board) => {
//       const boardPath = `users/${currentUid}/${board.board_id}`;
//       const boardRef = ref(database, boardPath);

//       const unsubscribe = onValue(
//         boardRef,
//         (snapshot) => {
//           if (snapshot.exists()) {
//             const boardData = snapshot.val();

//             setFirebaseDeviceStates((prev) => {
//               const updated = { ...prev };
//               Object.keys(boardData).forEach((key) => {
//                 updated[`${board.board_id}_${key}`] = boardData[key];
//               });
//               return updated;
//             });

//             // Hardware-First Detection
//             Object.keys(board.devices || {}).forEach((deviceName) => {
//               const resKey = `${deviceName}_Res`;
//               const pendingKey = `${board.board_id}_${deviceName}`;

//               if (boardData[resKey] !== undefined) {
//                 const resValue = boardData[resKey];
//                 const mainValue = boardData[deviceName];

//                 if (!pendingCommandsRef.current[pendingKey] && mainValue !== resValue) {
//                   const deviceRef = ref(
//                     database,
//                     `users/${currentUid}/${board.board_id}/${deviceName}`
//                   );
//                   set(deviceRef, resValue).catch((err) =>
//                     console.error("Auto sync error:", err)
//                   );
//                 }
//               }
//             });

//             setConnectionStatus("connected");
//           } else {
//             setConnectionStatus("connected");
//           }
//         },
//         (error) => {
//           console.error("Firebase Listener Error:", error);
//           setConnectionStatus("error");
//         }
//       );

//       listeners.push({ ref: boardRef, unsubscribe });
//     });

//     return () => {
//       listeners.forEach(({ ref: boardRef }) => off(boardRef));
//       setFirebaseDeviceStates({});
//       pendingCommandsRef.current = {};
//     };
//   }, [viewingRoom, currentRoom, currentUid]);

//   // 3. Hardware confirmation (_Res)
//   useEffect(() => {
//     if (!currentRoom || !currentRoom.boards) return;

//     currentRoom.boards.forEach((board) => {
//       Object.keys(board.devices || {}).forEach((deviceName) => {
//         const pendingKey = `${board.board_id}_${deviceName}`;
//         const resStateKey = `${board.board_id}_${deviceName}_Res`;

//         const pending = pendingCommandsRef.current[pendingKey];
//         const resVal = firebaseDeviceStates[resStateKey];

//         if (pending && resVal !== undefined) {
//           if (Number(resVal) === Number(pending.newState)) {
//             delete pendingCommandsRef.current[pendingKey];
//             dispatch(clearDeviceUpdating({ deviceName }));
//             setSpeedUpdating(null);
//             forceUpdate({});
//           }
//         }
//       });
//     });
//   }, [firebaseDeviceStates, currentRoom, dispatch]);

//   const getAvailableDevices = (boardId) => {
//     if (!boardId) return [];
//     const board = boards.find((b) => b.boardId === boardId);
//     if (!board) return [];

//     const fanKeys =
//       board.fanKeys ||
//       Object.keys(board).filter(
//         (key) => key.startsWith("Fan_") && !key.endsWith("_Res")
//       );
//     const switchKeys =
//       board.switchKeys ||
//       Object.keys(board).filter(
//         (key) => key.startsWith("Switch_") && !key.endsWith("_Res")
//       );

//     const devices = [
//       ...fanKeys.map((key) => ({
//         id: key,
//         name: key.replace("_", " "),
//         type: "fan"
//       })),
//       ...switchKeys.map((key) => ({
//         id: key,
//         name: key.replace("_", " "),
//         type: "switch"
//       }))
//     ];

//     return devices.filter((device) =>
//       device.name.toLowerCase().includes(searchQuery.toLowerCase())
//     );
//   };

//   const toggleDeviceSelection = (boardIndex, device) => {
//     const newBoards = [...selectedBoards];
//     const board = newBoards[boardIndex];
//     if (!board.devices) board.devices = [];

//     if (board.devices.includes(device.id)) {
//       board.devices = board.devices.filter((id) => id !== device.id);
//     } else {
//       board.devices.push(device.id);
//     }
//     setSelectedBoards(newBoards);
//   };

//   const isDeviceSelected = (boardIndex, deviceId) =>
//     selectedBoards[boardIndex]?.devices?.includes(deviceId) || false;
//   const addBoard = () =>
//     setSelectedBoards([...selectedBoards, { board_id: "", devices: [] }]);
//   const removeBoard = (index) =>
//     setSelectedBoards(selectedBoards.filter((_, i) => i !== index));

//   const updateBoardId = (index, boardId) => {
//     const newBoards = [...selectedBoards];
//     newBoards[index] = { board_id: boardId, devices: [] };
//     setSelectedBoards(newBoards);
//   };

//   const validateForm = () => {
//     const newErrors = {};
//     if (!roomName.trim()) newErrors.roomName = "Room name is required";
//     if (selectedBoards.length === 0)
//       newErrors.boards = "Please add at least one board";

//     selectedBoards.forEach((board, index) => {
//       if (!board.board_id)
//         newErrors[`board_${index}`] = "Please select a board";
//       if (!board.devices || board.devices.length === 0)
//         newErrors[`devices_${index}`] = "Please select at least one device";
//     });

//     setErrors(newErrors);
//     return Object.keys(newErrors).length === 0;
//   };

//   const handleSave = async () => {
//     if (!validateForm()) return;
//     try {
//       if (editMode) {
//         await dispatch(
//           updateRoom({
//             id: currentRoomId,
//             data: { room_name: roomName, boards: selectedBoards }
//           })
//         ).unwrap();
//       } else {
//         await dispatch(
//           createRoom({ room_name: roomName, boards: selectedBoards })
//         ).unwrap();
//       }
//       dispatch(fetchRooms());
//       handleClose();
//     } catch (err) {
//       console.error("Save failed:", err);
//     }
//   };

//   const handleClose = () => {
//     setShowModal(false);
//     setEditMode(false);
//     setCurrentRoomId(null);
//     setRoomName("");
//     setSelectedBoards([]);
//     setSearchQuery("");
//     setErrors({});
//   };

//   const handleEdit = async (room) => {
//     try {
//       const roomDetails = await dispatch(fetchRoomById(room.roomId)).unwrap();
//       setEditMode(true);
//       setCurrentRoomId(room.roomId);
//       setRoomName(roomDetails.room_name);
//       setSelectedBoards(
//         roomDetails.boards.map((b) => ({
//           board_id: b.board_id,
//           devices: Object.keys(b.devices || {})
//         }))
//       );
//       setShowModal(true);
//     } catch (err) {
//       console.error("Edit failed:", err);
//     }
//   };

//   const deleteRoomHandler = async (roomId) => {
//     if (window.confirm("Are you sure you want to delete this room?")) {
//       try {
//         await dispatch(deleteRoom(roomId)).unwrap();
//       } catch (err) {
//         console.error("Delete failed:", err);
//       }
//     }
//   };

//   // Device power toggle
//   const setDevicePower = async (boardId, deviceId, targetState) => {
//     const pendingKey = `${boardId}_${deviceId}`;
//     const mainStateKey = `${boardId}_${deviceId}`;
//     const resKey = `${boardId}_${deviceId}_Res`;

//     const currentRes = firebaseDeviceStates[resKey];
//     const originalState =
//       currentRes !== undefined
//         ? Number(currentRes)
//         : firebaseDeviceStates[mainStateKey] ?? 0;

//     if (originalState === targetState && !pendingCommandsRef.current[pendingKey])
//       return;

//     pendingCommandsRef.current[pendingKey] = {
//       originalState,
//       newState: targetState,
//       timestamp: Date.now()
//     };

//     setFirebaseDeviceStates((prev) => ({ ...prev, [mainStateKey]: targetState }));
//     forceUpdate({});

//     dispatch(toggleDeviceInRoomOptimistic({ deviceName: deviceId }));

//     try {
//       await dispatch(
//         updateDeviceState({
//           roomId: viewingRoom,
//           boardId,
//           deviceName: deviceId,
//           state: targetState
//         })
//       ).unwrap();
//     } catch (err) {
//       console.error("Device update API failed:", err);
//       delete pendingCommandsRef.current[pendingKey];
//       setFirebaseDeviceStates((prev) => ({
//         ...prev,
//         [mainStateKey]: originalState
//       }));
//       dispatch(clearDeviceUpdating({ deviceName: deviceId }));
//       forceUpdate({});
//     }
//   };

//   // Fan speed toggle
//   const toggleFanSpeed = async (boardId, deviceId, targetSpeed) => {
//     const pendingKey = `${boardId}_${deviceId}`;
//     const mainStateKey = `${boardId}_${deviceId}`;
//     const resKey = `${boardId}_${deviceId}_Res`;

//     const previousSpeed =
//       firebaseDeviceStates[resKey] ?? firebaseDeviceStates[mainStateKey] ?? 1;

//     if (previousSpeed === targetSpeed) return;

//     setSpeedUpdating(deviceId);

//     pendingCommandsRef.current[pendingKey] = {
//       originalState: previousSpeed,
//       newState: targetSpeed,
//       timestamp: Date.now()
//     };

//     setFirebaseDeviceStates((prev) => ({
//       ...prev,
//       [mainStateKey]: targetSpeed
//     }));
//     forceUpdate({});

//     try {
//       await dispatch(
//         updateDeviceState({
//           roomId: viewingRoom,
//           boardId,
//           deviceName: deviceId,
//           state: targetSpeed
//         })
//       ).unwrap();
//     } catch (err) {
//       console.error("Speed update failed:", err);
//       delete pendingCommandsRef.current[pendingKey];
//       setFirebaseDeviceStates((prev) => ({
//         ...prev,
//         [mainStateKey]: previousSpeed
//       }));
//       setSpeedUpdating(null);
//       forceUpdate({});
//     }
//   };

//   const getDeviceIcon = (type) => {
//     switch (type) {
//       case "fan":
//         return <Fan size={20} />;
//       case "curtain":
//         return <Wind size={20} />;
//       default:
//         return <Lightbulb size={20} />;
//     }
//   };

//   const getBoardName = (boardId) => {
//     const board = boards.find((b) => b.boardId === boardId);
//     return board ? board.board_name : boardId;
//   };

//   // ROOM DETAILS VIEW
//   if (viewingRoom) {
//     if (loading || !currentRoom) {
//       return (
//         <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center gap-3">
//           <Loader2 className="animate-spin text-slate-600" size={32} />
//           <p className="text-xs font-medium text-slate-500">Loading devices...</p>
//         </div>
//       );
//     }

//     const devices = [];

//     currentRoom.boards.forEach((board) => {
//       Object.keys(board.devices || {}).forEach((deviceId) => {
//         const type = deviceId.startsWith("Fan_") ? "fan" : "switch";

//         const mainStateKey = `${board.board_id}_${deviceId}`;
//         const resKey = `${board.board_id}_${deviceId}_Res`;
//         const pendingKey = `${board.board_id}_${deviceId}`;

//         const isPending = Boolean(pendingCommandsRef.current[pendingKey]);

//         const hardwareResState = firebaseDeviceStates[resKey];
//         const mainState = firebaseDeviceStates[mainStateKey];

//         const valCommand = Number(
//           mainState ?? board.devices[deviceId]?.status ?? 0
//         );
//         const valRes =
//           hardwareResState !== undefined ? Number(hardwareResState) : valCommand;

//         const effectiveState = isPending
//           ? pendingCommandsRef.current[pendingKey]?.newState ?? valCommand
//           : valRes;

//         let indicatorColor = "red";

//         if (
//           isPending ||
//           (hardwareResState !== undefined && valCommand !== Number(hardwareResState))
//         ) {
//           indicatorColor = "yellow";
//         } else if (effectiveState === 0) {
//           indicatorColor = "red";
//         } else {
//           indicatorColor = "green";
//         }

//         devices.push({
//           id: deviceId,
//           boardId: board.board_id,
//           name: deviceId.replace("_", " "),
//           type,
//           status: Number(effectiveState),
//           valRes,
//           valCommand,
//           indicatorColor,
//           isPending
//         });
//       });
//     });
//     const activeCount = devices.filter((d) => [1, 2, 3].includes(d.status)).length;
//     const inactiveCount = devices.filter((d) => d.status === 0).length;
//     return (
//       <div className="min-h-screen bg-[#f8fafc] text-slate-800 p-4 md:p-6 font-sans">
//         <div className="max-w-7xl mx-auto space-y-5">
//           {/* Top Back Nav & Room Header */}
//           <div className="flex items-center justify-between">
//             <button
//               onClick={() => setViewingRoom(null)}
//               className="flex items-center gap-2 text-slate-600 hover:text-slate-900 transition-colors text-sm font-semibold"
//             >
//               <ArrowLeft size={18} />
//               <span>Back to Rooms</span>
//             </button>

//             <div className="flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium border border-slate-200 bg-white shadow-2xs">
//               <span
//                 className={`w-2 h-2 rounded-full ${connectionStatus === "connected"
//                     ? "bg-emerald-500"
//                     : connectionStatus === "error"
//                       ? "bg-rose-500"
//                       : "bg-amber-400 animate-pulse"
//                   }`}
//               />
//               <span className="text-slate-600 font-medium">
//                 {connectionStatus === "connected"
//                   ? "Live Connected"
//                   : connectionStatus === "error"
//                     ? "Offline"
//                     : "Connecting..."}
//               </span>
//             </div>
//           </div>

//           <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
//             <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs">
//               <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
//                 Total Devices
//               </p>
//               <p className="text-3xl font-extrabold text-slate-800">{devices.length}</p>
//             </div>
//             <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs">
//               <p className="text-xs font-semibold text-emerald-600 uppercase tracking-wider mb-1">
//                 Active Devices
//               </p>
//               <p className="text-3xl font-extrabold text-emerald-600">{activeCount}</p>
//             </div>
//             <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs">
//               <p className="text-xs font-semibold text-rose-500 uppercase tracking-wider mb-1">
//                 Inactive Devices
//               </p>
//               <p className="text-3xl font-extrabold text-rose-500">{inactiveCount}</p>
//             </div>
//           </div>

//           {/* Device Cards Grid matching requested layout with softer colors */}
//           <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
//             {devices.map((device) => {
//               const isOn = [1, 2, 3].includes(device.status);
//               const isYellow = device.indicatorColor === "yellow";
//               const isGreen = device.indicatorColor === "green";

//               return (
//                 <div
//                   key={`${device.boardId}_${device.id}`}
//                   className={`bg-white rounded-2xl p-5 shadow-xs transition-all duration-200 border-[1.5px] ${isYellow
//                       ? "border-amber-400/90 shadow-amber-50"
//                       : isGreen
//                         ? "border-emerald-500/80 shadow-emerald-50"
//                         : "border-rose-400/70 shadow-rose-50"
//                     }`}
//                 >
//                   {/* Top Section: Icon, Title & Pill Badge */}
//                   <div className="flex items-start justify-between gap-3 mb-5">
//                     <div className="flex items-center gap-3">
//                       <div
//                         className={`w-11 h-11 rounded-xl flex items-center justify-center transition-colors ${isGreen
//                             ? "bg-emerald-50 text-emerald-600"
//                             : isYellow
//                               ? "bg-amber-50 text-amber-600"
//                               : "bg-slate-100 text-slate-500"
//                           }`}
//                       >
//                         {getDeviceIcon(device.type)}
//                       </div>
//                       <div>
//                         <h3 className="font-bold text-slate-800 text-base leading-tight">
//                           {device.name}
//                         </h3>
//                         <p className="text-xs text-slate-400 mt-0.5">
//                           {getBoardName(device.boardId)}
//                         </p>
//                       </div>
//                     </div>

//                     {/* Clean Outline Pill Badge */}
//                     <div
//                       className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border transition-colors ${isYellow
//                           ? "border-amber-300 bg-amber-50/60 text-amber-700"
//                           : isGreen
//                             ? "border-emerald-300 bg-emerald-50/60 text-emerald-700"
//                             : "border-rose-200 bg-rose-50/50 text-rose-600"
//                         }`}
//                     >
//                       <span
//                         className={`w-2 h-2 rounded-full ${isYellow
//                             ? "bg-amber-500 animate-pulse"
//                             : isGreen
//                               ? "bg-emerald-500"
//                               : "bg-rose-500"
//                           }`}
//                       />
//                       <span>{isYellow ? "SYNC" : isGreen ? "ON" : "OFF"}</span>
//                     </div>
//                   </div>

//                   {/* Dual Action Buttons on Soft Grey Pill Container */}
//                   <div className="flex items-center bg-[#f1f4f8] p-1.5 rounded-xl gap-2">
//                     <button
//                       onClick={() => setDevicePower(device.boardId, device.id, 1)}
//                       className={`flex-1 py-2.5 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${isOn
//                           ? "bg-emerald-600 text-white shadow-sm shadow-emerald-600/30"
//                           : "text-slate-600 hover:text-slate-800"
//                         }`}
//                     >
//                       <Power size={14} />
//                       <span>TURN ON</span>
//                     </button>

//                     <button
//                       onClick={() => setDevicePower(device.boardId, device.id, 0)}
//                       className={`flex-1 py-2.5 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${!isOn
//                           ? "bg-rose-600 text-white shadow-sm shadow-rose-600/30"
//                           : "text-slate-600 hover:text-slate-800"
//                         }`}
//                     >
//                       <Power size={14} />
//                       <span>TURN OFF</span>
//                     </button>
//                   </div>

//                   {/* Fan Speed Panel (Matching the Screenshot Layout) */}
//                   {device.type === "fan" && isOn && (
//                     <div className="mt-4 pt-3 border-t border-slate-100">
//                       <div className="flex items-center justify-between mb-2">
//                         <span className="text-[11px] font-bold text-slate-400 tracking-wider flex items-center gap-1.5 uppercase">
//                           <Sliders size={12} />
//                           Speed Level
//                         </span>
//                         {speedUpdating === device.id && (
//                           <Loader2 size={12} className="animate-spin text-slate-500" />
//                         )}
//                       </div>
//                       <div className="grid grid-cols-3 gap-2">
//                         {[
//                           { label: "1 Low", value: 1 },
//                           { label: "2 Med", value: 2 },
//                           { label: "3 High", value: 3 }
//                         ].map((speedObj) => (
//                           <button
//                             key={speedObj.value}
//                             onClick={() =>
//                               toggleFanSpeed(
//                                 device.boardId,
//                                 device.id,
//                                 speedObj.value
//                               )
//                             }
//                             className={`py-1.5 rounded-lg text-xs font-bold transition-all border ${device.status === speedObj.value
//                                 ? "bg-slate-900 text-white border-slate-900 shadow-xs"
//                                 : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
//                               }`}
//                           >
//                             {speedObj.label}
//                           </button>
//                         ))}
//                       </div>
//                     </div>
//                   )}
//                 </div>
//               );
//             })}
//           </div>
//         </div>
//       </div>
//     );
//   }

//   // ROOMS LIST VIEW
//   return (
//     <div className="min-h-screen bg-[#f8fafc] text-slate-800 p-4 md:p-6 font-sans">
//       <div className="max-w-7xl mx-auto space-y-6">
//         {error && (
//           <div className="bg-rose-50 border border-rose-200 p-4 rounded-xl flex items-center gap-3 text-rose-700 text-xs font-semibold">
//             <AlertCircle size={18} className="text-rose-500 shrink-0" />
//             <p className="flex-1">{error}</p>
//             <button
//               onClick={() => dispatch(clearError())}
//               className="text-rose-500 hover:text-rose-700"
//             >
//               <X size={16} />
//             </button>
//           </div>
//         )}

//         {success && (
//           <div className="bg-emerald-50 border border-emerald-200 p-4 rounded-xl flex items-center gap-3 text-emerald-700 text-xs font-semibold">
//             <CheckCircle2 size={18} className="text-emerald-500 shrink-0" />
//             <p className="flex-1">Operation completed successfully.</p>
//             <button
//               onClick={() => dispatch(clearSuccess())}
//               className="text-emerald-500 hover:text-emerald-700"
//             >
//               <X size={16} />
//             </button>
//           </div>
//         )}

//         {/* Header Bar */}
//         <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white border border-slate-200/80 p-6 rounded-2xl shadow-xs">
//           <div>
//             <h1 className="text-xl font-bold tracking-tight text-slate-900">
//               Rooms Dashboard
//             </h1>
//             <p className="text-xs text-slate-500 mt-0.5">
//               Select room to control appliances
//             </p>
//           </div>
//           <button
//             onClick={() => setShowModal(true)}
//             disabled={loading}
//             className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2.5 rounded-xl flex items-center gap-2 transition-all font-bold text-xs shadow-sm shadow-emerald-600/20 disabled:opacity-50"
//           >
//             {loading ? (
//               <Loader2 size={16} className="animate-spin" />
//             ) : (
//               <Plus size={16} />
//             )}
//             <span>Add New Room</span>
//           </button>
//         </div>

//         {/* Room Grid */}
//         {loading && rooms.length === 0 ? (
//           <div className="flex flex-col items-center justify-center py-20 gap-3">
//             <Loader2 className="animate-spin text-slate-600" size={32} />
//             <p className="text-xs text-slate-400">Loading rooms...</p>
//           </div>
//         ) : (
//           <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
//             {rooms.length === 0 ? (
//               <div className="col-span-full bg-white border border-slate-200 rounded-2xl p-12 text-center">
//                 <p className="text-slate-400 text-sm mb-3">No rooms added yet.</p>
//                 <button
//                   onClick={() => setShowModal(true)}
//                   className="bg-emerald-600 text-white px-4 py-2 rounded-xl text-xs font-bold"
//                 >
//                   Create Room
//                 </button>
//               </div>
//             ) : (
//               rooms.map((room) => (
//                 <div
//                   key={room.roomId}
//                   className="bg-white border border-slate-200/80 hover:border-slate-300 rounded-2xl p-5 shadow-xs hover:shadow-md flex flex-col justify-between transition-all"
//                 >
//                   <div>
//                     <div className="flex justify-between items-start mb-4">
//                       <div className="flex items-center gap-3">
//                         <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center">
//                           <Layers size={18} />
//                         </div>
//                         <div>
//                           <h2 className="text-sm font-bold text-slate-900">
//                             {room.room_name}
//                           </h2>
//                           <p className="text-xs text-slate-400">
//                             {room.total_devices || 0} Devices Assigned
//                           </p>
//                         </div>
//                       </div>
//                       <div className="flex gap-1">
//                         <button
//                           onClick={() => handleEdit(room)}
//                           className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
//                           title="Edit Room"
//                         >
//                           <Edit3 size={15} />
//                         </button>
//                         <button
//                           onClick={() => deleteRoomHandler(room.roomId)}
//                           className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
//                           title="Delete Room"
//                         >
//                           <Trash2 size={15} />
//                         </button>
//                       </div>
//                     </div>

//                     <div className="bg-[#f8fafc] border border-slate-100 rounded-xl p-3 flex items-center justify-between mb-4">
//                       <span className="text-xs text-slate-500 font-medium">
//                         Active Switches
//                       </span>
//                       <span className="text-xs font-bold px-2 py-0.5 rounded-md bg-white border border-slate-200 text-slate-700">
//                         {room.active_devices ?? 0} / {room.total_devices ?? 0} ON
//                       </span>
//                     </div>
//                   </div>

//                   <button
//                     onClick={() => setViewingRoom(room.roomId)}
//                     className="w-full bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs py-2.5 rounded-xl transition-all flex items-center justify-center gap-1.5"
//                   >
//                     <span>Manage Switches</span>
//                     <span>→</span>
//                   </button>
//                 </div>
//               ))
//             )}
//           </div>
//         )}

//         {/* CREATE / EDIT MODAL */}
//         {showModal && (
//           <div className="fixed inset-0 bg-slate-900/40 flex items-center justify-center p-4 z-50 backdrop-blur-2xs">
//             <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-xl overflow-hidden shadow-xl">
//               <div className="border-b border-slate-100 px-6 py-4 flex justify-between items-center bg-slate-50/50">
//                 <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700">
//                   {editMode ? "Edit Room" : "Add New Room"}
//                 </h2>
//                 <button
//                   onClick={handleClose}
//                   className="text-slate-400 hover:text-slate-700"
//                 >
//                   <X size={18} />
//                 </button>
//               </div>

//               <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
//                 <div>
//                   <label className="block text-xs font-semibold text-slate-600 mb-1.5">
//                     Room Name
//                   </label>
//                   <input
//                     type="text"
//                     value={roomName}
//                     onChange={(e) => setRoomName(e.target.value)}
//                     placeholder="e.g. Office, Living Room"
//                     className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-slate-800 text-xs font-medium focus:outline-none focus:border-slate-800"
//                   />
//                   {errors.roomName && (
//                     <p className="text-rose-500 text-xs mt-1">{errors.roomName}</p>
//                   )}
//                 </div>

//                 <div className="flex justify-between items-center pt-2">
//                   <label className="text-xs font-semibold text-slate-600">
//                     Assigned Boards
//                   </label>
//                   <button
//                     onClick={addBoard}
//                     className="bg-slate-100 text-slate-700 border border-slate-200 px-2.5 py-1 rounded-lg text-xs font-semibold flex items-center gap-1 hover:bg-slate-200"
//                   >
//                     <Plus size={12} /> Add Board
//                   </button>
//                 </div>

//                 {selectedBoards.map((board, boardIndex) => (
//                   <div
//                     key={boardIndex}
//                     className="bg-slate-50 border border-slate-200 p-4 rounded-xl space-y-3"
//                   >
//                     <div className="flex gap-2">
//                       <select
//                         value={board.board_id}
//                         onChange={(e) => updateBoardId(boardIndex, e.target.value)}
//                         className="w-full p-2.5 bg-white border border-slate-200 rounded-lg text-xs text-slate-800 focus:outline-none"
//                       >
//                         <option value="">Select Board</option>
//                         {boards.map((b) => (
//                           <option key={b.boardId} value={b.boardId}>
//                             {b.board_name}
//                           </option>
//                         ))}
//                       </select>
//                       <button
//                         onClick={() => removeBoard(boardIndex)}
//                         className="p-2.5 text-slate-400 hover:text-rose-600 rounded-lg"
//                       >
//                         <Trash2 size={14} />
//                       </button>
//                     </div>

//                     {board.board_id && (
//                       <div className="max-h-40 overflow-y-auto bg-white p-2 rounded-lg border border-slate-200 space-y-1">
//                         {getAvailableDevices(board.board_id).map((device) => (
//                           <div
//                             key={device.id}
//                             onClick={() =>
//                               toggleDeviceSelection(boardIndex, device)
//                             }
//                             className={`p-2 rounded-md cursor-pointer flex justify-between items-center text-xs font-medium transition-colors ${isDeviceSelected(boardIndex, device.id)
//                                 ? "bg-slate-100 text-slate-900 font-semibold"
//                                 : "text-slate-500 hover:bg-slate-50"
//                               }`}
//                           >
//                             <span>{device.name}</span>
//                             {isDeviceSelected(boardIndex, device.id) && (
//                               <Check size={14} className="text-slate-800" />
//                             )}
//                           </div>
//                         ))}
//                       </div>
//                     )}
//                   </div>
//                 ))}
//               </div>

//               <div className="border-t border-slate-100 px-6 py-4 flex justify-end gap-2 bg-slate-50/50">
//                 <button
//                   onClick={handleClose}
//                   className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100"
//                 >
//                   Cancel
//                 </button>
//                 <button
//                   onClick={handleSave}
//                   className="bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2 rounded-xl text-xs font-bold"
//                 >
//                   Save Room
//                 </button>
//               </div>
//             </div>
//           </div>
//         )}
//       </div>
//     </div>
//   );
// };

// export default Rooms;


import React, { useState, useEffect, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  Layers,
  Edit3,
  Trash2,
  Plus,
  X,
  Lightbulb,
  Fan,
  Wind,
  ArrowLeft,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Power,
  Sliders,
  Check
} from "lucide-react";
import {
  fetchRooms,
  fetchRoomById,
  createRoom,
  updateRoom,
  deleteRoom,
  updateDeviceState,
  fetchBoards,
  clearError,
  clearSuccess,
  clearCurrentRoom,
  toggleDeviceInRoomOptimistic,
  clearDeviceUpdating
} from "../components/redux/slices/roomSlice";

import { database, auth } from "../config/firebase";
import { ref, onValue, off } from "firebase/database";

const Rooms = () => {
  const dispatch = useDispatch();

  const { rooms, boards, currentRoom, loading, error, success } = useSelector(
    (state) => state.rooms
  );

  const [showModal, setShowModal] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [currentRoomId, setCurrentRoomId] = useState(null);
  const [roomName, setRoomName] = useState("");
  const [selectedBoards, setSelectedBoards] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [errors, setErrors] = useState({});
  const [viewingRoom, setViewingRoom] = useState(null);
  const [speedUpdating, setSpeedUpdating] = useState(null);

  const [currentUid, setCurrentUid] = useState(auth.currentUser?.uid);
  const [firebaseDeviceStates, setFirebaseDeviceStates] = useState({});
  const [connectionStatus, setConnectionStatus] = useState("connecting");

  const pendingCommandsRef = useRef({});
  const [, forceUpdate] = useState({});

  useEffect(() => {
    const unsubscribeAuth = auth.onAuthStateChanged((user) => {
      if (user) {
        setCurrentUid(user.uid);
      } else {
        const localUid = localStorage.getItem("userId");
        setCurrentUid(localUid || null);
      }
    });
    return () => unsubscribeAuth();
  }, []);

  useEffect(() => {
    dispatch(fetchBoards());
    dispatch(fetchRooms());
  }, [dispatch]);

  useEffect(() => {
    if (success) {
      const timer = setTimeout(() => dispatch(clearSuccess()), 3000);
      return () => clearTimeout(timer);
    }
  }, [success, dispatch]);

  useEffect(() => {
    if (error) {
      const timer = setTimeout(() => dispatch(clearError()), 5000);
      return () => clearTimeout(timer);
    }
  }, [error, dispatch]);

  useEffect(() => {
    if (viewingRoom) {
      dispatch(fetchRoomById(viewingRoom));
      return () => {
        dispatch(clearCurrentRoom());
      };
    }
  }, [viewingRoom, dispatch]);

  useEffect(() => {
    return () => {
      pendingCommandsRef.current = {};
    };
  }, []);

  // 2. Realtime Firebase Listener
  useEffect(() => {
    if (!viewingRoom || !currentRoom || !currentRoom.boards || !currentUid) return;

    setConnectionStatus("connecting");
    const listeners = [];

    currentRoom.boards.forEach((board) => {
      const boardPath = `users/${currentUid}/${board.board_id}`;
      const boardRef = ref(database, boardPath);

      const unsubscribe = onValue(
        boardRef,
        (snapshot) => {
          if (snapshot.exists()) {
            const boardData = snapshot.val();

            setFirebaseDeviceStates((prev) => {
              const updated = { ...prev };
              Object.keys(boardData).forEach((key) => {
                updated[`${board.board_id}_${key}`] = boardData[key];
              });
              return updated;
            });

            setConnectionStatus("connected");
          } else {
            setConnectionStatus("connected");
          }
        },
        (error) => {
          console.error("Firebase Listener Error:", error);
          setConnectionStatus("error");
        }
      );

      listeners.push({ ref: boardRef, unsubscribe });
    });

    return () => {
      listeners.forEach(({ ref: boardRef }) => off(boardRef));
      setFirebaseDeviceStates({});
      pendingCommandsRef.current = {};
    };
  }, [viewingRoom, currentRoom, currentUid]);

  // 3. Hardware confirmation (_Res)
  useEffect(() => {
    if (!currentRoom || !currentRoom.boards) return;

    currentRoom.boards.forEach((board) => {
      Object.keys(board.devices || {}).forEach((deviceName) => {
        const pendingKey = `${board.board_id}_${deviceName}`;
        const resStateKey = `${board.board_id}_${deviceName}_Res`;

        const pending = pendingCommandsRef.current[pendingKey];
        const resVal = firebaseDeviceStates[resStateKey];

        if (pending && resVal !== undefined) {
          if (Number(resVal) === Number(pending.newState)) {
            delete pendingCommandsRef.current[pendingKey];
            dispatch(clearDeviceUpdating({ deviceName }));
            setSpeedUpdating(null);
            forceUpdate({});
          }
        }
      });
    });
  }, [firebaseDeviceStates, currentRoom, dispatch]);

  const getAvailableDevices = (boardId) => {
    if (!boardId) return [];
    const board = boards.find((b) => b.boardId === boardId);
    if (!board) return [];

    const fanKeys =
      board.fanKeys ||
      Object.keys(board).filter(
        (key) => key.startsWith("Fan_") && !key.endsWith("_Res")
      );
    const switchKeys =
      board.switchKeys ||
      Object.keys(board).filter(
        (key) => key.startsWith("Switch_") && !key.endsWith("_Res")
      );

    const devices = [
      ...fanKeys.map((key) => ({
        id: key,
        name: key.replace("_", " "),
        type: "fan"
      })),
      ...switchKeys.map((key) => ({
        id: key,
        name: key.replace("_", " "),
        type: "switch"
      }))
    ];

    return devices.filter((device) =>
      device.name.toLowerCase().includes(searchQuery.toLowerCase())
    );
  };

  const toggleDeviceSelection = (boardIndex, device) => {
    const newBoards = [...selectedBoards];
    const board = newBoards[boardIndex];
    if (!board.devices) board.devices = [];

    if (board.devices.includes(device.id)) {
      board.devices = board.devices.filter((id) => id !== device.id);
    } else {
      board.devices.push(device.id);
    }
    setSelectedBoards(newBoards);
  };

  const isDeviceSelected = (boardIndex, deviceId) =>
    selectedBoards[boardIndex]?.devices?.includes(deviceId) || false;
  const addBoard = () =>
    setSelectedBoards([...selectedBoards, { board_id: "", devices: [] }]);
  const removeBoard = (index) =>
    setSelectedBoards(selectedBoards.filter((_, i) => i !== index));

  const updateBoardId = (index, boardId) => {
    const newBoards = [...selectedBoards];
    newBoards[index] = { board_id: boardId, devices: [] };
    setSelectedBoards(newBoards);
  };

  const validateForm = () => {
    const newErrors = {};
    if (!roomName.trim()) newErrors.roomName = "Room name is required";
    if (selectedBoards.length === 0)
      newErrors.boards = "Please add at least one board";

    selectedBoards.forEach((board, index) => {
      if (!board.board_id)
        newErrors[`board_${index}`] = "Please select a board";
      if (!board.devices || board.devices.length === 0)
        newErrors[`devices_${index}`] = "Please select at least one device";
    });

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSave = async () => {
    if (!validateForm()) return;
    try {
      if (editMode) {
        await dispatch(
          updateRoom({
            id: currentRoomId,
            data: { room_name: roomName, boards: selectedBoards }
          })
        ).unwrap();
      } else {
        await dispatch(
          createRoom({ room_name: roomName, boards: selectedBoards })
        ).unwrap();
      }
      dispatch(fetchRooms());
      handleClose();
    } catch (err) {
      console.error("Save failed:", err);
    }
  };

  const handleClose = () => {
    setShowModal(false);
    setEditMode(false);
    setCurrentRoomId(null);
    setRoomName("");
    setSelectedBoards([]);
    setSearchQuery("");
    setErrors({});
  };

  const handleEdit = async (room) => {
    try {
      const roomDetails = await dispatch(fetchRoomById(room.roomId)).unwrap();
      setEditMode(true);
      setCurrentRoomId(room.roomId);
      setRoomName(roomDetails.room_name);
      setSelectedBoards(
        roomDetails.boards.map((b) => ({
          board_id: b.board_id,
          devices: Object.keys(b.devices || {})
        }))
      );
      setShowModal(true);
    } catch (err) {
      console.error("Edit failed:", err);
    }
  };

  const deleteRoomHandler = async (roomId) => {
    if (window.confirm("Are you sure you want to delete this room?")) {
      try {
        await dispatch(deleteRoom(roomId)).unwrap();
      } catch (err) {
        console.error("Delete failed:", err);
      }
    }
  };

  // Device power toggle
  const setDevicePower = async (boardId, deviceId, targetState) => {
    const pendingKey = `${boardId}_${deviceId}`;
    const mainStateKey = `${boardId}_${deviceId}`;

    const currentCommandState = Number(firebaseDeviceStates[mainStateKey] ?? 0);

    if (currentCommandState === targetState && !pendingCommandsRef.current[pendingKey])
      return;

    pendingCommandsRef.current[pendingKey] = {
      originalState: currentCommandState,
      newState: targetState,
      timestamp: Date.now()
    };

    setFirebaseDeviceStates((prev) => ({ ...prev, [mainStateKey]: targetState }));
    forceUpdate({});

    dispatch(toggleDeviceInRoomOptimistic({ deviceName: deviceId }));

    try {
      await dispatch(
        updateDeviceState({
          roomId: viewingRoom,
          boardId,
          deviceName: deviceId,
          state: targetState
        })
      ).unwrap();
    } catch (err) {
      console.error("Device update API failed:", err);
      delete pendingCommandsRef.current[pendingKey];
      setFirebaseDeviceStates((prev) => ({
        ...prev,
        [mainStateKey]: currentCommandState
      }));
      dispatch(clearDeviceUpdating({ deviceName: deviceId }));
      forceUpdate({});
    }
  };

  // Fan speed toggle
  const toggleFanSpeed = async (boardId, deviceId, targetSpeed) => {
    const pendingKey = `${boardId}_${deviceId}`;
    const mainStateKey = `${boardId}_${deviceId}`;

    const currentCommandSpeed = Number(firebaseDeviceStates[mainStateKey] ?? 1);

    if (currentCommandSpeed === targetSpeed) return;

    setSpeedUpdating(deviceId);

    pendingCommandsRef.current[pendingKey] = {
      originalState: currentCommandSpeed,
      newState: targetSpeed,
      timestamp: Date.now()
    };

    setFirebaseDeviceStates((prev) => ({
      ...prev,
      [mainStateKey]: targetSpeed
    }));
    forceUpdate({});

    try {
      await dispatch(
        updateDeviceState({
          roomId: viewingRoom,
          boardId,
          deviceName: deviceId,
          state: targetSpeed
        })
      ).unwrap();
    } catch (err) {
      console.error("Speed update failed:", err);
      delete pendingCommandsRef.current[pendingKey];
      setFirebaseDeviceStates((prev) => ({
        ...prev,
        [mainStateKey]: currentCommandSpeed
      }));
      setSpeedUpdating(null);
      forceUpdate({});
    }
  };

  const getDeviceIcon = (type) => {
    switch (type) {
      case "fan":
        return <Fan size={20} />;
      case "curtain":
        return <Wind size={20} />;
      default:
        return <Lightbulb size={20} />;
    }
  };

  const getBoardName = (boardId) => {
    const board = boards.find((b) => b.boardId === boardId);
    return board ? board.board_name : boardId;
  };

  // ROOM DETAILS VIEW
  if (viewingRoom) {
    if (loading || !currentRoom) {
      return (
        <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center gap-3">
          <Loader2 className="animate-spin text-slate-600" size={32} />
          <p className="text-xs font-medium text-slate-500">Loading devices...</p>
        </div>
      );
    }

    const devices = [];

    currentRoom.boards.forEach((board) => {
      Object.keys(board.devices || {}).forEach((deviceId) => {
        const type = deviceId.startsWith("Fan_") ? "fan" : "switch";

        const mainStateKey = `${board.board_id}_${deviceId}`;
        const resKey = `${board.board_id}_${deviceId}_Res`;
        const pendingKey = `${board.board_id}_${deviceId}`;

        const isPending = Boolean(pendingCommandsRef.current[pendingKey]);

        const hardwareResState = firebaseDeviceStates[resKey];
        const mainState = firebaseDeviceStates[mainStateKey];

        const valCommand = Number(
          mainState ?? board.devices[deviceId]?.status ?? 0
        );
        const valRes =
          hardwareResState !== undefined ? Number(hardwareResState) : undefined;

        // Effective status strictly follows Switch value (or pending state)
        const effectiveState = isPending
          ? pendingCommandsRef.current[pendingKey]?.newState ?? valCommand
          : valCommand;

        let indicatorColor = "red";

        // Mismatch between Switch value and Switch_Res shows SYNC (yellow)
        if (
          isPending ||
          (valRes !== undefined && valCommand !== valRes)
        ) {
          indicatorColor = "yellow";
        } else if (effectiveState === 0) {
          indicatorColor = "red";
        } else {
          indicatorColor = "green";
        }

        devices.push({
          id: deviceId,
          boardId: board.board_id,
          name: deviceId.replace("_", " "),
          type,
          status: Number(effectiveState),
          valRes,
          valCommand,
          indicatorColor,
          isPending
        });
      });
    });

    const activeCount = devices.filter((d) => [1, 2, 3].includes(d.status)).length;
    const inactiveCount = devices.filter((d) => d.status === 0).length;

    return (
      <div className="min-h-screen bg-[#f8fafc] text-slate-800 p-4 md:p-6 font-sans">
        <div className="max-w-7xl mx-auto space-y-5">
          {/* Top Back Nav & Room Header */}
          <div className="flex items-center justify-between">
            <button
              onClick={() => setViewingRoom(null)}
              className="flex items-center gap-2 text-slate-600 hover:text-slate-900 transition-colors text-sm font-semibold"
            >
              <ArrowLeft size={18} />
              <span>Back to Rooms</span>
            </button>

            <div className="flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium border border-slate-200 bg-white shadow-2xs">
              <span
                className={`w-2 h-2 rounded-full ${connectionStatus === "connected"
                    ? "bg-emerald-500"
                    : connectionStatus === "error"
                      ? "bg-rose-500"
                      : "bg-amber-400 animate-pulse"
                  }`}
              />
              <span className="text-slate-600 font-medium">
                {connectionStatus === "connected"
                  ? "Live Connected"
                  : connectionStatus === "error"
                    ? "Offline"
                    : "Connecting..."}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs">
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
                Total Devices
              </p>
              <p className="text-3xl font-extrabold text-slate-800">{devices.length}</p>
            </div>
            <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs">
              <p className="text-xs font-semibold text-emerald-600 uppercase tracking-wider mb-1">
                Active Devices
              </p>
              <p className="text-3xl font-extrabold text-emerald-600">{activeCount}</p>
            </div>
            <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs">
              <p className="text-xs font-semibold text-rose-500 uppercase tracking-wider mb-1">
                Inactive Devices
              </p>
              <p className="text-3xl font-extrabold text-rose-500">{inactiveCount}</p>
            </div>
          </div>

          {/* Device Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {devices.map((device) => {
              const isOn = [1, 2, 3].includes(device.status);
              const isYellow = device.indicatorColor === "yellow";
              const isGreen = device.indicatorColor === "green";

              return (
                <div
                  key={`${device.boardId}_${device.id}`}
                  className={`bg-white rounded-2xl p-5 shadow-xs transition-all duration-200 border-[1.5px] ${isYellow
                      ? "border-amber-400/90 shadow-amber-50"
                      : isGreen
                        ? "border-emerald-500/80 shadow-emerald-50"
                        : "border-rose-400/70 shadow-rose-50"
                    }`}
                >
                  {/* Top Section: Icon, Title & Pill Badge */}
                  <div className="flex items-start justify-between gap-3 mb-5">
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-11 h-11 rounded-xl flex items-center justify-center transition-colors ${isGreen
                            ? "bg-emerald-50 text-emerald-600"
                            : isYellow
                              ? "bg-amber-50 text-amber-600"
                              : "bg-slate-100 text-slate-500"
                          }`}
                      >
                        {getDeviceIcon(device.type)}
                      </div>
                      <div>
                        <h3 className="font-bold text-slate-800 text-base leading-tight">
                          {device.name}
                        </h3>
                        <p className="text-xs text-slate-400 mt-0.5">
                          {getBoardName(device.boardId)}
                        </p>
                      </div>
                    </div>

                    {/* Pill Badge showing SYNC when mismatch, otherwise ON / OFF */}
                    <div
                      className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border transition-colors ${isYellow
                          ? "border-amber-300 bg-amber-50/60 text-amber-700"
                          : isGreen
                            ? "border-emerald-300 bg-emerald-50/60 text-emerald-700"
                            : "border-rose-200 bg-rose-50/50 text-rose-600"
                        }`}
                    >
                      <span
                        className={`w-2 h-2 rounded-full ${isYellow
                            ? "bg-amber-500 animate-pulse"
                            : isGreen
                              ? "bg-emerald-500"
                              : "bg-rose-500"
                          }`}
                      />
                      <span>{isYellow ? "SYNC" : isOn ? "ON" : "OFF"}</span>
                    </div>
                  </div>

                  {/* Dual Action Buttons */}
                  <div className="flex items-center bg-[#f1f4f8] p-1.5 rounded-xl gap-2">
                    <button
                      onClick={() => setDevicePower(device.boardId, device.id, 1)}
                      className={`flex-1 py-2.5 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${isOn
                          ? "bg-emerald-600 text-white shadow-sm shadow-emerald-600/30"
                          : "text-slate-600 hover:text-slate-800"
                        }`}
                    >
                      <Power size={14} />
                      <span>TURN ON</span>
                    </button>

                    <button
                      onClick={() => setDevicePower(device.boardId, device.id, 0)}
                      className={`flex-1 py-2.5 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${!isOn
                          ? "bg-rose-600 text-white shadow-sm shadow-rose-600/30"
                          : "text-slate-600 hover:text-slate-800"
                        }`}
                    >
                      <Power size={14} />
                      <span>TURN OFF</span>
                    </button>
                  </div>

                  {/* Fan Speed Panel */}
                  {device.type === "fan" && isOn && (
                    <div className="mt-4 pt-3 border-t border-slate-100">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-[11px] font-bold text-slate-400 tracking-wider flex items-center gap-1.5 uppercase">
                          <Sliders size={12} />
                          Speed Level
                        </span>
                        {speedUpdating === device.id && (
                          <Loader2 size={12} className="animate-spin text-slate-500" />
                        )}
                      </div>
                      <div className="grid grid-cols-3 gap-2">
                        {[
                          { label: "1 Low", value: 1 },
                          { label: "2 Med", value: 2 },
                          { label: "3 High", value: 3 }
                        ].map((speedObj) => (
                          <button
                            key={speedObj.value}
                            onClick={() =>
                              toggleFanSpeed(
                                device.boardId,
                                device.id,
                                speedObj.value
                              )
                            }
                            className={`py-1.5 rounded-lg text-xs font-bold transition-all border ${device.status === speedObj.value
                                ? "bg-slate-900 text-white border-slate-900 shadow-xs"
                                : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                              }`}
                          >
                            {speedObj.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // ROOMS LIST VIEW
  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-800 p-4 md:p-6 font-sans">
      <div className="max-w-7xl mx-auto space-y-6">
        {error && (
          <div className="bg-rose-50 border border-rose-200 p-4 rounded-xl flex items-center gap-3 text-rose-700 text-xs font-semibold">
            <AlertCircle size={18} className="text-rose-500 shrink-0" />
            <p className="flex-1">{error}</p>
            <button
              onClick={() => dispatch(clearError())}
              className="text-rose-500 hover:text-rose-700"
            >
              <X size={16} />
            </button>
          </div>
        )}

        {success && (
          <div className="bg-emerald-50 border border-emerald-200 p-4 rounded-xl flex items-center gap-3 text-emerald-700 text-xs font-semibold">
            <CheckCircle2 size={18} className="text-emerald-500 shrink-0" />
            <p className="flex-1">Operation completed successfully.</p>
            <button
              onClick={() => dispatch(clearSuccess())}
              className="text-emerald-500 hover:text-emerald-700"
            >
              <X size={16} />
            </button>
          </div>
        )}

        {/* Header Bar */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white border border-slate-200/80 p-6 rounded-2xl shadow-xs">
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900">
              Rooms Dashboard
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Select room to control appliances
            </p>
          </div>
          <button
            onClick={() => setShowModal(true)}
            disabled={loading}
            className="w-full sm:w-auto bg-gradient-to-r from-teal-500 to-teal-600 hover:from-teal-600 hover:to-teal-700 text-white px-4 py-2.5 sm:py-3 rounded-xl flex items-center justify-center gap-2 transition-all shadow-lg shadow-teal-500/50 hover:shadow-xl hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed text-sm sm:text-base font-semibold"
          >
            {loading ? (
              <Loader2 size={18} className="sm:w-5 sm:h-5 animate-spin" />
            ) : (
              <Plus size={18} className="sm:w-5 sm:h-5" />
            )}
            <span>Add New Room</span>
          </button>
        </div>

        {/* Room Grid */}
        {loading && rooms.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <Loader2 className="animate-spin text-slate-600" size={32} />
            <p className="text-xs text-slate-400">Loading rooms...</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {rooms.length === 0 ? (
              <div className="col-span-full bg-white border border-slate-200 rounded-2xl p-12 text-center">
                <p className="text-slate-400 text-sm mb-3">No rooms added yet.</p>
                <button
                  onClick={() => setShowModal(true)}
                  className="bg-gradient-to-r from-teal-500 to-teal-600 hover:from-teal-600 hover:to-teal-700 text-white px-4 py-2 rounded-xl text-xs font-semibold shadow-md shadow-teal-500/30 transition-all"
                >
                  Create Room
                </button>
              </div>
            ) : (
              rooms.map((room) => (
                <div
                  key={room.roomId}
                  className="bg-white border border-slate-200/80 hover:border-slate-300 rounded-2xl p-5 shadow-xs hover:shadow-md flex flex-col justify-between transition-all"
                >
                  <div>
                    <div className="flex justify-between items-start mb-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center">
                          <Layers size={18} />
                        </div>
                        <div>
                          <h2 className="text-sm font-bold text-slate-900">
                            {room.room_name}
                          </h2>
                          <p className="text-xs text-slate-400">
                            {room.total_devices || 0} Devices Assigned
                          </p>
                        </div>
                      </div>
                      <div className="flex gap-1">
                        <button
                          onClick={() => handleEdit(room)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
                          title="Edit Room"
                        >
                          <Edit3 size={15} />
                        </button>
                        <button
                          onClick={() => deleteRoomHandler(room.roomId)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                          title="Delete Room"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>

                    <div className="bg-[#f8fafc] border border-slate-100 rounded-xl p-3 flex items-center justify-between mb-4">
                      <span className="text-xs text-slate-500 font-medium">
                        Active Switches
                      </span>
                      <span className="text-xs font-bold px-2 py-0.5 rounded-md bg-white border border-slate-200 text-slate-700">
                        {room.active_devices ?? 0} / {room.total_devices ?? 0} ON
                      </span>
                    </div>
                  </div>

                  <button
                    onClick={() => setViewingRoom(room.roomId)}
                    className="w-full bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs py-2.5 rounded-xl transition-all flex items-center justify-center gap-1.5"
                  >
                    <span>Manage Switches</span>
                    <span>→</span>
                  </button>
                </div>
              ))
            )}
          </div>
        )}

        {/* CREATE / EDIT MODAL */}
        {showModal && (
          <div className="fixed inset-0 bg-slate-900/40 flex items-center justify-center p-4 z-50 backdrop-blur-2xs">
            <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-xl overflow-hidden shadow-xl">
              <div className="border-b border-slate-100 px-6 py-4 flex justify-between items-center bg-slate-50/50">
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                  {editMode ? "Edit Room" : "Add New Room"}
                </h2>
                <button
                  onClick={handleClose}
                  className="text-slate-400 hover:text-slate-700"
                >
                  <X size={18} />
                </button>
              </div>

              <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                    Room Name
                  </label>
                  <input
                    type="text"
                    value={roomName}
                    onChange={(e) => setRoomName(e.target.value)}
                    placeholder="e.g. Office, Living Room"
                    className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-slate-800 text-xs font-medium focus:outline-none focus:border-slate-800"
                  />
                  {errors.roomName && (
                    <p className="text-rose-500 text-xs mt-1">{errors.roomName}</p>
                  )}
                </div>

                <div className="flex justify-between items-center pt-2">
                  <label className="text-xs font-semibold text-slate-600">
                    Assigned Boards
                  </label>
                  <button
                    onClick={addBoard}
                    className="bg-slate-100 text-slate-700 border border-slate-200 px-2.5 py-1 rounded-lg text-xs font-semibold flex items-center gap-1 hover:bg-slate-200"
                  >
                    <Plus size={12} /> Add Board
                  </button>
                </div>

                {selectedBoards.map((board, boardIndex) => (
                  <div
                    key={boardIndex}
                    className="bg-slate-50 border border-slate-200 p-4 rounded-xl space-y-3"
                  >
                    <div className="flex gap-2">
                      <select
                        value={board.board_id}
                        onChange={(e) => updateBoardId(boardIndex, e.target.value)}
                        className="w-full p-2.5 bg-white border border-slate-200 rounded-lg text-xs text-slate-800 focus:outline-none"
                      >
                        <option value="">Select Board</option>
                        {boards.map((b) => (
                          <option key={b.boardId} value={b.boardId}>
                            {b.board_name}
                          </option>
                        ))}
                      </select>
                      <button
                        onClick={() => removeBoard(boardIndex)}
                        className="p-2.5 text-slate-400 hover:text-rose-600 rounded-lg"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>

                    {board.board_id && (
                      <div className="max-h-40 overflow-y-auto bg-white p-2 rounded-lg border border-slate-200 space-y-1">
                        {getAvailableDevices(board.board_id).map((device) => (
                          <div
                            key={device.id}
                            onClick={() =>
                              toggleDeviceSelection(boardIndex, device)
                            }
                            className={`p-2 rounded-md cursor-pointer flex justify-between items-center text-xs font-medium transition-colors ${isDeviceSelected(boardIndex, device.id)
                                ? "bg-slate-100 text-slate-900 font-semibold"
                                : "text-slate-500 hover:bg-slate-50"
                              }`}
                          >
                            <span>{device.name}</span>
                            {isDeviceSelected(boardIndex, device.id) && (
                              <Check size={14} className="text-slate-800" />
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>

              <div className="border-t border-slate-100 px-6 py-4 flex justify-end gap-2 bg-slate-50/50">
                <button
                  onClick={handleClose}
                  className="px-4 py-2 border border-slate-200 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100"
                >
                  Cancel
                </button>
                <button
                  onClick={handleSave}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2 rounded-xl text-xs font-bold"
                >
                  Save Room
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Rooms;