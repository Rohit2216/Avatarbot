import React, { useState, useEffect, useRef } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  Layers,
  Edit3,
  Trash2,
  Plus,
  Minus,
  X,
  Search,
  Lightbulb,
  Fan,
  AirVent,
  Blinds,
  Thermometer,
  ArrowLeft,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Power,
  Sliders,
  Check,
  Zap,
} from "lucide-react";
import {
  fetchRooms,
  fetchRoomById,
  createRoom,
  updateRoom,
  deleteRoom,
  updateDeviceState,
  clearError,
  clearSuccess,
  clearCurrentRoom,
  toggleDeviceInRoomOptimistic,
  clearDeviceUpdating,
} from "../components/redux/slices/roomSlice";
import {
  fetchBoards,
  updateBoardDeviceName,
} from "../components/redux/slices/boardSlice";
import { fetchAcs } from "../components/redux/slices/acSlice";
import { fetchCurtains } from "../components/redux/slices/curtainSlice";
import { database, auth } from "../config/firebase";
import { ref, onValue, off } from "firebase/database";

const TEMP_PRESETS = [18, 20, 22, 24, 26, 28];

const formatMessage = (msg) => {
  if (!msg) return null;
  if (typeof msg === "string") return msg;
  return msg.error || msg.message || "Operation failed";
};

const getBoardType = (boardId = "") => {
  if (boardId.startsWith("Air_")) return "ac";
  if (boardId.startsWith("Curtain_")) return "curtain";
  return "normal";
};

