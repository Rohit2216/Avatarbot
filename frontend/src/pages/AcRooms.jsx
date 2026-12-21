import React, { useState, useEffect, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  Layers,
  Edit3,
  Trash2,
  Plus,
  X,
  AirVent,
  Thermometer,
  Power,
  ArrowLeft,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Check,
  Minus,
} from "lucide-react";
import {
  fetchAcRooms,
  fetchAcRoomById,
  createAcRoom,
  updateAcRoom,
  deleteAcRoom,
  updateAcState,
  fetchAcBoardsForRoom,
  clearError,
  clearSuccess,
  clearCurrentAcRoom,
  toggleAcUpdatingOptimistic,
  clearAcUpdating,
} from "../components/redux/slices/acRoomSlice";
import { database, auth } from "../config/firebase";
import { ref, onValue, off } from "firebase/database";

const TEMP_PRESETS = [18, 20, 22, 24, 26, 28];

const AcRooms = () => {
  const dispatch = useDispatch();
  const { rooms, boards, currentRoom, loading, error, success } = useSelector(
    (state) => state.acRooms
  );

  const [showModal, setShowModal] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [currentRoomId, setCurrentRoomId] = useState(null);
  const [roomName, setRoomName] = useState("");
  const [selectedBoards, setSelectedBoards] = useState([]);
  const [errors, setErrors] = useState({});
  const [viewingRoom, setViewingRoom] = useState(null);
  const [tempUpdating, setTempUpdating] = useState(null);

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
    dispatch(fetchAcBoardsForRoom());
    dispatch(fetchAcRooms());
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
      dispatch(fetchAcRoomById(viewingRoom));
      return () => {
        dispatch(clearCurrentAcRoom());
      };
    }
  }, [viewingRoom, dispatch]);

  useEffect(() => {
    return () => {
      pendingCommandsRef.current = {};
    };
  }, []);

  // Realtime Firebase Listener for AC boards in current room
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
          console.error("Firebase AC Listener Error:", err);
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

  // Hardware confirmation (_Res) for onoff & temp
  useEffect(() => {
    if (!currentRoom || !currentRoom.boards) return;

    currentRoom.boards.forEach((board) => {
      ["onoff", "temp"].forEach((controlName) => {
        const pendingKey = `${board.board_id}_${controlName}`;
        const resStateKey = `${board.board_id}_${controlName}_Res`;

        const pending = pendingCommandsRef.current[pendingKey];
        const resVal = firebaseDeviceStates[resStateKey];

        if (pending && resVal !== undefined) {
          if (Number(resVal) === Number(pending.newState)) {
            delete pendingCommandsRef.current[pendingKey];
            dispatch(clearAcUpdating({ key: pendingKey }));
            if (controlName === "temp") setTempUpdating(null);
            forceUpdate({});
          }
        }
      });
    });
  }, [firebaseDeviceStates, currentRoom, dispatch]);

  const toggleBoardSelection = (boardId) => {
    const exists = selectedBoards.some((b) => b.board_id === boardId);
    if (exists) {
      setSelectedBoards(selectedBoards.filter((b) => b.board_id !== boardId));
    } else {
      setSelectedBoards([
        ...selectedBoards,
        { board_id: boardId, devices: ["onoff", "temp"] },
      ]);
    }
  };

  const isBoardSelected = (boardId) =>
    selectedBoards.some((b) => b.board_id === boardId);

  const validateForm = () => {
    const newErrors = {};
    if (!roomName.trim()) newErrors.roomName = "Room name is required";
    if (selectedBoards.length === 0)
      newErrors.boards = "Please select at least one AC board";

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSave = async () => {
    if (!validateForm()) return;

    try {
      if (editMode) {
        await dispatch(
          updateAcRoom({
            id: currentRoomId,
            data: { room_name: roomName.trim(), boards: selectedBoards },
          })
        ).unwrap();
      } else {
        await dispatch(
          createAcRoom({ room_name: roomName.trim(), boards: selectedBoards })
        ).unwrap();
      }
      dispatch(fetchAcRooms());
      handleClose();
    } catch (err) {
      console.error("Save AC room failed:", err);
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
      const roomDetails = await dispatch(fetchAcRoomById(room.roomId)).unwrap();
      setEditMode(true);
      setCurrentRoomId(room.roomId);
      setRoomName(roomDetails.room_name);
      setSelectedBoards(
        (roomDetails.boards || []).map((b) => ({
          board_id: b.board_id,
          devices: Object.keys(b.devices || { onoff: {}, temp: {} }),
        }))
      );
      setShowModal(true);
    } catch (err) {
      console.error("Edit AC room failed:", err);
    }
  };

  const deleteRoomHandler = async (roomId) => {
    if (window.confirm("Are you sure you want to delete this AC room?")) {
      try {
        await dispatch(deleteAcRoom(roomId)).unwrap();
      } catch (err) {
        console.error("Delete AC room failed:", err);
      }
    }
  };

  const sendAcCommand = async (boardId, deviceName, targetValue, currentValue) => {
    const pendingKey = `${boardId}_${deviceName}`;
    const mainStateKey = `${boardId}_${deviceName}`;

    if (
      Number(currentValue) === Number(targetValue) &&
      !pendingCommandsRef.current[pendingKey]
    ) {
      return;
    }

    if (deviceName === "temp") setTempUpdating(boardId);

    pendingCommandsRef.current[pendingKey] = {
      originalState: currentValue,
      newState: targetValue,
      timestamp: Date.now(),
    };

    setFirebaseDeviceStates((prev) => ({
      ...prev,
      [mainStateKey]: targetValue,
    }));
    forceUpdate({});

    dispatch(toggleAcUpdatingOptimistic({ key: pendingKey }));

    try {
      await dispatch(
        updateAcState({
          roomId: viewingRoom,
          boardId,
          deviceName,
          state: targetValue,
        })
      ).unwrap();
    } catch (err) {
      console.error("AC command failed:", err);
      delete pendingCommandsRef.current[pendingKey];
      setFirebaseDeviceStates((prev) => ({
        ...prev,
        [mainStateKey]: currentValue,
      }));
      dispatch(clearAcUpdating({ key: pendingKey }));
      if (deviceName === "temp") setTempUpdating(null);
      forceUpdate({});
    } finally {
      if (deviceName === "temp") {
        setTimeout(() => setTempUpdating(null), 400);
      }
    }
  };

  const getBoardName = (boardId) => {
    const board = boards.find((b) => b.boardId === boardId);
    return board ? board.board_name : boardId;
  };

  // AC ROOM DETAILS VIEW
  if (viewingRoom) {
    if (loading || !currentRoom) {
      return (
        <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center gap-3">
          <Loader2 className="animate-spin text-slate-600" size={32} />
          <p className="text-xs font-medium text-slate-500">
            Loading AC units...
          </p>
        </div>
      );
    }

    const acUnits = (currentRoom.boards || []).map((board) => {
      const boardId = board.board_id;

      const onoffKey = `${boardId}_onoff`;
      const onoffResKey = `${boardId}_onoff_Res`;
      const tempKey = `${boardId}_temp`;
      const tempResKey = `${boardId}_temp_Res`;

      const isOnoffPending = Boolean(pendingCommandsRef.current[onoffKey]);
      const isTempPending = Boolean(pendingCommandsRef.current[tempKey]);

      const cmdOnoff = Number(
        firebaseDeviceStates[onoffKey] ?? board.devices?.onoff?.command ?? 0
      );
      const resOnoff =
        firebaseDeviceStates[onoffResKey] !== undefined
          ? Number(firebaseDeviceStates[onoffResKey])
          : board.devices?.onoff?.status !== undefined
          ? Number(board.devices.onoff.status)
          : undefined;

      const cmdTemp = Number(
        firebaseDeviceStates[tempKey] ?? board.devices?.temp?.command ?? 24
      );
      const resTemp =
        firebaseDeviceStates[tempResKey] !== undefined
          ? Number(firebaseDeviceStates[tempResKey])
          : board.devices?.temp?.status !== undefined
          ? Number(board.devices.temp.status)
          : undefined;

      const effectiveOnoff = isOnoffPending
        ? pendingCommandsRef.current[onoffKey]?.newState ?? cmdOnoff
        : cmdOnoff;

      const effectiveTemp = isTempPending
        ? pendingCommandsRef.current[tempKey]?.newState ?? cmdTemp
        : cmdTemp;

      const isOnoffSyncing =
        isOnoffPending || (resOnoff !== undefined && cmdOnoff !== resOnoff);
      const isTempSyncing =
        isTempPending || (resTemp !== undefined && cmdTemp !== resTemp);
      const isSyncing = isOnoffSyncing || isTempSyncing;

      let indicatorColor = "red";
      if (isSyncing) {
        indicatorColor = "yellow";
      } else if (effectiveOnoff === 1) {
        indicatorColor = "green";
      }

      return {
        boardId,
        name: board.board_name || getBoardName(boardId),
        onoff: Number(effectiveOnoff),
        resOnoff,
        temp: Number(effectiveTemp),
        resTemp,
        isTempSyncing,
        isSyncing,
        indicatorColor,
      };
    });

    const activeCount = acUnits.filter((ac) => ac.onoff === 1).length;
    const inactiveCount = acUnits.filter((ac) => ac.onoff === 0).length;

    return (
      <div className="min-h-screen bg-[#f8fafc] text-slate-800 p-4 md:p-6 font-sans">
        <div className="max-w-7xl mx-auto space-y-5">
          <div className="flex items-center justify-between">
            <button
              onClick={() => setViewingRoom(null)}
              className="flex items-center gap-2 text-slate-600 hover:text-slate-900 transition-colors text-sm font-semibold"
            >
              <ArrowLeft size={18} />
              <span>Back to AC Rooms</span>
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
              {acUnits.length} AC Unit{acUnits.length !== 1 ? "s" : ""} Assigned
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs">
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
                Total AC Units
              </p>
              <p className="text-3xl font-extrabold text-slate-800">
                {acUnits.length}
              </p>
            </div>
            <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs">
              <p className="text-xs font-semibold text-emerald-600 uppercase tracking-wider mb-1">
                Active ACs
              </p>
              <p className="text-3xl font-extrabold text-emerald-600">
                {activeCount}
              </p>
            </div>
            <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs">
              <p className="text-xs font-semibold text-rose-500 uppercase tracking-wider mb-1">
                Inactive ACs
              </p>
              <p className="text-3xl font-extrabold text-rose-500">
                {inactiveCount}
              </p>
            </div>
          </div>

          {/* AC Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {acUnits.map((ac) => {
              const isOn = ac.onoff === 1;
              const isYellow = ac.indicatorColor === "yellow";
              const isGreen = ac.indicatorColor === "green";

              return (
                <div
                  key={ac.boardId}
                  className={`bg-white rounded-2xl p-5 shadow-xs transition-all duration-200 border-[1.5px] ${
                    isYellow
                      ? "border-amber-400/90 shadow-amber-50"
                      : isGreen
                      ? "border-emerald-500/80 shadow-emerald-50"
                      : "border-rose-400/70 shadow-rose-50"
                  }`}
                >
                  {/* Top Header */}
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
                        <AirVent size={20} />
                      </div>
                      <div>
                        <h3 className="font-bold text-slate-800 text-base leading-tight">
                          {ac.name}
                        </h3>
                        <p className="text-xs font-mono text-slate-400 mt-0.5">
                          {ac.boardId}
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
                      <span>{isYellow ? "SYNC" : isOn ? "ON" : "OFF"}</span>
                    </div>
                  </div>

                  {/* Power Buttons: {Air_1/onoff,1/0} */}
                  <div className="flex items-center bg-[#f1f4f8] p-1.5 rounded-xl gap-2 mb-4">
                    <button
                      onClick={() => sendAcCommand(ac.boardId, "onoff", 1, ac.onoff)}
                      className={`flex-1 py-2.5 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                        isOn
                          ? "bg-emerald-600 text-white shadow-sm shadow-emerald-600/30"
                          : "text-slate-600 hover:text-slate-800"
                      }`}
                    >
                      <Power size={14} />
                      <span>TURN ON</span>
                    </button>

                    <button
                      onClick={() => sendAcCommand(ac.boardId, "onoff", 0, ac.onoff)}
                      className={`flex-1 py-2.5 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                        !isOn
                          ? "bg-rose-600 text-white shadow-sm shadow-rose-600/30"
                          : "text-slate-600 hover:text-slate-800"
                      }`}
                    >
                      <Power size={14} />
                      <span>TURN OFF</span>
                    </button>
                  </div>

                  {/* Temperature Control: {Air_1/temp,<value>} */}
                  <div className="pt-4 border-t border-slate-100">
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-[11px] font-bold text-slate-400 tracking-wider flex items-center gap-1.5 uppercase">
                        <Thermometer size={12} />
                        Temperature Control
                      </span>
                      {(tempUpdating === ac.boardId || ac.isTempSyncing) && (
                        <span className="text-[11px] font-semibold text-amber-600 flex items-center gap-1">
                          <Loader2 size={12} className="animate-spin" />
                          Syncing
                        </span>
                      )}
                    </div>

                    <div className="flex items-center justify-between bg-slate-50 border border-slate-200/80 rounded-xl p-2.5 mb-3">
                      <button
                        onClick={() =>
                          sendAcCommand(
                            ac.boardId,
                            "temp",
                            Math.max(16, ac.temp - 1),
                            ac.temp
                          )
                        }
                        disabled={ac.temp <= 16}
                        className="w-9 h-9 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-slate-700 hover:bg-slate-100 disabled:opacity-40"
                        title="Decrease Temperature"
                      >
                        <Minus size={16} />
                      </button>

                      <div className="text-center">
                        <p className="text-2xl font-extrabold text-slate-800 leading-none">
                          {ac.temp}°C
                        </p>
                        {ac.resTemp !== undefined && ac.resTemp !== ac.temp && (
                          <p className="text-[11px] text-amber-600 font-medium mt-1">
                            Confirmed: {ac.resTemp}°C
                          </p>
                        )}
                      </div>

                      <button
                        onClick={() =>
                          sendAcCommand(
                            ac.boardId,
                            "temp",
                            Math.min(30, ac.temp + 1),
                            ac.temp
                          )
                        }
                        disabled={ac.temp >= 30}
                        className="w-9 h-9 rounded-lg bg-white border border-slate-200 flex items-center justify-center text-slate-700 hover:bg-slate-100 disabled:opacity-40"
                        title="Increase Temperature"
                      >
                        <Plus size={16} />
                      </button>
                    </div>

                    {/* Quick Temperature Presets */}
                    <div className="grid grid-cols-6 gap-1.5">
                      {TEMP_PRESETS.map((t) => (
                        <button
                          key={t}
                          onClick={() =>
                            sendAcCommand(ac.boardId, "temp", t, ac.temp)
                          }
                          className={`py-1.5 rounded-lg text-xs font-bold transition-all border ${
                            ac.temp === t
                              ? "bg-slate-900 text-white border-slate-900 shadow-xs"
                              : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                          }`}
                        >
                          {t}°
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // AC ROOMS LIST VIEW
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
              AC Rooms Dashboard
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Select a room to control AC power and temperature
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
            <span>Add AC Room</span>
          </button>
        </div>

        {/* AC Rooms Grid */}
        {loading && rooms.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <Loader2 className="animate-spin text-slate-600" size={32} />
            <p className="text-xs text-slate-400">Loading AC rooms...</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {rooms.length === 0 ? (
              <div className="col-span-full bg-white border border-slate-200 rounded-2xl p-12 text-center">
                <p className="text-slate-400 text-sm mb-3">
                  No AC rooms added yet.
                </p>
                <button
                  onClick={() => setShowModal(true)}
                  className="bg-gradient-to-r from-teal-500 to-teal-600 hover:from-teal-600 hover:to-teal-700 text-white px-4 py-2 rounded-xl text-xs font-semibold shadow-md shadow-teal-500/30 transition-all"
                >
                  Create AC Room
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
                        <div className="w-10 h-10 rounded-xl bg-cyan-50 text-cyan-600 flex items-center justify-center">
                          <Layers size={18} />
                        </div>
                        <div>
                          <h2 className="text-sm font-bold text-slate-900">
                            {room.room_name}
                          </h2>
                          <p className="text-xs text-slate-400">
                            {room.total_devices || 0} AC Board
                            {(room.total_devices || 0) !== 1 ? "s" : ""} Assigned
                          </p>
                        </div>
                      </div>
                      <div className="flex gap-1">
                        <button
                          onClick={() => handleEdit(room)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
                          title="Edit AC Room"
                        >
                          <Edit3 size={15} />
                        </button>
                        <button
                          onClick={() => deleteRoomHandler(room.roomId)}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                          title="Delete AC Room"
                        >
                          <Trash2 size={15} />
                        </button>
                      </div>
                    </div>

                    <div className="bg-[#f8fafc] border border-slate-100 rounded-xl p-3 flex items-center justify-between mb-4">
                      <span className="text-xs text-slate-500 font-medium">
                        Active ACs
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
                    <span>Manage ACs</span>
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
                  {editMode ? "Edit AC Room" : "Add New AC Room"}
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
                    placeholder="e.g. Master Bedroom, Living Room"
                    className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-slate-800 text-xs font-medium focus:outline-none focus:border-slate-800"
                  />
                  {errors.roomName && (
                    <p className="text-rose-500 text-xs mt-1">{errors.roomName}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-2">
                    Select AC Boards
                  </label>

                  {boards.length === 0 ? (
                    <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-center text-xs text-slate-500">
                      No AC boards available. Please create an AC board first.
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
                              <AirVent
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
                  Save AC Room
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AcRooms;
