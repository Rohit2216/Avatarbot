import React, { useState, useEffect, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  Layers,
  Edit3,
  Trash2,
  Plus,
  X,
  Blinds,
  Power,
  ArrowLeft,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Check,
} from "lucide-react";
import {
  fetchCurtainRooms,
  fetchCurtainRoomById,
  createCurtainRoom,
  updateCurtainRoom,
  deleteCurtainRoom,
  updateCurtainState,
  fetchCurtainBoardsForRoom,
  clearError,
  clearSuccess,
  clearCurrentCurtainRoom,
  toggleCurtainUpdatingOptimistic,
  clearCurtainUpdating,
} from "../components/redux/slices/curtainRoomSlice";
import { database, auth } from "../config/firebase";
import { ref, onValue, off } from "firebase/database";

const CurtainRooms = () => {
  const dispatch = useDispatch();
  const { rooms, boards, currentRoom, loading, error, success } = useSelector(
    (state) => state.curtainRooms
  );

  const [showModal, setShowModal] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [currentRoomId, setCurrentRoomId] = useState(null);
  const [roomName, setRoomName] = useState("");
  const [selectedBoards, setSelectedBoards] = useState([]);
  const [errors, setErrors] = useState({});
  const [viewingRoom, setViewingRoom] = useState(null);

  const [currentUid, setCurrentUid] = useState(
    auth.currentUser?.uid || localStorage.getItem("userId")
  );
  const [firebaseDeviceStates, setFirebaseDeviceStates] = useState({});
  const [connectionStatus, setConnectionStatus] = useState("connecting");

  const pendingCommandsRef = useRef({});
  const [, forceUpdate] = useState({});

  useEffect(() => {
    const unsubscribeAuth = auth.onAuthStateChanged((user) => {
      if (user) {
        setCurrentUid(user.uid);
      } else {
        setCurrentUid(localStorage.getItem("userId") || null);
      }
    });
    return () => unsubscribeAuth();
  }, []);

  useEffect(() => {
    dispatch(fetchCurtainBoardsForRoom());
    dispatch(fetchCurtainRooms());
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
      dispatch(fetchCurtainRoomById(viewingRoom));
      return () => {
        dispatch(clearCurrentCurtainRoom());
      };
    }
  }, [viewingRoom, dispatch]);

  useEffect(() => {
    return () => {
      pendingCommandsRef.current = {};
    };
  }, []);

  // Realtime Firebase Listener for Curtain boards in current room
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
          }
          setConnectionStatus("connected");
        },
        (err) => {
          console.error("Firebase Curtain Listener Error:", err);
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

  // Hardware confirmation (_Res) for onoff
  useEffect(() => {
    if (!currentRoom || !currentRoom.boards) return;

    currentRoom.boards.forEach((board) => {
      const pendingKey = `${board.board_id}_onoff`;
      const resStateKey = `${board.board_id}_onoff_Res`;

      const pending = pendingCommandsRef.current[pendingKey];
      const resVal = firebaseDeviceStates[resStateKey];

      if (pending && resVal !== undefined) {
        if (Number(resVal) === Number(pending.newState)) {
          delete pendingCommandsRef.current[pendingKey];
          dispatch(clearCurtainUpdating({ key: pendingKey }));
          forceUpdate({});
        }
      }
    });
  }, [firebaseDeviceStates, currentRoom, dispatch]);

  const toggleBoardSelection = (boardId) => {
    const exists = selectedBoards.some((b) => b.board_id === boardId);
    if (exists) {
      setSelectedBoards(selectedBoards.filter((b) => b.board_id !== boardId));
    } else {
      setSelectedBoards([
        ...selectedBoards,
        { board_id: boardId, devices: ["onoff"] },
      ]);
    }
  };

  const isBoardSelected = (boardId) =>
    selectedBoards.some((b) => b.board_id === boardId);

  const validateForm = () => {
    const newErrors = {};
    if (!roomName.trim()) newErrors.roomName = "Room name is required";
    if (selectedBoards.length === 0)
      newErrors.boards = "Please select at least one curtain board";

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSave = async () => {
    if (!validateForm()) return;

    try {
      if (editMode) {
        await dispatch(
          updateCurtainRoom({
            id: currentRoomId,
            data: { room_name: roomName.trim(), boards: selectedBoards },
          })
        ).unwrap();
      } else {
        await dispatch(
          createCurtainRoom({
            room_name: roomName.trim(),
            boards: selectedBoards,
          })
        ).unwrap();
      }
      dispatch(fetchCurtainRooms());
      handleClose();
    } catch (err) {
      console.error("Save curtain room failed:", err);
    }
  };

  const handleClose = () => {
    setShowModal(false);
    setEditMode(false);
    setCurrentRoomId(null);
    setRoomName("");
    setSelectedBoards([]);
    setErrors({});
  };

  const handleEdit = async (room) => {
    try {
      const roomDetails = await dispatch(
        fetchCurtainRoomById(room.roomId)
      ).unwrap();
      setEditMode(true);
      setCurrentRoomId(room.roomId);
      setRoomName(roomDetails.room_name);
      setSelectedBoards(
        (roomDetails.boards || []).map((b) => ({
          board_id: b.board_id,
          devices: Object.keys(b.devices || { onoff: {} }),
        }))
      );
      setShowModal(true);
    } catch (err) {
      console.error("Edit curtain room failed:", err);
    }
  };

  const deleteRoomHandler = async (roomId) => {
    if (window.confirm("Are you sure you want to delete this curtain room?")) {
      try {
        await dispatch(deleteCurtainRoom(roomId)).unwrap();
      } catch (err) {
        console.error("Delete curtain room failed:", err);
      }
    }
  };

  const setCurtainPower = async (boardId, targetState) => {
    const pendingKey = `${boardId}_onoff`;
    const mainStateKey = `${boardId}_onoff`;

    const currentCommandState = Number(firebaseDeviceStates[mainStateKey] ?? 0);

    if (
      currentCommandState === targetState &&
      !pendingCommandsRef.current[pendingKey]
    ) {
      return;
    }

    pendingCommandsRef.current[pendingKey] = {
      originalState: currentCommandState,
      newState: targetState,
      timestamp: Date.now(),
    };

    setFirebaseDeviceStates((prev) => ({ ...prev, [mainStateKey]: targetState }));
    forceUpdate({});

    dispatch(toggleCurtainUpdatingOptimistic({ key: pendingKey }));

    try {
      await dispatch(
        updateCurtainState({
          roomId: viewingRoom,
          boardId,
          deviceName: "onoff",
          state: targetState,
        })
      ).unwrap();
    } catch (err) {
      console.error("Curtain command failed:", err);
      delete pendingCommandsRef.current[pendingKey];
      setFirebaseDeviceStates((prev) => ({
        ...prev,
        [mainStateKey]: currentCommandState,
      }));
      dispatch(clearCurtainUpdating({ key: pendingKey }));
      forceUpdate({});
    }
  };

  const getBoardName = (boardId) => {
    const board = boards.find((b) => b.boardId === boardId);
    return board ? board.board_name : boardId;
  };

  // CURTAIN ROOM DETAILS VIEW
  if (viewingRoom) {
    if (loading || !currentRoom) {
      return (
        <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center gap-3">
          <Loader2 className="animate-spin text-slate-600" size={32} />
          <p className="text-xs font-medium text-slate-500">
            Loading curtains...
          </p>
        </div>
      );
    }

    const curtainUnits = (currentRoom.boards || []).map((board) => {
      const boardId = board.board_id;
      const mainStateKey = `${boardId}_onoff`;
      const resKey = `${boardId}_onoff_Res`;
      const pendingKey = `${boardId}_onoff`;

      const isPending = Boolean(pendingCommandsRef.current[pendingKey]);
      const mainState = firebaseDeviceStates[mainStateKey];
      const hardwareResState = firebaseDeviceStates[resKey];

      const valCommand = Number(
        mainState ?? board.devices?.onoff?.command ?? 0
      );
      const valRes =
        hardwareResState !== undefined
          ? Number(hardwareResState)
          : board.devices?.onoff?.status !== undefined
          ? Number(board.devices.onoff.status)
          : undefined;

      const effectiveState = isPending
        ? pendingCommandsRef.current[pendingKey]?.newState ?? valCommand
        : valCommand;

      let indicatorColor = "red";
      if (isPending || (valRes !== undefined && valCommand !== valRes)) {
        indicatorColor = "yellow";
      } else if (effectiveState === 1) {
        indicatorColor = "green";
      }

      return {
        boardId,
        name: board.board_name || getBoardName(boardId),
        status: Number(effectiveState),
        valRes,
        valCommand,
        indicatorColor,
        isPending,
      };
    });

    const activeCount = curtainUnits.filter((c) => c.status === 1).length;
    const inactiveCount = curtainUnits.filter((c) => c.status === 0).length;

    return (
      <div className="min-h-screen bg-[#f8fafc] text-slate-800 p-4 md:p-6 font-sans">
        <div className="max-w-7xl mx-auto space-y-5">
          <div className="flex items-center justify-between">
            <button
              onClick={() => setViewingRoom(null)}
              className="flex items-center gap-2 text-slate-600 hover:text-slate-900 transition-colors text-sm font-semibold"
            >
              <ArrowLeft size={18} />
              <span>Back to Curtain Rooms</span>
            </button>

            <div className="flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium border border-slate-200 bg-white shadow-2xs">
              <span
                className={`w-2 h-2 rounded-full ${
                  connectionStatus === "connected"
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

          <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs">
            <h1 className="text-lg font-bold text-slate-900">
              {currentRoom.room_name}
            </h1>
            <p className="text-xs text-slate-500">
              {curtainUnits.length} Curtain
              {curtainUnits.length !== 1 ? "s" : ""} Assigned
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs">
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
                Total Curtains
              </p>
              <p className="text-3xl font-extrabold text-slate-800">
                {curtainUnits.length}
              </p>
            </div>
            <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs">
              <p className="text-xs font-semibold text-emerald-600 uppercase tracking-wider mb-1">
                Open Curtains
              </p>
              <p className="text-3xl font-extrabold text-emerald-600">
                {activeCount}
              </p>
            </div>
            <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs">
              <p className="text-xs font-semibold text-rose-500 uppercase tracking-wider mb-1">
                Closed Curtains
              </p>
              <p className="text-3xl font-extrabold text-rose-500">
                {inactiveCount}
              </p>
            </div>
          </div>

          {/* Curtain Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {curtainUnits.map((curtain) => {
              const isOpen = curtain.status === 1;
              const isYellow = curtain.indicatorColor === "yellow";
              const isGreen = curtain.indicatorColor === "green";

              return (
                <div
                  key={curtain.boardId}
                  className={`bg-white rounded-2xl p-5 shadow-xs transition-all duration-200 border-[1.5px] ${
                    isYellow
                      ? "border-amber-400/90 shadow-amber-50"
                      : isGreen
                      ? "border-emerald-500/80 shadow-emerald-50"
                      : "border-rose-400/70 shadow-rose-50"
                  }`}
                >
                  <div className="flex items-start justify-between gap-3 mb-5">
                    <div className="flex items-center gap-3">
                      <div
                        className={`w-11 h-11 rounded-xl flex items-center justify-center transition-colors ${
                          isGreen
                            ? "bg-emerald-50 text-emerald-600"
                            : isYellow
                            ? "bg-amber-50 text-amber-600"
                            : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        <Blinds size={20} />
                      </div>
                      <div>
                        <h3 className="font-bold text-slate-800 text-base leading-tight">
                          {curtain.name}
                        </h3>
                        <p className="text-xs font-mono text-slate-400 mt-0.5">
                          {curtain.boardId}
                        </p>
                      </div>
                    </div>

                    <div
                      className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border transition-colors ${
                        isYellow
                          ? "border-amber-300 bg-amber-50/60 text-amber-700"
                          : isGreen
                          ? "border-emerald-300 bg-emerald-50/60 text-emerald-700"
                          : "border-rose-200 bg-rose-50/50 text-rose-600"
                      }`}
                    >
                      <span
                        className={`w-2 h-2 rounded-full ${
                          isYellow
                            ? "bg-amber-500 animate-pulse"
                            : isGreen
                            ? "bg-emerald-500"
                            : "bg-rose-500"
                        }`}
                      />
                      <span>{isYellow ? "SYNC" : isOpen ? "OPEN" : "CLOSED"}</span>
                    </div>
                  </div>

                  {/* Dual Action Buttons: {Curtain_1/onoff,0/1} */}
                  <div className="flex items-center bg-[#f1f4f8] p-1.5 rounded-xl gap-2">
                    <button
                      onClick={() => setCurtainPower(curtain.boardId, 1)}
                      className={`flex-1 py-2.5 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                        isOpen
                          ? "bg-emerald-600 text-white shadow-sm shadow-emerald-600/30"
                          : "text-slate-600 hover:text-slate-800"
                      }`}
                    >
                      <Power size={14} />
                      <span>OPEN (1)</span>
                    </button>

                    <button
                      onClick={() => setCurtainPower(curtain.boardId, 0)}
                      className={`flex-1 py-2.5 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                        !isOpen
                          ? "bg-rose-600 text-white shadow-sm shadow-rose-600/30"
                          : "text-slate-600 hover:text-slate-800"
                      }`}
                    >
                      <Power size={14} />
                      <span>CLOSE (0)</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // CURTAIN ROOMS LIST VIEW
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
              Curtain Rooms Dashboard
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Select a room to open or close curtains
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
            <span>Add Curtain Room</span>
          </button>
        </div>

        {/* Curtain Rooms Grid */}
        {loading && rooms.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <Loader2 className="animate-spin text-slate-600" size={32} />
            <p className="text-xs text-slate-400">Loading curtain rooms...</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {rooms.length === 0 ? (
              <div className="col-span-full bg-white border border-slate-200 rounded-2xl p-12 text-center">
                <p className="text-slate-400 text-sm mb-3">
                  No curtain rooms added yet.
                </p>
                <button
                  onClick={() => setShowModal(true)}
                  className="bg-gradient-to-r from-teal-500 to-teal-600 hover:from-teal-600 hover:to-teal-700 text-white px-4 py-2 rounded-xl text-xs font-semibold shadow-md shadow-teal-500/30 transition-all"
                >
                  Create Curtain Room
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
                        <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                          <Layers size={18} />
                        </div>
                        <div>
                          <h2 className="text-sm font-bold text-slate-900">
                            {room.room_name}
                          </h2>
                          <p className="text-xs text-slate-400">
                            {room.total_devices || 0} Curtain
                            {(room.total_devices || 0) !== 1 ? "s" : ""} Assigned
                          </p>
                        </div>
                      </div>
                      <div className="flex gap-1">
                        <button
                          onClick={() => handleEdit(room)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
                          title="Edit Curtain Room"
                        >
                          <Edit3 size={15} />
                        </button>
                        <button
                          onClick={() => deleteRoomHandler(room.roomId)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                          title="Delete Curtain Room"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>

                    <div className="bg-[#f8fafc] border border-slate-100 rounded-xl p-3 flex items-center justify-between mb-4">
                      <span className="text-xs text-slate-500 font-medium">
                        Open Curtains
                      </span>
                      <span className="text-xs font-bold px-2 py-0.5 rounded-md bg-white border border-slate-200 text-slate-700">
                        {room.active_devices ?? 0} / {room.total_devices ?? 0} OPEN
                      </span>
                    </div>
                  </div>

                  <button
                    onClick={() => setViewingRoom(room.roomId)}
                    className="w-full bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs py-2.5 rounded-xl transition-all flex items-center justify-center gap-1.5"
                  >
                    <span>Manage Curtains</span>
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
                  {editMode ? "Edit Curtain Room" : "Add New Curtain Room"}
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
                    placeholder="e.g. Living Room, Bedroom"
                    className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-slate-800 text-xs font-medium focus:outline-none focus:border-slate-800"
                  />
                  {errors.roomName && (
                    <p className="text-rose-500 text-xs mt-1">{errors.roomName}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-2">
                    Select Curtain Boards
                  </label>

                  {boards.length === 0 ? (
                    <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-center text-xs text-slate-500">
                      No curtain boards available. Please create a curtain board first.
                    </div>
                  ) : (
                    <div className="max-h-56 overflow-y-auto bg-slate-50 p-2.5 rounded-xl border border-slate-200 space-y-1.5">
                      {boards.map((b) => {
                        const selected = isBoardSelected(b.boardId);
                        return (
                          <div
                            key={b.boardId}
                            onClick={() => toggleBoardSelection(b.boardId)}
                            className={`p-3 rounded-lg cursor-pointer flex justify-between items-center text-xs font-medium transition-colors border ${
                              selected
                                ? "bg-white border-teal-500 text-slate-900 font-semibold shadow-2xs"
                                : "bg-white/60 border-transparent text-slate-600 hover:bg-white"
                            }`}
                          >
                            <div className="flex items-center gap-2.5">
                              <Blinds
                                size={16}
                                className={selected ? "text-teal-600" : "text-slate-400"}
                              />
                              <div>
                                <p>{b.board_name}</p>
                                <p className="text-[11px] font-mono text-slate-400">
                                  {b.boardId}
                                </p>
                              </div>
                            </div>
                            {selected && (
                              <Check size={15} className="text-teal-600" />
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                  {errors.boards && (
                    <p className="text-rose-500 text-xs mt-1">{errors.boards}</p>
                  )}
                </div>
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
                  Save Curtain Room
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default CurtainRooms;