const Rooms = () => {
  const dispatch = useDispatch();

  const { rooms, currentRoom, loading, error, success } = useSelector(
    (state) => state.rooms
  );
  const { boards: normalBoards } = useSelector((state) => state.boards);
  const { acs: acBoards } = useSelector((state) => state.acs);
  const { curtains: curtainBoards } = useSelector((state) => state.curtains);

  const [showModal, setShowModal] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [currentRoomId, setCurrentRoomId] = useState(null);
  const [roomName, setRoomName] = useState("");
  const [selectedBoards, setSelectedBoards] = useState([]);
  const [boardFilter, setBoardFilter] = useState("all");
  const [boardSearch, setBoardSearch] = useState("");
  const [errors, setErrors] = useState({});
  const [viewingRoom, setViewingRoom] = useState(null);
  const [detailFilter, setDetailFilter] = useState("all");
  const [speedUpdating, setSpeedUpdating] = useState(null);
  const [editingDevice, setEditingDevice] = useState(null);
  const [editingDeviceName, setEditingDeviceName] = useState("");
  const [savingDeviceName, setSavingDeviceName] = useState(false);
  const [nameError, setNameError] = useState(null);

  const [currentUid, setCurrentUid] = useState(
    auth.currentUser?.uid || localStorage.getItem("userId")
  );
  const [firebaseDeviceStates, setFirebaseDeviceStates] = useState({});
  const [roomListLiveStates, setRoomListLiveStates] = useState({});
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
    dispatch(fetchBoards());
    dispatch(fetchAcs());
    dispatch(fetchCurtains());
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
      setDetailFilter("all");
      dispatch(fetchRoomById(viewingRoom));
      return () => {
        dispatch(clearCurrentRoom());
      };
    } else {
      dispatch(fetchRooms());
    }
  }, [viewingRoom, dispatch]);

  useEffect(() => {
    if (viewingRoom || !currentUid || !rooms || rooms.length === 0) return;

    const uniqueBoardIds = Array.from(
      new Set(
        rooms.flatMap((room) =>
          (Array.isArray(room.boards) ? room.boards : [])
            .map((b) => b.board_id)
            .filter(Boolean)
        )
      )
    );

    if (uniqueBoardIds.length === 0) return;

    const listeners = uniqueBoardIds.map((boardId) => {
      const boardRef = ref(database, `users/${currentUid}/${boardId}`);
      onValue(boardRef, (snapshot) => {
        if (snapshot.exists()) {
          const data = snapshot.val();
          setRoomListLiveStates((prev) => ({
            ...prev,
            [boardId]: data,
          }));
        }
      });
      return boardRef;
    });

    return () => {
      listeners.forEach((boardRef) => off(boardRef));
    };
  }, [viewingRoom, currentUid, rooms]);

  const getRoomActiveCount = (room) => {
    if (!Array.isArray(room.boards) || room.boards.length === 0) {
      return room.active_devices ?? 0;
    }

    const hasLiveData = room.boards.some((b) => roomListLiveStates[b.board_id]);
    if (!hasLiveData) {
      return room.active_devices ?? 0;
    }

    let active = 0;
    room.boards.forEach((b) => {
      const boardData = roomListLiveStates[b.board_id];
      if (!boardData) return;

      if (b.board_id.startsWith("Air_")) {
        if (Number(boardData.onoff ?? boardData.onoff_Res ?? 0) === 1) {
          active += 1;
        }
      } else if (b.board_id.startsWith("Curtain_")) {
        if (Number(boardData.onoff_Res ?? boardData.onoff ?? 0) === 1) {
          active += 1;
        }
      } else {
        const devicesList = Array.isArray(b.devices) ? b.devices : [];
        devicesList.forEach((d) => {
          const val = Number(boardData[d] ?? boardData[`${d}_Res`] ?? 0);
          if (d.startsWith("Fan_") ? [1, 2, 3].includes(val) : val === 1) {
            active += 1;
          }
        });
      }
    });
    return active;
  };

  useEffect(() => {
    return () => {
      pendingCommandsRef.current = {};
    };
  }, []);

  const allBoardsList = [
    ...(normalBoards || []).map((b) => ({
      ...b,
      boardId: b.boardId || b.id,
      type: "normal",
      deviceKeys: [
        ...(b.switchKeys || []),
        ...(b.fanKeys || []),
      ],
    })),
    ...(acBoards || []).map((b) => ({
      ...b,
      boardId: b.boardId || b.id,
      type: "ac",
      deviceKeys: ["onoff", "temp"],
    })),
    ...(curtainBoards || []).map((b) => ({
      ...b,
      boardId: b.boardId || b.id,
      type: "curtain",
      deviceKeys: ["onoff"],
    })),
  ];

  const getBoardName = (boardId, fallbackName) => {
    const found = allBoardsList.find((b) => b.boardId === boardId);
    return found?.board_name || fallbackName || boardId;
  };

  const getCustomDeviceName = (boardId, deviceId, fallbackNames = {}) => {
    const found = normalBoards.find(
      (b) => b.boardId === boardId || b.id === boardId
    );
    const customName =
      found?.device_names?.[deviceId] ?? fallbackNames?.[deviceId];
    return typeof customName === "string" && customName.trim()
      ? customName.trim()
      : "";
  };

  const startEditingDeviceName = (device) => {
    setNameError(null);
    setEditingDevice({ boardId: device.boardId, deviceId: device.id });
    setEditingDeviceName(device.customName || device.defaultName);
  };

  const cancelEditingDeviceName = () => {
    setEditingDevice(null);
    setEditingDeviceName("");
    setNameError(null);
  };

  const saveDeviceName = async (boardId, deviceId) => {
    const trimmed = editingDeviceName.trim();
    const defaultLabel = deviceId.replace("_", " ");
    const nameToSave = trimmed === defaultLabel ? "" : trimmed;

    setSavingDeviceName(true);
    setNameError(null);
    try {
      await dispatch(
        updateBoardDeviceName({
          boardId,
          deviceKey: deviceId,
          deviceName: nameToSave,
        })
      ).unwrap();
      setEditingDevice(null);
      setEditingDeviceName("");
    } catch (err) {
      setNameError(formatMessage(err) || "Failed to rename device");
    } finally {
      setSavingDeviceName(false);
    }
  };

  useEffect(() => {
    if (!viewingRoom || !currentRoom || !currentRoom.boards || !currentUid) {
      return;
    }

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
        () => {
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

  useEffect(() => {
    if (!currentRoom || !currentRoom.boards) return;

    currentRoom.boards.forEach((board) => {
      Object.keys(board.devices || {}).forEach((deviceName) => {
        if (board.board_id.startsWith("Air_") && deviceName === "temp") {
          return;
        }
        const pendingKey = `${board.board_id}_${deviceName}`;
        const resStateKey = `${board.board_id}_${deviceName}_Res`;

        const pending = pendingCommandsRef.current[pendingKey];
        const resVal = firebaseDeviceStates[resStateKey];

        if (pending && resVal !== undefined) {
          if (Number(resVal) === Number(pending.newState)) {
            delete pendingCommandsRef.current[pendingKey];
            dispatch(clearDeviceUpdating({ deviceName }));
            setSpeedUpdating((prev) =>
              prev === pendingKey ? null : prev
            );
            forceUpdate({});
          }
        }
      });
    });
  }, [firebaseDeviceStates, currentRoom, dispatch]);

  const isBoardAssigned = (boardId) =>
    selectedBoards.some((b) => b.board_id === boardId);

  const getAssignedBoard = (boardId) =>
    selectedBoards.find((b) => b.board_id === boardId);

  const toggleBoardAssign = (board) => {
    const exists = isBoardAssigned(board.boardId);
    if (exists) {
      setSelectedBoards(
        selectedBoards.filter((b) => b.board_id !== board.boardId)
      );
    } else {
      const defaultDevices =
        board.type === "ac"
          ? ["onoff", "temp"]
          : board.type === "curtain"
          ? ["onoff"]
          : [...board.deviceKeys];
      setSelectedBoards([
        ...selectedBoards,
        { board_id: board.boardId, devices: defaultDevices },
      ]);
    }
    setErrors((prev) => ({ ...prev, boards: undefined }));
  };

  const toggleNormalDeviceInBoard = (boardId, deviceKey) => {
    setSelectedBoards((prev) =>
      prev.map((b) => {
        if (b.board_id !== boardId) return b;
        const hasDevice = b.devices.includes(deviceKey);
        const updatedDevices = hasDevice
          ? b.devices.filter((d) => d !== deviceKey)
          : [...b.devices, deviceKey];
        return { ...b, devices: updatedDevices };
      })
    );
  };

  const validateForm = () => {
    const newErrors = {};
    if (!roomName.trim()) {
      newErrors.roomName = "Room name is required";
    }
    if (selectedBoards.length === 0) {
      newErrors.boards = "Please assign at least one board to this room";
    } else {
      const emptyBoard = selectedBoards.find(
        (b) => !Array.isArray(b.devices) || b.devices.length === 0
      );
      if (emptyBoard) {
        newErrors.boards = `Please select at least one device for ${getBoardName(
          emptyBoard.board_id
        )}`;
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSave = async () => {
    if (!validateForm()) return;
    try {
      const payload = {
        room_name: roomName.trim(),
        boards: selectedBoards,
      };
      if (editMode) {
        await dispatch(
          updateRoom({ id: currentRoomId, data: payload })
        ).unwrap();
      } else {
        await dispatch(createRoom(payload)).unwrap();
      }
      dispatch(fetchRooms());
      handleClose();
    } catch {}
  };

  const handleClose = () => {
    setShowModal(false);
    setEditMode(false);
    setCurrentRoomId(null);
    setRoomName("");
    setSelectedBoards([]);
    setBoardFilter("all");
    setBoardSearch("");
    setErrors({});
  };

  const openCreateModal = () => {
    dispatch(fetchBoards());
    dispatch(fetchAcs());
    dispatch(fetchCurtains());
    setEditMode(false);
    setCurrentRoomId(null);
    setRoomName("");
    setSelectedBoards([]);
    setBoardFilter("all");
    setBoardSearch("");
    setErrors({});
    setShowModal(true);
  };

  const handleEdit = async (room) => {
    try {
      dispatch(fetchBoards());
      dispatch(fetchAcs());
      dispatch(fetchCurtains());
      const roomDetails = await dispatch(fetchRoomById(room.roomId)).unwrap();
      setEditMode(true);
      setCurrentRoomId(room.roomId);
      setRoomName(roomDetails.room_name);
      setSelectedBoards(
        (roomDetails.boards || []).map((b) => {
          const type = getBoardType(b.board_id);
          const keys = Object.keys(b.devices || {});
          return {
            board_id: b.board_id,
            devices:
              type === "ac"
                ? keys.length > 0
                  ? keys
                  : ["onoff", "temp"]
                : type === "curtain"
                ? keys.length > 0
                  ? keys
                  : ["onoff"]
                : keys,
          };
        })
      );
      setBoardFilter("all");
      setBoardSearch("");
      setErrors({});
      setShowModal(true);
    } catch {}
  };

  const deleteRoomHandler = async (roomId) => {
    if (window.confirm("Are you sure you want to delete this room?")) {
      try {
        await dispatch(deleteRoom(roomId)).unwrap();
      } catch {}
    }
  };

  const sendDeviceCommand = async (
    boardId,
    deviceName,
    targetValue,
    fallbackCurrent = 0
  ) => {
    const pendingKey = `${boardId}_${deviceName}`;
    const mainStateKey = `${boardId}_${deviceName}`;

    const currentCommandState = Number(
      firebaseDeviceStates[mainStateKey] ?? fallbackCurrent
    );

    const isAcTemp = boardId.startsWith("Air_") && deviceName === "temp";
    const isCurtain = boardId.startsWith("Curtain_");

    const comparisonState = isCurtain
      ? Number(
          firebaseDeviceStates[`${boardId}_${deviceName}_Res`] ??
            fallbackCurrent
        )
      : currentCommandState;

    if (
      comparisonState === Number(targetValue) &&
      (isAcTemp || !pendingCommandsRef.current[pendingKey])
    ) {
      return;
    }

    if (deviceName.startsWith("Fan_")) {
      setSpeedUpdating(pendingKey);
    }

    if (!isAcTemp) {
      pendingCommandsRef.current[pendingKey] = {
        originalState: currentCommandState,
        newState: Number(targetValue),
        timestamp: Date.now(),
      };
    }

    setFirebaseDeviceStates((prev) => ({
      ...prev,
      [mainStateKey]: Number(targetValue),
    }));
    forceUpdate({});

    if (!isAcTemp) {
      dispatch(toggleDeviceInRoomOptimistic({ deviceName }));
    }

    try {
      await dispatch(
        updateDeviceState({
          roomId: viewingRoom,
          boardId,
          deviceName,
          state: Number(targetValue),
        })
      ).unwrap();
    } catch {
      if (!isAcTemp) {
        delete pendingCommandsRef.current[pendingKey];
        dispatch(clearDeviceUpdating({ deviceName }));
      }
      setFirebaseDeviceStates((prev) => ({
        ...prev,
        [mainStateKey]: currentCommandState,
      }));
      setSpeedUpdating(null);
      forceUpdate({});
    } finally {
      if (deviceName.startsWith("Fan_")) {
        setTimeout(() => setSpeedUpdating(null), 400);
      }
    }
  };

  const renderSwitchOrFanCard = (device) => {
    const isOn = [1, 2, 3].includes(device.status);
    const isYellow = device.indicatorColor === "yellow";
    const isGreen = device.indicatorColor === "green";
    const pendingKey = `${device.boardId}_${device.id}`;

    const isEditing =
      editingDevice?.boardId === device.boardId &&
      editingDevice?.deviceId === device.id;

    return (
      <div
        key={`${device.boardId}_${device.id}`}
        className={`bg-white rounded-2xl p-5 shadow-xs transition-all duration-200 border-[1.5px] ${
          isYellow
            ? "border-amber-400/90 shadow-amber-50"
            : isGreen
            ? "border-emerald-500/80 shadow-emerald-50"
            : "border-rose-400/70 shadow-rose-50"
        }`}
      >
        <div className="flex items-start justify-between gap-3 mb-5">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <div
              className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                isGreen
                  ? "bg-emerald-50 text-emerald-600"
                  : isYellow
                  ? "bg-amber-50 text-amber-600"
                  : "bg-slate-100 text-slate-500"
              }`}
            >
              {device.type === "fan" ? (
                <Fan size={20} />
              ) : (
                <Lightbulb size={20} />
              )}
            </div>
            <div className="min-w-0 flex-1">
              {isEditing ? (
                <div className="space-y-1">
                  <div className="flex items-center gap-1">
                    <input
                      type="text"
                      maxLength={40}
                      autoFocus
                      value={editingDeviceName}
                      onChange={(e) => setEditingDeviceName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          saveDeviceName(device.boardId, device.id);
                        } else if (e.key === "Escape") {
                          cancelEditingDeviceName();
                        }
                      }}
                      placeholder={device.defaultName}
                      className="w-full min-w-0 px-2 py-1 text-sm font-semibold text-slate-800 bg-white border border-teal-400 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500/30"
                    />
                    <button
                      type="button"
                      disabled={savingDeviceName}
                      onClick={() => saveDeviceName(device.boardId, device.id)}
                      className="p-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white shrink-0 disabled:opacity-50"
                      title="Save name"
                    >
                      {savingDeviceName ? (
                        <Loader2 size={13} className="animate-spin" />
                      ) : (
                        <Check size={13} />
                      )}
                    </button>
                    <button
                      type="button"
                      disabled={savingDeviceName}
                      onClick={cancelEditingDeviceName}
                      className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 shrink-0"
                      title="Cancel"
                    >
                      <X size={13} />
                    </button>
                  </div>
                  {nameError && (
                    <p className="text-[11px] text-rose-500">{nameError}</p>
                  )}
                </div>
              ) : (
                <div className="flex items-center gap-1.5 min-w-0">
                  <h3 className="font-bold text-slate-800 text-base leading-tight truncate">
                    {device.name}
                  </h3>
                  <button
                    type="button"
                    onClick={() => startEditingDeviceName(device)}
                    className="p-1 rounded-md text-slate-400 hover:text-teal-600 hover:bg-teal-50 transition-colors shrink-0"
                    title={`Rename ${device.defaultName}`}
                  >
                    <Edit3 size={13} />
                  </button>
                </div>
              )}
              <p className="text-xs text-slate-400 mt-0.5 truncate">
                {device.customName
                  ? `${device.defaultName} • ${device.boardName}`
                  : device.boardName}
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

        <div className="flex items-center bg-[#f1f4f8] p-1.5 rounded-xl gap-2">
          <button
            onClick={() =>
              sendDeviceCommand(device.boardId, device.id, 1, device.status)
            }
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
            onClick={() =>
              sendDeviceCommand(device.boardId, device.id, 0, device.status)
            }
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

        {device.type === "fan" && isOn && (
          <div className="mt-4 pt-3 border-t border-slate-100">
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-bold text-slate-400 tracking-wider flex items-center gap-1.5 uppercase">
                <Sliders size={12} />
                Speed Level
              </span>
              {speedUpdating === pendingKey && (
                <Loader2 size={12} className="animate-spin text-slate-500" />
              )}
            </div>
            <div className="grid grid-cols-3 gap-2">
              {[
                { label: "1 Low", value: 1 },
                { label: "2 Med", value: 2 },
                { label: "3 High", value: 3 },
              ].map((speedObj) => (
                <button
                  key={speedObj.value}
                  onClick={() =>
                    sendDeviceCommand(
                      device.boardId,
                      device.id,
                      speedObj.value,
                      device.status
                    )
                  }
                  className={`py-1.5 rounded-lg text-xs font-bold transition-all border ${
                    device.status === speedObj.value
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
  };

  const renderAcCard = (ac) => {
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
        <div className="flex items-start justify-between gap-3 mb-5">
          <div className="flex items-center gap-3">
            <div
              className={`w-11 h-11 rounded-xl flex items-center justify-center transition-colors ${
                isGreen
                  ? "bg-emerald-50 text-emerald-600"
                  : isYellow
                  ? "bg-amber-50 text-amber-600"
                  : "bg-cyan-50 text-cyan-600"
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

        <div className="flex items-center bg-[#f1f4f8] p-1.5 rounded-xl gap-2 mb-4">
          <button
            onClick={() => sendDeviceCommand(ac.boardId, "onoff", 1, ac.onoff)}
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
            onClick={() => sendDeviceCommand(ac.boardId, "onoff", 0, ac.onoff)}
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

        <div className="pt-4 border-t border-slate-100">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[11px] font-bold text-slate-400 tracking-wider flex items-center gap-1.5 uppercase">
              <Thermometer size={12} />
              Temperature Control
            </span>
          </div>

          <div className="flex items-center justify-between bg-slate-50 border border-slate-200/80 rounded-xl p-2.5 mb-3">
            <button
              onClick={() =>
                sendDeviceCommand(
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
            </div>

            <button
              onClick={() =>
                sendDeviceCommand(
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

          <div className="grid grid-cols-6 gap-1.5">
            {TEMP_PRESETS.map((t) => (
              <button
                key={t}
                onClick={() =>
                  sendDeviceCommand(ac.boardId, "temp", t, ac.temp)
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
  };

  const renderCurtainCard = (curtain) => {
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
                  : "bg-indigo-50 text-indigo-600"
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

        <div className="flex items-center bg-[#f1f4f8] p-1.5 rounded-xl gap-2">
          <button
            onClick={() =>
              sendDeviceCommand(curtain.boardId, "onoff", 1, curtain.status)
            }
            className={`flex-1 py-2.5 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
              isOpen
                ? "bg-emerald-600 text-white shadow-sm shadow-emerald-600/30"
                : "text-slate-600 hover:text-slate-800"
            }`}
          >
            <Power size={14} />
            <span>OPEN</span>
          </button>

          <button
            onClick={() =>
              sendDeviceCommand(curtain.boardId, "onoff", 0, curtain.status)
            }
            className={`flex-1 py-2.5 px-3 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
              !isOpen
                ? "bg-rose-600 text-white shadow-sm shadow-rose-600/30"
                : "text-slate-600 hover:text-slate-800"
            }`}
          >
            <Power size={14} />
            <span>CLOSE</span>
          </button>
        </div>
      </div>
    );
  };

  if (viewingRoom) {
    if (loading || !currentRoom) {
      return (
        <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center gap-3">
          <Loader2 className="animate-spin text-slate-600" size={32} />
          <p className="text-xs font-medium text-slate-500">
            Loading room devices...
          </p>
        </div>
      );
    }

    const switchAndFanDevices = [];
    const acUnits = [];
    const curtainUnits = [];

    (currentRoom.boards || []).forEach((board) => {
      const boardId = board.board_id;
      const type = getBoardType(boardId);
      const resolvedName = getBoardName(boardId, board.board_name);

      if (type === "ac") {
        const onoffKey = `${boardId}_onoff`;
        const onoffResKey = `${boardId}_onoff_Res`;
        const tempKey = `${boardId}_temp`;

        const isOnoffPending = Boolean(pendingCommandsRef.current[onoffKey]);

        const cmdOnoff = Number(
          firebaseDeviceStates[onoffKey] ?? board.devices?.onoff?.command ?? 0
        );
        const resOnoff =
          firebaseDeviceStates[onoffResKey] !== undefined
            ? Number(firebaseDeviceStates[onoffResKey])
            : board.devices?.onoff?.status !== undefined
            ? Number(board.devices.onoff.status)
            : undefined;

        const effectiveTemp = Number(
          firebaseDeviceStates[tempKey] ?? board.devices?.temp?.command ?? 24
        );

        const effectiveOnoff = isOnoffPending
          ? pendingCommandsRef.current[onoffKey]?.newState ?? cmdOnoff
          : cmdOnoff;

        const isOnoffSyncing =
          isOnoffPending || (resOnoff !== undefined && cmdOnoff !== resOnoff);

        let indicatorColor = "red";
        if (isOnoffSyncing) {
          indicatorColor = "yellow";
        } else if (effectiveOnoff === 1) {
          indicatorColor = "green";
        }

        acUnits.push({
          boardId,
          name: resolvedName,
          onoff: Number(effectiveOnoff),
          resOnoff,
          temp: Number(effectiveTemp),
          indicatorColor,
        });
      } else if (type === "curtain") {
        const mainStateKey = `${boardId}_onoff`;
        const resKey = `${boardId}_onoff_Res`;
        const pendingKey = `${boardId}_onoff`;

        const isPending = Boolean(pendingCommandsRef.current[pendingKey]);
        const valCommand = Number(
          firebaseDeviceStates[mainStateKey] ??
            board.devices?.onoff?.command ??
            0
        );
        const valRes =
          firebaseDeviceStates[resKey] !== undefined
            ? Number(firebaseDeviceStates[resKey])
            : board.devices?.onoff?.status !== undefined
            ? Number(board.devices.onoff.status)
            : undefined;

        const effectiveState = valRes !== undefined ? valRes : valCommand;

        let indicatorColor = "red";
        if (isPending) {
          indicatorColor = "yellow";
        } else if (effectiveState === 1) {
          indicatorColor = "green";
        }

        curtainUnits.push({
          boardId,
          name: resolvedName,
          status: Number(effectiveState),
          valRes,
          valCommand,
          indicatorColor,
        });
      } else {
        Object.keys(board.devices || {}).forEach((deviceId) => {
          const devType = deviceId.startsWith("Fan_") ? "fan" : "switch";
          const mainStateKey = `${boardId}_${deviceId}`;
          const resKey = `${boardId}_${deviceId}_Res`;
          const pendingKey = `${boardId}_${deviceId}`;

          const isPending = Boolean(pendingCommandsRef.current[pendingKey]);
          const valCommand = Number(
            firebaseDeviceStates[mainStateKey] ??
              board.devices[deviceId]?.command ??
              board.devices[deviceId]?.status ??
              0
          );
          const valRes =
            firebaseDeviceStates[resKey] !== undefined
              ? Number(firebaseDeviceStates[resKey])
              : board.devices[deviceId]?.status !== undefined
              ? Number(board.devices[deviceId].status)
              : undefined;

          const effectiveState = isPending
            ? pendingCommandsRef.current[pendingKey]?.newState ?? valCommand
            : valCommand;

          let indicatorColor = "red";
          if (isPending || (valRes !== undefined && valCommand !== valRes)) {
            indicatorColor = "yellow";
          } else if (effectiveState === 0) {
            indicatorColor = "red";
          } else {
            indicatorColor = "green";
          }

          const defaultName = deviceId.replace("_", " ");
          const customName = getCustomDeviceName(
            boardId,
            deviceId,
            board.device_names
          );

          switchAndFanDevices.push({
            id: deviceId,
            boardId,
            boardName: resolvedName,
            defaultName,
            customName,
            name: customName || defaultName,
            type: devType,
            status: Number(effectiveState),
            valRes,
            indicatorColor,
            isPending,
          });
        });
      }
    });

    const switches = switchAndFanDevices.filter((d) => d.type === "switch");
    const fans = switchAndFanDevices.filter((d) => d.type === "fan");

    const totalCount =
      switches.length + fans.length + acUnits.length + curtainUnits.length;
    const activeCount =
      switches.filter((d) => d.status === 1).length +
      fans.filter((d) => [1, 2, 3].includes(d.status)).length +
      acUnits.filter((a) => a.onoff === 1).length +
      curtainUnits.filter((c) => c.status === 1).length;
    const inactiveCount = totalCount - activeCount;

    const filterTabs = [
      { id: "all", label: "All", count: totalCount },
      switches.length > 0 && {
        id: "switch",
        label: "Switches",
        count: switches.length,
      },
      fans.length > 0 && { id: "fan", label: "Fans", count: fans.length },
      acUnits.length > 0 && { id: "ac", label: "AC", count: acUnits.length },
      curtainUnits.length > 0 && {
        id: "curtain",
        label: "Curtains",
        count: curtainUnits.length,
      },
    ].filter(Boolean);

    const showSwitches =
      (detailFilter === "all" || detailFilter === "switch") &&
      switches.length > 0;
    const showFans =
      (detailFilter === "all" || detailFilter === "fan") && fans.length > 0;
    const showAcs =
      (detailFilter === "all" || detailFilter === "ac") && acUnits.length > 0;
    const showCurtains =
      (detailFilter === "all" || detailFilter === "curtain") &&
      curtainUnits.length > 0;

    return (
      <div className="min-h-screen bg-[#f8fafc] text-slate-800 p-4 md:p-6 font-sans">
        <div className="max-w-7xl mx-auto space-y-5">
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

          <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h1 className="text-lg font-bold text-slate-900">
                {currentRoom.room_name}
              </h1>
              <p className="text-xs text-slate-500">
                {currentRoom.boards?.length || 0} Board
                {(currentRoom.boards?.length || 0) !== 1 ? "s" : ""} Assigned •{" "}
                {totalCount} Device{totalCount !== 1 ? "s" : ""}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs">
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider mb-1">
                Total Devices
              </p>
              <p className="text-3xl font-extrabold text-slate-800">
                {totalCount}
              </p>
            </div>
            <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs">
              <p className="text-xs font-semibold text-emerald-600 uppercase tracking-wider mb-1">
                Active Devices
              </p>
              <p className="text-3xl font-extrabold text-emerald-600">
                {activeCount}
              </p>
            </div>
            <div className="bg-white rounded-2xl p-5 border border-slate-200/80 shadow-xs">
              <p className="text-xs font-semibold text-rose-500 uppercase tracking-wider mb-1">
                Inactive Devices
              </p>
              <p className="text-3xl font-extrabold text-rose-500">
                {inactiveCount}
              </p>
            </div>
          </div>

          {filterTabs.length > 2 && (
            <div className="flex flex-wrap items-center gap-2">
              {filterTabs.map((tab) => {
                const isActive = detailFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setDetailFilter(tab.id)}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all border ${
                      isActive
                        ? "bg-slate-900 text-white border-slate-900 shadow-xs"
                        : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span
                      className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${
                        isActive
                          ? "bg-white/20 text-white"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {tab.count}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {showSwitches && (
            <div className="space-y-3">
              <h2 className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-2">
                <Lightbulb size={14} className="text-amber-500" />
                <span>Switches ({switches.length})</span>
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {switches.map(renderSwitchOrFanCard)}
              </div>
            </div>
          )}

          {showFans && (
            <div className="space-y-3">
              <h2 className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-2">
                <Fan size={14} className="text-emerald-600" />
                <span>Fans ({fans.length})</span>
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {fans.map(renderSwitchOrFanCard)}
              </div>
            </div>
          )}

          {showAcs && (
            <div className="space-y-3">
              <h2 className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-2">
                <AirVent size={14} className="text-cyan-600" />
                <span>Air Conditioners ({acUnits.length})</span>
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {acUnits.map(renderAcCard)}
              </div>
            </div>
          )}

          {showCurtains && (
            <div className="space-y-3">
              <h2 className="text-xs font-bold text-slate-500 uppercase tracking-wider flex items-center gap-2">
                <Blinds size={14} className="text-indigo-600" />
                <span>Curtains ({curtainUnits.length})</span>
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                {curtainUnits.map(renderCurtainCard)}
              </div>
            </div>
          )}

          {totalCount === 0 && (
            <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center text-slate-400 text-sm">
              No devices assigned to this room yet.
            </div>
          )}
        </div>
      </div>
    );
  }

  const filteredModalBoards = allBoardsList.filter((b) => {
    const matchesType = boardFilter === "all" || b.type === boardFilter;
    const query = boardSearch.trim().toLowerCase();
    const matchesQuery =
      !query ||
      (b.board_name || "").toLowerCase().includes(query) ||
      (b.boardId || "").toLowerCase().includes(query);
    return matchesType && matchesQuery;
  });

  const activeError = formatMessage(error);

  return (
    <div className="min-h-screen bg-[#f8fafc] text-slate-800 p-4 md:p-6 font-sans">
      <div className="max-w-7xl mx-auto space-y-6">
        {activeError && (
          <div className="bg-rose-50 border border-rose-200 p-4 rounded-xl flex items-center gap-3 text-rose-700 text-xs font-semibold">
            <AlertCircle size={18} className="text-rose-500 shrink-0" />
            <p className="flex-1">{activeError}</p>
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

        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white border border-slate-200/80 p-6 rounded-2xl shadow-xs">
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900">
              Rooms Dashboard
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Assign boards and control switches, fans, ACs, and curtains by
              room
            </p>
          </div>
          <button
            onClick={openCreateModal}
            disabled={loading}
            className="w-full sm:w-auto bg-gradient-to-r from-teal-500 to-teal-600 hover:from-teal-600 hover:to-teal-700 text-white px-4 py-2.5 sm:py-3 rounded-xl flex items-center justify-center gap-2 transition-all shadow-lg shadow-teal-500/40 hover:shadow-xl hover:scale-[1.02] disabled:opacity-50 disabled:cursor-not-allowed text-sm font-semibold"
          >
            {loading ? (
              <Loader2 size={18} className="animate-spin" />
            ) : (
              <Plus size={18} />
            )}
            <span>Add New Room</span>
          </button>
        </div>

        {loading && rooms.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <Loader2 className="animate-spin text-slate-600" size={32} />
            <p className="text-xs text-slate-400">Loading rooms...</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {rooms.length === 0 ? (
              <div className="col-span-full bg-white border border-slate-200 rounded-2xl p-12 text-center">
                <p className="text-slate-400 text-sm mb-3">
                  No rooms added yet.
                </p>
                <button
                  onClick={openCreateModal}
                  className="bg-gradient-to-r from-teal-500 to-teal-600 hover:from-teal-600 hover:to-teal-700 text-white px-4 py-2 rounded-xl text-xs font-semibold shadow-md shadow-teal-500/30 transition-all"
                >
                  Create Room
                </button>
              </div>
            ) : (
              rooms.map((room) => {
                const counts = room.device_counts || {};
                const badges = [
                  counts.switches > 0 && {
                    label: `${counts.switches} Switch${
                      counts.switches > 1 ? "es" : ""
                    }`,
                    className: "bg-amber-50 text-amber-700 border-amber-200",
                  },
                  counts.fans > 0 && {
                    label: `${counts.fans} Fan${counts.fans > 1 ? "s" : ""}`,
                    className:
                      "bg-emerald-50 text-emerald-700 border-emerald-200",
                  },
                  counts.ac > 0 && {
                    label: `${counts.ac} AC`,
                    className: "bg-cyan-50 text-cyan-700 border-cyan-200",
                  },
                  counts.curtain > 0 && {
                    label: `${counts.curtain} Curtain${
                      counts.curtain > 1 ? "s" : ""
                    }`,
                    className: "bg-indigo-50 text-indigo-700 border-indigo-200",
                  },
                ].filter(Boolean);

                return (
                  <div
                    key={room.roomId}
                    className="bg-white border border-slate-200/80 hover:border-slate-300 rounded-2xl p-5 shadow-xs hover:shadow-md flex flex-col justify-between transition-all"
                  >
                    <div>
                      <div className="flex justify-between items-start mb-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center">
                            <Layers size={18} />
                          </div>
                          <div>
                            <h2 className="text-sm font-bold text-slate-900">
                              {room.room_name}
                            </h2>
                            <p className="text-xs text-slate-400">
                              {room.total_devices || 0} Device
                              {(room.total_devices || 0) !== 1 ? "s" : ""}{" "}
                              Assigned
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

                      {badges.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 mb-3">
                          {badges.map((badge) => (
                            <span
                              key={badge.label}
                              className={`px-2 py-0.5 text-[11px] font-semibold rounded-md border ${badge.className}`}
                            >
                              {badge.label}
                            </span>
                          ))}
                        </div>
                      )}

                      <div className="bg-[#f8fafc] border border-slate-100 rounded-xl p-3 flex items-center justify-between mb-4">
                        <span className="text-xs text-slate-500 font-medium">
                          Active Devices
                        </span>
                        <span className="text-xs font-bold px-2 py-0.5 rounded-md bg-white border border-slate-200 text-slate-700">
                          {getRoomActiveCount(room)} /{" "}
                          {room.total_devices ?? 0} ON
                        </span>
                      </div>
                    </div>

                    <button
                      onClick={() => setViewingRoom(room.roomId)}
                      className="w-full bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs py-2.5 rounded-xl transition-all flex items-center justify-center gap-1.5"
                    >
                      <span>Manage Devices</span>
                      <span>→</span>
                    </button>
                  </div>
                );
              })
            )}
          </div>
        )}

        {showModal && (
          <div className="fixed inset-0 bg-slate-900/40 flex items-center justify-center p-4 z-50 backdrop-blur-2xs">
            <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-2xl overflow-hidden shadow-xl">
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

              <div className="p-6 space-y-4 max-h-[75vh] overflow-y-auto">
                <div>
                  <label className="block text-xs font-semibold text-slate-600 mb-1.5">
                    Room Name <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={roomName}
                    onChange={(e) => {
                      setRoomName(e.target.value);
                      setErrors((prev) => ({ ...prev, roomName: undefined }));
                    }}
                    placeholder="e.g. Office, Living Room, Bedroom"
                    className="w-full px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-slate-800 text-sm font-medium focus:outline-none focus:border-teal-500 focus:ring-2 focus:ring-teal-500/20"
                  />
                  {errors.roomName && (
                    <p className="text-rose-500 text-xs mt-1">
                      {errors.roomName}
                    </p>
                  )}
                </div>

                <div className="space-y-3 pt-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="text-xs font-semibold text-slate-600">
                      Assign Boards to Room{" "}
                      <span className="text-rose-500">*</span>
                    </label>
                    <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-teal-50 text-teal-700 border border-teal-200">
                      {selectedBoards.length} Board
                      {selectedBoards.length !== 1 ? "s" : ""} Selected
                    </span>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-2">
                    <div className="flex flex-wrap gap-1.5">
                      {[
                        { id: "all", label: "All" },
                        { id: "normal", label: "Switch" },
                        { id: "ac", label: "AC" },
                        { id: "curtain", label: "Curtains" },
                      ].map((chip) => (
                        <button
                          key={chip.id}
                          type="button"
                          onClick={() => setBoardFilter(chip.id)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
                            boardFilter === chip.id
                              ? "bg-slate-900 text-white border-slate-900"
                              : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                          }`}
                        >
                          {chip.label}
                        </button>
                      ))}
                    </div>
                    <div className="relative flex-1">
                      <Search
                        size={14}
                        className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                      />
                      <input
                        type="text"
                        value={boardSearch}
                        onChange={(e) => setBoardSearch(e.target.value)}
                        placeholder="Search boards..."
                        className="w-full pl-8 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-teal-500"
                      />
                    </div>
                  </div>

                  {errors.boards && (
                    <p className="text-rose-500 text-xs">{errors.boards}</p>
                  )}

                  {allBoardsList.length === 0 ? (
                    <div className="bg-slate-50 border border-slate-200 rounded-xl p-6 text-center text-xs text-slate-500">
                      No boards available yet. Create switch, AC, or curtain
                      boards in the Devices module first.
                    </div>
                  ) : filteredModalBoards.length === 0 ? (
                    <div className="bg-slate-50 border border-slate-200 rounded-xl p-6 text-center text-xs text-slate-500">
                      No boards match your filter.
                    </div>
                  ) : (
                    <div className="max-h-72 overflow-y-auto bg-slate-50 p-2.5 rounded-xl border border-slate-200 space-y-2">
                      {filteredModalBoards.map((board) => {
                        const assigned = isBoardAssigned(board.boardId);
                        const assignedData = getAssignedBoard(board.boardId);

                        const typeMeta =
                          board.type === "ac"
                            ? {
                                label: "AC",
                                icon: AirVent,
                                badge:
                                  "bg-cyan-50 text-cyan-700 border-cyan-200",
                                iconColor: assigned
                                  ? "text-cyan-600"
                                  : "text-slate-400",
                                sub: `Power & Temp (${board.temp ?? 24}°C)`,
                              }
                            : board.type === "curtain"
                            ? {
                                label: "Curtain",
                                icon: Blinds,
                                badge:
                                  "bg-indigo-50 text-indigo-700 border-indigo-200",
                                iconColor: assigned
                                  ? "text-indigo-600"
                                  : "text-slate-400",
                                sub: "Open / Close Control",
                              }
                            : {
                                label: "Switch",
                                icon: Zap,
                                badge:
                                  "bg-teal-50 text-teal-700 border-teal-200",
                                iconColor: assigned
                                  ? "text-teal-600"
                                  : "text-slate-400",
                                sub: `${board.switches} Switch${
                                  board.switches !== 1 ? "es" : ""
                                }, ${board.fans} Fan${
                                  board.fans !== 1 ? "s" : ""
                                }`,
                              };

                        const Icon = typeMeta.icon;

                        return (
                          <div
                            key={board.boardId}
                            className={`rounded-xl border transition-all ${
                              assigned
                                ? "bg-white border-teal-500 shadow-2xs"
                                : "bg-white/70 border-slate-200/80 hover:bg-white"
                            }`}
                          >
                            <div
                              onClick={() => toggleBoardAssign(board)}
                              className="p-3 cursor-pointer flex justify-between items-center gap-3"
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                <div
                                  className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${
                                    assigned ? "bg-slate-100" : "bg-slate-50"
                                  }`}
                                >
                                  <Icon
                                    size={17}
                                    className={typeMeta.iconColor}
                                  />
                                </div>
                                <div className="min-w-0">
                                  <div className="flex items-center gap-2 flex-wrap">
                                    <p className="text-xs font-bold text-slate-800 truncate">
                                      {board.board_name}
                                    </p>
                                    <span
                                      className={`px-1.5 py-0.5 text-[10px] font-bold uppercase rounded border ${typeMeta.badge}`}
                                    >
                                      {typeMeta.label}
                                    </span>
                                  </div>
                                  <p className="text-[11px] text-slate-400 mt-0.5">
                                    <span className="font-mono">
                                      {board.boardId}
                                    </span>{" "}
                                    • {typeMeta.sub}
                                  </p>
                                </div>
                              </div>

                              <div
                                className={`w-5 h-5 rounded-md border-2 flex items-center justify-center shrink-0 transition-colors ${
                                  assigned
                                    ? "bg-teal-500 border-teal-500 text-white"
                                    : "border-slate-300 bg-white"
                                }`}
                              >
                                {assigned && <Check size={13} strokeWidth={3} />}
                              </div>
                            </div>

                            {assigned &&
                              board.type === "normal" &&
                              board.deviceKeys.length > 0 && (
                                <div className="px-3 pb-3 pt-2 border-t border-slate-100">
                                  <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                                    Included Switches & Fans (
                                    {assignedData?.devices?.length || 0}/
                                    {board.deviceKeys.length})
                                  </p>
                                  <div className="flex flex-wrap gap-1.5">
                                    {board.deviceKeys.map((devKey) => {
                                      const isSelected =
                                        assignedData?.devices?.includes(
                                          devKey
                                        ) || false;
                                      return (
                                        <button
                                          key={devKey}
                                          type="button"
                                          onClick={() =>
                                            toggleNormalDeviceInBoard(
                                              board.boardId,
                                              devKey
                                            )
                                          }
                                          className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border flex items-center gap-1 transition-colors ${
                                            isSelected
                                              ? "bg-teal-50 text-teal-700 border-teal-300"
                                              : "bg-slate-50 text-slate-400 border-slate-200 hover:text-slate-600"
                                          }`}
                                        >
                                          {isSelected && <Check size={11} />}
                                          <span>
                                            {board.device_names?.[devKey] ||
                                              devKey.replace("_", " ")}
                                          </span>
                                        </button>
                                      );
                                    })}
                                  </div>
                                </div>
                              )}
                          </div>
                        );
                      })}
                    </div>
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
                  disabled={loading}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2 rounded-xl text-xs font-bold disabled:opacity-50"
                >
                  {editMode ? "Update Room" : "Save Room"}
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
