import React, { useState, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import {
  Edit2,
  Trash2,
  Plus,
  X,
  Zap,
  Wind,
  AirVent,
  Thermometer,
  Power,
  Blinds,
  Cpu,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";
import {
  fetchBoards,
  createBoard,
  updateBoard,
  deleteBoard,
  clearError as clearBoardError,
  clearSuccess as clearBoardSuccess,
} from "../components/redux/slices/boardSlice";
import {
  fetchAcs,
  createAc,
  updateAc,
  deleteAc,
  clearError as clearAcError,
  clearSuccess as clearAcSuccess,
} from "../components/redux/slices/acSlice";
import {
  fetchCurtains,
  createCurtain,
  updateCurtain,
  deleteCurtain,
  clearError as clearCurtainError,
  clearSuccess as clearCurtainSuccess,
} from "../components/redux/slices/curtainSlice";

const DEVICE_TYPES = [
  {
    id: "normal",
    label: "Switch Board",
    shortLabel: "Switch",
    description: "Switches & Fans",
    icon: Zap,
    activeClass: "border-teal-500 bg-teal-50 text-teal-700",
    badgeClass: "bg-teal-50 text-teal-700 border-teal-200",
  },
  {
    id: "ac",
    label: "AC Board",
    shortLabel: "AC",
    description: "Power & Temperature",
    icon: AirVent,
    activeClass: "border-cyan-500 bg-cyan-50 text-cyan-700",
    badgeClass: "bg-cyan-50 text-cyan-700 border-cyan-200",
  },
  {
    id: "curtain",
    label: "Curtain Board",
    shortLabel: "Curtain",
    description: "Open / Close Control",
    icon: Blinds,
    activeClass: "border-indigo-500 bg-indigo-50 text-indigo-700",
    badgeClass: "bg-indigo-50 text-indigo-700 border-indigo-200",
  },
];

const formatMessage = (msg) => {
  if (!msg) return null;
  if (typeof msg === "string") return msg;
  return msg.error || msg.message || "Operation failed";
};

const Devices = () => {
  const dispatch = useDispatch();

  const {
    boards,
    loading: boardLoading,
    error: boardError,
    success: boardSuccess,
  } = useSelector((state) => state.boards);
  const {
    acs,
    loading: acLoading,
    error: acError,
    success: acSuccess,
  } = useSelector((state) => state.acs);
  const {
    curtains,
    loading: curtainLoading,
    error: curtainError,
    success: curtainSuccess,
  } = useSelector((state) => state.curtains);

  const [activeTab, setActiveTab] = useState("all");
  const [showModal, setShowModal] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [deviceType, setDeviceType] = useState("normal");
  const [currentId, setCurrentId] = useState(null);

  const [boardName, setBoardName] = useState("");
  const [switches, setSwitches] = useState("4");
  const [fans, setFans] = useState("1");
  const [deviceNames, setDeviceNames] = useState({});
  const [defaultTemp, setDefaultTemp] = useState("24");
  const [errors, setErrors] = useState({});
  const [localSuccess, setLocalSuccess] = useState(null);

  const loading = boardLoading || acLoading || curtainLoading;
  const activeError =
    formatMessage(boardError) ||
    formatMessage(acError) ||
    formatMessage(curtainError);

  useEffect(() => {
    dispatch(fetchBoards());
    dispatch(fetchAcs());
    dispatch(fetchCurtains());
  }, [dispatch]);

  useEffect(() => {
    if (boardSuccess) {
      setLocalSuccess("Switch board saved successfully!");
      const timer = setTimeout(() => {
        dispatch(clearBoardSuccess());
        setLocalSuccess(null);
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [boardSuccess, dispatch]);

  useEffect(() => {
    if (acSuccess) {
      setLocalSuccess("AC board saved successfully!");
      const timer = setTimeout(() => {
        dispatch(clearAcSuccess());
        setLocalSuccess(null);
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [acSuccess, dispatch]);

  useEffect(() => {
    if (curtainSuccess) {
      setLocalSuccess("Curtain board saved successfully!");
      const timer = setTimeout(() => {
        dispatch(clearCurtainSuccess());
        setLocalSuccess(null);
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [curtainSuccess, dispatch]);

  useEffect(() => {
    if (boardError) {
      const timer = setTimeout(() => dispatch(clearBoardError()), 5000);
      return () => clearTimeout(timer);
    }
  }, [boardError, dispatch]);

  useEffect(() => {
    if (acError) {
      const timer = setTimeout(() => dispatch(clearAcError()), 5000);
      return () => clearTimeout(timer);
    }
  }, [acError, dispatch]);

  useEffect(() => {
    if (curtainError) {
      const timer = setTimeout(() => dispatch(clearCurtainError()), 5000);
      return () => clearTimeout(timer);
    }
  }, [curtainError, dispatch]);

  const dismissError = () => {
    dispatch(clearBoardError());
    dispatch(clearAcError());
    dispatch(clearCurtainError());
  };

  const openCreateModal = (typeOverride) => {
    const defaultType =
      typeOverride || (activeTab === "all" ? "normal" : activeTab);
    setEditMode(false);
    setCurrentId(null);
    setDeviceType(defaultType);
    setBoardName("");
    setSwitches("");
    setFans("");
    setDeviceNames({});
    setDefaultTemp("24");
    setErrors({});
    setShowModal(true);
  };

  const handleClose = () => {
    setShowModal(false);
    setEditMode(false);
    setCurrentId(null);
    setBoardName("");
    setSwitches("");
    setFans("");
    setDeviceNames({});
    setDefaultTemp("24");
    setErrors({});
  };

  const validateForm = () => {
    const newErrors = {};
    if (!boardName.trim()) {
      newErrors.boardName = "Board name is required";
    }

    if (deviceType === "normal") {
      const sw = Number(switches);
      const fn = Number(fans);
      if (switches === "" || !Number.isInteger(sw) || sw < 0 || sw > 10) {
        newErrors.switches = "Switches must be between 0 and 10";
      }
      if (fans === "" || !Number.isInteger(fn) || fn < 0 || fn > 10) {
        newErrors.fans = "Fans must be between 0 and 10";
      }
    } else if (deviceType === "ac") {
      const temp = Number(defaultTemp);
      if (
        defaultTemp === "" ||
        !Number.isInteger(temp) ||
        temp < 16 ||
        temp > 30
      ) {
        newErrors.defaultTemp = "Temperature must be between 16 and 30°C";
      }
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSave = async () => {
    if (!validateForm()) return;

    try {
      if (deviceType === "normal") {
        const numSw = parseInt(switches, 10);
        const numFn = parseInt(fans, 10);
        const cleanNames = {};
        for (let i = 1; i <= numSw; i++) {
          const key = `Switch_${i}`;
          if (deviceNames[key]?.trim()) {
            cleanNames[key] = deviceNames[key].trim();
          }
        }
        for (let i = 1; i <= numFn; i++) {
          const key = `Fan_${i}`;
          if (deviceNames[key]?.trim()) {
            cleanNames[key] = deviceNames[key].trim();
          }
        }
        const boardData = {
          name: boardName.trim(),
          switches: numSw,
          fans: numFn,
          deviceNames: cleanNames,
        };
        if (editMode) {
          await dispatch(
            updateBoard({ id: currentId, data: boardData })
          ).unwrap();
        } else {
          await dispatch(createBoard(boardData)).unwrap();
        }
      } else if (deviceType === "ac") {
        const acData = {
          name: boardName.trim(),
          defaultTemp: parseInt(defaultTemp, 10),
        };
        if (editMode) {
          await dispatch(updateAc({ id: currentId, data: acData })).unwrap();
        } else {
          await dispatch(createAc(acData)).unwrap();
        }
      } else if (deviceType === "curtain") {
        const curtainData = {
          name: boardName.trim(),
        };
        if (editMode) {
          await dispatch(
            updateCurtain({ id: currentId, data: curtainData })
          ).unwrap();
        } else {
          await dispatch(createCurtain(curtainData)).unwrap();
        }
      }
      handleClose();
    } catch {}
  };

  const handleEditNormal = (board) => {
    setEditMode(true);
    setDeviceType("normal");
    setCurrentId(board.id);
    setBoardName(board.board_name);
    setSwitches(String(board.switches ?? 0));
    setFans(String(board.fans ?? 0));
    setDeviceNames({ ...(board.device_names || {}) });
    setErrors({});
    setShowModal(true);
  };

  const handleEditAc = (ac) => {
    setEditMode(true);
    setDeviceType("ac");
    setCurrentId(ac.id);
    setBoardName(ac.board_name);
    setDefaultTemp(String(ac.temp ?? 24));
    setErrors({});
    setShowModal(true);
  };

  const handleEditCurtain = (curtain) => {
    setEditMode(true);
    setDeviceType("curtain");
    setCurrentId(curtain.id);
    setBoardName(curtain.board_name);
    setErrors({});
    setShowModal(true);
  };

  const handleDeleteNormal = async (board) => {
    if (
      window.confirm(
        `Are you sure you want to delete "${board.board_name}"?`
      )
    ) {
      try {
        await dispatch(deleteBoard(board.id)).unwrap();
      } catch {}
    }
  };

  const handleDeleteAc = async (ac) => {
    if (
      window.confirm(`Are you sure you want to delete "${ac.board_name}"?`)
    ) {
      try {
        await dispatch(deleteAc(ac.id)).unwrap();
      } catch {}
    }
  };

  const handleDeleteCurtain = async (curtain) => {
    if (
      window.confirm(
        `Are you sure you want to delete "${curtain.board_name}"?`
      )
    ) {
      try {
        await dispatch(deleteCurtain(curtain.id)).unwrap();
      } catch {}
    }
  };

  const normalCount = boards?.length || 0;
  const acCount = acs?.length || 0;
  const curtainCount = curtains?.length || 0;
  const totalCount = normalCount + acCount + curtainCount;

  const showNormal = activeTab === "all" || activeTab === "normal";
  const showAc = activeTab === "all" || activeTab === "ac";
  const showCurtain = activeTab === "all" || activeTab === "curtain";

  const hasVisibleDevices =
    (showNormal && normalCount > 0) ||
    (showAc && acCount > 0) ||
    (showCurtain && curtainCount > 0);

  const tabs = [
    { id: "all", label: "All Devices", count: totalCount },
    { id: "normal", label: "Switch Boards", count: normalCount },
    { id: "ac", label: "AC Boards", count: acCount },
    { id: "curtain", label: "Curtain Boards", count: curtainCount },
  ];

  const activeTypeMeta =
    DEVICE_TYPES.find((t) => t.id === deviceType) || DEVICE_TYPES[0];

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-teal-50 p-3 sm:p-4 md:p-6">
      <div className="max-w-7xl mx-auto space-y-4 sm:space-y-6">
        {activeError && (
          <div className="bg-red-50 border border-red-200 p-3 sm:p-4 rounded-xl shadow-sm flex items-center gap-3">
            <AlertCircle size={18} className="text-red-500 shrink-0" />
            <p className="text-red-700 font-medium text-sm flex-1">
              {activeError}
            </p>
            <button
              onClick={dismissError}
              className="text-red-500 hover:text-red-700"
            >
              <X size={16} />
            </button>
          </div>
        )}
        {localSuccess && (
          <div className="bg-emerald-50 border border-emerald-200 p-3 sm:p-4 rounded-xl shadow-sm flex items-center gap-3">
            <CheckCircle2 size={18} className="text-emerald-500 shrink-0" />
            <p className="text-emerald-700 font-medium text-sm flex-1">
              {localSuccess}
            </p>
            <button
              onClick={() => setLocalSuccess(null)}
              className="text-emerald-500 hover:text-emerald-700"
            >
              <X size={16} />
            </button>
          </div>
        )}

        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 sm:gap-4 bg-white border border-slate-200/80 p-5 rounded-2xl shadow-xs">
          <div>
            <h1 className="text-xl font-bold text-slate-900 mb-0.5">
              Devices
            </h1>
            <p className="text-slate-500 text-xs sm:text-sm">
              Create and manage switch boards, AC boards, and curtain boards
            </p>
          </div>
          <button
            onClick={() => openCreateModal()}
            disabled={loading}
            className="w-full sm:w-auto bg-gradient-to-r from-teal-500 to-teal-600 hover:from-teal-600 hover:to-teal-700 text-white px-4 py-2.5 sm:py-3 rounded-xl flex items-center justify-center gap-2 transition-all shadow-lg shadow-teal-500/40 hover:shadow-xl hover:scale-[1.02] disabled:opacity-50 disabled:cursor-not-allowed text-sm font-semibold"
          >
            <Plus size={18} />
            <span>Add New Device</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold flex items-center gap-2 transition-all border ${
                  isActive
                    ? "bg-slate-900 text-white border-slate-900 shadow-sm"
                    : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50 hover:text-slate-900"
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`px-1.5 py-0.5 rounded-md text-[11px] font-bold ${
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

        {loading && totalCount === 0 && (
          <div className="flex justify-center items-center py-12 sm:py-16">
            <div className="animate-spin rounded-full h-10 w-10 sm:h-14 sm:w-14 border-4 border-teal-200 border-t-teal-500"></div>
          </div>
        )}

        {!(loading && totalCount === 0) && (
          <div className="space-y-6">
            {!hasVisibleDevices ? (
              <div className="bg-white rounded-2xl p-8 sm:p-12 text-center shadow-sm border border-slate-200/80">
                <div className="max-w-md mx-auto">
                  <div className="w-16 h-16 bg-gradient-to-br from-teal-100 to-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Cpu size={30} className="text-teal-600" />
                  </div>
                  <h3 className="text-lg sm:text-xl font-bold text-slate-800 mb-2">
                    {activeTab === "all"
                      ? "No devices yet"
                      : activeTab === "normal"
                      ? "No switch boards yet"
                      : activeTab === "ac"
                      ? "No AC boards yet"
                      : "No curtain boards yet"}
                  </h3>
                  <p className="text-slate-500 mb-6 text-sm">
                    Get started by adding a switch board, AC board, or curtain
                    board
                  </p>
                  <div className="flex flex-wrap justify-center gap-2">
                    <button
                      onClick={() => openCreateModal("normal")}
                      className="bg-teal-500 hover:bg-teal-600 text-white px-4 py-2.5 rounded-xl inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold shadow-sm"
                    >
                      <Zap size={16} />
                      Add Switch Board
                    </button>
                    <button
                      onClick={() => openCreateModal("ac")}
                      className="bg-cyan-600 hover:bg-cyan-700 text-white px-4 py-2.5 rounded-xl inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold shadow-sm"
                    >
                      <AirVent size={16} />
                      Add AC Board
                    </button>
                    <button
                      onClick={() => openCreateModal("curtain")}
                      className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2.5 rounded-xl inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold shadow-sm"
                    >
                      <Blinds size={16} />
                      Add Curtain Board
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <>
                {showNormal && normalCount > 0 && (
                  <div className="space-y-3">
                    {activeTab === "all" && (
                      <div className="flex items-center justify-between">
                        <h2 className="text-sm font-bold text-slate-700 uppercase tracking-wider flex items-center gap-2">
                          <Zap size={15} className="text-teal-600" />
                          <span>Switch Boards ({normalCount})</span>
                        </h2>
                      </div>
                    )}
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {boards.map((board) => (
                        <div
                          key={board.id || board.boardId}
                          className="bg-white rounded-xl p-4 shadow-sm hover:shadow-md transition-all duration-200 border border-slate-200/80"
                        >
                          <div className="flex justify-between items-start gap-2 mb-3">
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <h3 className="text-base font-semibold text-slate-800 truncate">
                                  {board.board_name}
                                </h3>
                                <span className="px-1.5 py-0.5 text-[10px] font-bold uppercase bg-teal-50 text-teal-700 border border-teal-200 rounded">
                                  Switch
                                </span>
                              </div>
                              <p className="text-slate-400 mt-0.5 text-xs font-mono">
                                {board.boardId} • {board.devices} Total Devices
                              </p>
                            </div>
                            <div className="flex gap-1 shrink-0">
                              <button
                                onClick={() => handleEditNormal(board)}
                                className="p-1.5 text-teal-600 hover:bg-teal-50 rounded-lg transition-colors"
                                title="Edit Board"
                              >
                                <Edit2 size={16} />
                              </button>
                              <button
                                onClick={() => handleDeleteNormal(board)}
                                className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                title="Delete Board"
                              >
                                <Trash2 size={16} />
                              </button>
                            </div>
                          </div>

                          <div className="grid grid-cols-2 gap-2.5">
                            <div className="bg-gradient-to-br from-blue-50 to-blue-100 px-3 py-2.5 rounded-lg border border-blue-200">
                              <div className="flex items-center gap-1.5 mb-0.5">
                                <Zap size={14} className="text-blue-600" />
                                <p className="text-blue-600 text-xs font-semibold">
                                  Switches
                                </p>
                              </div>
                              <p className="text-lg font-bold text-blue-700">
                                {board.switches}
                              </p>
                            </div>
                            <div className="bg-gradient-to-br from-green-50 to-green-100 px-3 py-2.5 rounded-lg border border-green-200">
                              <div className="flex items-center gap-1.5 mb-0.5">
                                <Wind size={14} className="text-green-600" />
                                <p className="text-green-600 text-xs font-semibold">
                                  Fans
                                </p>
                              </div>
                              <p className="text-lg font-bold text-green-700">
                                {board.fans}
                              </p>
                            </div>
                          </div>

                          {(board.switchKeys?.length > 0 || board.fanKeys?.length > 0) && (
                            <div className="mt-3 flex flex-wrap gap-1.5">
                              {[...(board.switchKeys || []), ...(board.fanKeys || [])].map((key) => {
                                const customName = board.device_names?.[key];
                                const label = customName || key.replace("_", " ");
                                return (
                                  <span
                                    key={key}
                                    title={customName ? `${customName} (${key})` : key}
                                    className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-slate-100 text-slate-700"
                                  >
                                    {label}
                                  </span>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {showAc && acCount > 0 && (
                  <div className="space-y-3">
                    {activeTab === "all" && (
                      <div className="flex items-center justify-between">
                        <h2 className="text-sm font-bold text-slate-700 uppercase tracking-wider flex items-center gap-2">
                          <AirVent size={15} className="text-cyan-600" />
                          <span>AC Boards ({acCount})</span>
                        </h2>
                        <button
                          onClick={() => openCreateModal("ac")}
                          className="text-xs font-semibold text-cyan-600 hover:text-cyan-700 flex items-center gap-1"
                        >
                          <Plus size={14} /> Add AC
                        </button>
                      </div>
                    )}
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {acs.map((ac) => (
                        <div
                          key={ac.id || ac.boardId}
                          className="bg-white rounded-xl p-4 shadow-sm hover:shadow-md transition-all duration-200 border border-slate-200/80"
                        >
                          <div className="flex justify-between items-start gap-2 mb-3">
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <h3 className="text-base font-semibold text-slate-800 truncate">
                                  {ac.board_name}
                                </h3>
                                <span className="px-1.5 py-0.5 text-[10px] font-bold uppercase bg-cyan-50 text-cyan-700 border border-cyan-200 rounded">
                                  AC
                                </span>
                              </div>
                              <p className="text-slate-400 mt-0.5 text-xs font-mono">
                                {ac.boardId} • Power & Temperature
                              </p>
                            </div>
                            <div className="flex gap-1 shrink-0">
                              <button
                                onClick={() => handleEditAc(ac)}
                                className="p-1.5 text-teal-600 hover:bg-teal-50 rounded-lg transition-colors"
                                title="Edit AC Board"
                              >
                                <Edit2 size={16} />
                              </button>
                              <button
                                onClick={() => handleDeleteAc(ac)}
                                className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                title="Delete AC Board"
                              >
                                <Trash2 size={16} />
                              </button>
                            </div>
                          </div>

                          <div className="grid grid-cols-2 gap-2.5">
                            <div className="bg-gradient-to-br from-blue-50 to-blue-100 px-3 py-2.5 rounded-lg border border-blue-200">
                              <div className="flex items-center gap-1.5 mb-0.5">
                                <Power size={14} className="text-blue-600" />
                                <p className="text-blue-600 text-xs font-semibold">
                                  Power
                                </p>
                              </div>
                              <p className="text-lg font-bold text-blue-700">
                                {Number(ac.onoff_Res ?? ac.onoff ?? 0) === 1
                                  ? "ON"
                                  : "OFF"}
                              </p>
                            </div>
                            <div className="bg-gradient-to-br from-cyan-50 to-cyan-100 px-3 py-2.5 rounded-lg border border-cyan-200">
                              <div className="flex items-center gap-1.5 mb-0.5">
                                <Thermometer
                                  size={14}
                                  className="text-cyan-600"
                                />
                                <p className="text-cyan-600 text-xs font-semibold">
                                  Temp
                                </p>
                              </div>
                              <p className="text-lg font-bold text-cyan-700">
                                {ac.temp ?? 24}°C
                              </p>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {showCurtain && curtainCount > 0 && (
                  <div className="space-y-3">
                    {activeTab === "all" && (
                      <div className="flex items-center justify-between">
                        <h2 className="text-sm font-bold text-slate-700 uppercase tracking-wider flex items-center gap-2">
                          <Blinds size={15} className="text-indigo-600" />
                          <span>Curtain Boards ({curtainCount})</span>
                        </h2>
                        <button
                          onClick={() => openCreateModal("curtain")}
                          className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 flex items-center gap-1"
                        >
                          <Plus size={14} /> Add Curtain
                        </button>
                      </div>
                    )}
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {curtains.map((curtain) => {
                        const isOpen =
                          Number(curtain.onoff_Res ?? curtain.onoff ?? 0) === 1;
                        return (
                          <div
                            key={curtain.id || curtain.boardId}
                            className="bg-white rounded-xl p-4 shadow-sm hover:shadow-md transition-all duration-200 border border-slate-200/80"
                          >
                            <div className="flex justify-between items-start gap-2 mb-3">
                              <div className="flex-1 min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <h3 className="text-base font-semibold text-slate-800 truncate">
                                    {curtain.board_name}
                                  </h3>
                                  <span className="px-1.5 py-0.5 text-[10px] font-bold uppercase bg-indigo-50 text-indigo-700 border border-indigo-200 rounded">
                                    Curtain
                                  </span>
                                </div>
                                <p className="text-slate-400 mt-0.5 text-xs font-mono">
                                  {curtain.boardId} • Open / Close
                                </p>
                              </div>
                              <div className="flex gap-1 shrink-0">
                                <button
                                  onClick={() => handleEditCurtain(curtain)}
                                  className="p-1.5 text-teal-600 hover:bg-teal-50 rounded-lg transition-colors"
                                  title="Edit Curtain Board"
                                >
                                  <Edit2 size={16} />
                                </button>
                                <button
                                  onClick={() => handleDeleteCurtain(curtain)}
                                  className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                                  title="Delete Curtain Board"
                                >
                                  <Trash2 size={16} />
                                </button>
                              </div>
                            </div>

                            <div className="bg-gradient-to-br from-indigo-50 to-indigo-100 px-3 py-2.5 rounded-lg border border-indigo-200 flex items-center justify-between">
                              <div className="flex items-center gap-1.5">
                                <Power size={14} className="text-indigo-600" />
                                <p className="text-indigo-600 text-xs font-semibold">
                                  State
                                </p>
                              </div>
                              <p className="text-sm font-bold text-indigo-700">
                                {isOpen ? "OPEN" : "CLOSED"}
                              </p>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        )}

        {showModal && (
          <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-3 sm:p-4 z-50 backdrop-blur-sm">
            <div className="bg-white rounded-2xl w-full max-w-xl max-h-[95vh] overflow-hidden shadow-2xl">
              <div className="bg-gradient-to-r from-slate-700 to-slate-900 text-white px-5 py-4 flex justify-between items-center">
                <h2 className="text-lg sm:text-xl font-bold">
                  {editMode
                    ? `Edit ${activeTypeMeta.label}`
                    : "Add New Device"}
                </h2>
                <button
                  onClick={handleClose}
                  className="hover:bg-white/20 p-1.5 rounded-lg transition-colors"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="p-5 overflow-y-auto max-h-[calc(95vh-170px)] space-y-5">
                {!editMode ? (
                  <div>
                    <label className="block text-slate-700 font-semibold mb-2 text-sm">
                      Board Type <span className="text-red-500">*</span>
                    </label>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                      {DEVICE_TYPES.map((type) => {
                        const Icon = type.icon;
                        const isSelected = deviceType === type.id;
                        return (
                          <button
                            key={type.id}
                            type="button"
                            onClick={() => {
                              setDeviceType(type.id);
                              setErrors({});
                            }}
                            className={`p-3 rounded-xl border-2 text-left transition-all flex flex-col gap-1 ${
                              isSelected
                                ? type.activeClass
                                : "border-slate-200 bg-white text-slate-600 hover:border-slate-300"
                            }`}
                          >
                            <Icon size={18} />
                            <span className="text-xs font-bold">
                              {type.label}
                            </span>
                            <span className="text-[11px] opacity-80">
                              {type.description}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-slate-500 font-medium">
                      Device Type:
                    </span>
                    <span
                      className={`px-2 py-0.5 text-xs font-bold rounded-md border ${activeTypeMeta.badgeClass}`}
                    >
                      {activeTypeMeta.label}
                    </span>
                  </div>
                )}

                <div>
                  <label className="block text-slate-700 font-semibold mb-1.5 text-sm">
                    {activeTypeMeta.label} Name{" "}
                    <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={boardName}
                    onChange={(e) => setBoardName(e.target.value)}
                    placeholder={
                      deviceType === "normal"
                        ? "e.g., Living Room Board"
                        : deviceType === "ac"
                        ? "e.g., Master Bedroom AC"
                        : "e.g., Living Room Curtain"
                    }
                    className={`w-full px-3.5 py-2.5 text-sm border-2 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 transition-all ${
                      errors.boardName ? "border-red-500" : "border-slate-200"
                    }`}
                  />
                  {errors.boardName && (
                    <p className="text-red-500 text-xs mt-1">
                      {errors.boardName}
                    </p>
                  )}
                </div>

                {deviceType === "normal" && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-slate-700 font-semibold mb-1.5 text-sm">
                          Number of Switches{" "}
                          <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="number"
                          min="0"
                          max="10"
                          value={switches}
                          onChange={(e) => setSwitches(e.target.value)}
                          placeholder="4"
                          className={`w-full px-3.5 py-2.5 text-sm border-2 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 transition-all ${
                            errors.switches
                              ? "border-red-500"
                              : "border-slate-200"
                          }`}
                        />
                        {errors.switches && (
                          <p className="text-red-500 text-xs mt-1">
                            {errors.switches}
                          </p>
                        )}
                      </div>

                      <div>
                        <label className="block text-slate-700 font-semibold mb-1.5 text-sm">
                          Number of Fans <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="number"
                          min="0"
                          max="10"
                          value={fans}
                          onChange={(e) => setFans(e.target.value)}
                          placeholder="2"
                          className={`w-full px-3.5 py-2.5 text-sm border-2 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 transition-all ${
                            errors.fans ? "border-red-500" : "border-slate-200"
                          }`}
                        />
                        {errors.fans && (
                          <p className="text-red-500 text-xs mt-1">
                            {errors.fans}
                          </p>
                        )}
                      </div>
                    </div>

                    {(() => {
                      const swCount = Math.min(10, Math.max(0, parseInt(switches, 10) || 0));
                      const fnCount = Math.min(10, Math.max(0, parseInt(fans, 10) || 0));
                      if (swCount === 0 && fnCount === 0) return null;
                      const keys = [
                        ...Array.from({ length: swCount }, (_, i) => `Switch_${i + 1}`),
                        ...Array.from({ length: fnCount }, (_, i) => `Fan_${i + 1}`),
                      ];
                      return (
                        <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2.5">
                          <div className="flex items-center justify-between">
                            <p className="text-xs font-bold text-slate-700">
                              Switch & Fan Names (Optional)
                            </p>
                            <p className="text-[11px] text-slate-400">
                              Hardware IDs stay unchanged
                            </p>
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-48 overflow-y-auto pr-1">
                            {keys.map((key) => {
                              const isFan = key.startsWith("Fan_");
                              return (
                                <div key={key} className="space-y-1">
                                  <label className="text-[11px] font-semibold text-slate-500 flex items-center gap-1">
                                    {isFan ? (
                                      <Wind size={11} className="text-green-600" />
                                    ) : (
                                      <Zap size={11} className="text-blue-600" />
                                    )}
                                    <span>{key.replace("_", " ")}</span>
                                  </label>
                                  <input
                                    type="text"
                                    maxLength={40}
                                    value={deviceNames[key] || ""}
                                    onChange={(e) =>
                                      setDeviceNames((prev) => ({
                                        ...prev,
                                        [key]: e.target.value,
                                      }))
                                    }
                                    placeholder={
                                      isFan ? "e.g., Hall Fan" : "e.g., Ceiling Light"
                                    }
                                    className="w-full px-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
                                  />
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })()}
                  </div>
                )}

                {deviceType === "ac" && (
                  <>
                    <div>
                      <label className="block text-slate-700 font-semibold mb-1.5 text-sm">
                        Default Temperature (°C){" "}
                        <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="number"
                        min="16"
                        max="30"
                        value={defaultTemp}
                        onChange={(e) => setDefaultTemp(e.target.value)}
                        placeholder="24"
                        className={`w-full px-3.5 py-2.5 text-sm border-2 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 transition-all ${
                          errors.defaultTemp
                            ? "border-red-500"
                            : "border-slate-200"
                        }`}
                      />
                      {errors.defaultTemp && (
                        <p className="text-red-500 text-xs mt-1">
                          {errors.defaultTemp}
                        </p>
                      )}
                    </div>
                    <div className="bg-cyan-50 border-l-4 border-cyan-500 p-3 rounded-lg">
                      <p className="text-cyan-800 text-xs leading-relaxed">
                        Creates a standalone <code className="font-mono">Air_N</code>{" "}
                        board supporting <code className="font-mono">onoff</code>{" "}
                        (0/1) and <code className="font-mono">temp</code>{" "}
                        (16–30°C) commands.
                      </p>
                    </div>
                  </>
                )}

                {deviceType === "curtain" && (
                  <div className="bg-indigo-50 border-l-4 border-indigo-500 p-3 rounded-lg">
                    <p className="text-indigo-800 text-xs leading-relaxed">
                      Creates a standalone{" "}
                      <code className="font-mono">Curtain_N</code> board
                      supporting <code className="font-mono">onoff</code> (0 =
                      Close, 1 = Open) commands.
                    </p>
                  </div>
                )}
              </div>

              <div className="bg-slate-50 px-5 py-3.5 flex flex-col-reverse sm:flex-row gap-2 sm:gap-3 sm:justify-end border-t border-slate-200">
                <button
                  type="button"
                  onClick={handleClose}
                  className="w-full sm:w-auto px-5 py-2.5 text-sm border border-slate-300 text-slate-700 rounded-xl hover:bg-slate-100 transition-colors font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={loading}
                  className="w-full sm:w-auto bg-gradient-to-r from-teal-500 to-teal-600 hover:from-teal-600 hover:to-teal-700 text-white px-5 py-2.5 text-sm rounded-xl flex items-center justify-center gap-2 transition-all shadow-md shadow-teal-500/30 font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {loading ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
                      <span>Saving...</span>
                    </>
                  ) : (
                    <>
                      {editMode ? <Edit2 size={16} /> : <Plus size={16} />}
                      <span>
                        {editMode
                          ? `Update ${activeTypeMeta.shortLabel} Board`
                          : `Save ${activeTypeMeta.shortLabel} Board`}
                      </span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default Devices;
