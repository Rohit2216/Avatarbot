import React, { useState, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Edit2, Trash2, Plus, X, AirVent, Thermometer, Power } from "lucide-react";
import {
  fetchAcs,
  createAc,
  updateAc,
  deleteAc,
  clearError,
  clearSuccess,
} from "../components/redux/slices/acSlice";

const AcBoards = () => {
  const dispatch = useDispatch();
  const { acs, loading, error, success } = useSelector((state) => state.acs);

  const [showModal, setShowModal] = useState(false);
  const [editMode, setEditMode] = useState(false);
  const [currentAcId, setCurrentAcId] = useState(null);
  const [boardName, setBoardName] = useState("");
  const [defaultTemp, setDefaultTemp] = useState("24");
  const [errors, setErrors] = useState({});

  useEffect(() => {
    dispatch(fetchAcs());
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

  const validateForm = () => {
    const newErrors = {};
    if (!boardName.trim()) newErrors.boardName = "AC board name is required";
    const parsedTemp = Number(defaultTemp);
    if (!Number.isInteger(parsedTemp) || parsedTemp < 16 || parsedTemp > 30) {
      newErrors.defaultTemp = "Default temperature must be between 16 and 30°C";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSave = async () => {
    if (!validateForm()) return;

    const acData = {
      name: boardName.trim(),
      defaultTemp: parseInt(defaultTemp, 10),
    };

    try {
      if (editMode) {
        await dispatch(updateAc({ id: currentAcId, data: acData })).unwrap();
      } else {
        await dispatch(createAc(acData)).unwrap();
      }
      handleClose();
    } catch (err) {
      console.error("Failed to save AC board:", err);
    }
  };

  const handleClose = () => {
    setShowModal(false);
    setEditMode(false);
    setCurrentAcId(null);
    setBoardName("");
    setDefaultTemp("24");
    setErrors({});
  };

  const handleEdit = (ac) => {
    setEditMode(true);
    setCurrentAcId(ac.id);
    setBoardName(ac.board_name);
    setDefaultTemp(String(ac.temp ?? 24));
    setShowModal(true);
  };

  const handleDelete = async (ac) => {
    if (window.confirm(`Are you sure you want to delete "${ac.board_name}"?`)) {
      try {
        await dispatch(deleteAc(ac.id)).unwrap();
      } catch (err) {
        console.error("Failed to delete AC board:", err);
      }
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-teal-50 p-3 sm:p-4">
      <div className="max-w-7xl mx-auto space-y-4 sm:space-y-6">
        {error && (
          <div className="bg-red-50 border-l-4 border-red-500 p-3 sm:p-4 rounded-lg shadow-sm">
            <p className="text-red-700 font-medium text-sm sm:text-base">{error}</p>
          </div>
        )}
        {success && (
          <div className="bg-green-50 border-l-4 border-green-500 p-3 sm:p-4 rounded-lg shadow-sm">
            <p className="text-green-700 font-medium text-sm sm:text-base">
              AC board saved successfully!
            </p>
          </div>
        )}

        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 sm:gap-4">
          <div className="w-full sm:w-auto">
            <h1 className="text-lg font-bold text-teal-600 mb-0.5">
              AC Board Management
            </h1>
            <p className="text-slate-600 text-sm">
              Configure and manage standalone AC remote boards
            </p>
          </div>
          <button
            onClick={() => setShowModal(true)}
            disabled={loading}
            className="w-full sm:w-auto bg-gradient-to-r from-teal-500 to-teal-600 hover:from-teal-600 hover:to-teal-700 text-white px-4 py-2.5 sm:py-3 rounded-xl flex items-center justify-center gap-2 transition-all shadow-lg shadow-teal-500/50 hover:shadow-xl hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed text-sm sm:text-base font-semibold"
          >
            <Plus size={18} className="sm:w-5 sm:h-5" />
            <span>Add New AC Board</span>
          </button>
        </div>

        {/* Loading State */}
        {loading && (
          <div className="flex justify-center items-center py-12 sm:py-16">
            <div className="animate-spin rounded-full h-10 w-10 sm:h-16 sm:w-16 border-4 border-teal-200 border-t-teal-500"></div>
          </div>
        )}

        {/* AC Boards List */}
        {!loading && (
          <div className="space-y-4 sm:space-y-6">
            {acs?.length === 0 ? (
              <div className="bg-white rounded-2xl p-8 sm:p-12 text-center shadow-lg">
                <div className="max-w-md mx-auto">
                  <div className="w-16 h-16 sm:w-20 sm:h-20 bg-gradient-to-br from-teal-100 to-blue-100 rounded-full flex items-center justify-center mx-auto mb-4 sm:mb-6">
                    <AirVent size={32} className="sm:w-10 sm:h-10 text-teal-600" />
                  </div>
                  <h3 className="text-xl sm:text-2xl font-bold text-slate-800 mb-2">
                    No AC boards yet
                  </h3>
                  <p className="text-slate-600 mb-6 text-sm sm:text-base">
                    Get started by adding your first AC remote board
                  </p>
                  <button
                    onClick={() => setShowModal(true)}
                    className="bg-teal-500 hover:bg-teal-600 text-white px-6 py-3 rounded-xl inline-flex items-center gap-2 transition-all hover:scale-105 shadow-lg text-sm sm:text-base font-semibold"
                  >
                    <Plus size={20} />
                    Create AC Board
                  </button>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {acs?.map((ac) => (
                  <div
                    key={ac.id}
                    className="bg-white rounded-xl p-4 shadow-sm hover:shadow-md transition-all duration-200 border border-slate-100"
                  >
                    <div className="flex justify-between items-start gap-2 mb-3">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <h2 className="text-base font-semibold text-slate-800 truncate">
                            {ac.board_name}
                          </h2>
                          <span className="px-1.5 py-0.5 text-[11px] font-mono font-semibold bg-cyan-50 text-cyan-700 border border-cyan-200 rounded">
                            {ac.boardId}
                          </span>
                        </div>
                        <p className="text-slate-500 mt-0.5 text-xs">
                          Power & Temperature
                        </p>
                      </div>
                      <div className="flex gap-1 shrink-0">
                        <button
                          onClick={() => handleEdit(ac)}
                          className="p-1.5 text-teal-600 hover:bg-teal-50 rounded-lg transition-colors"
                          title="Edit AC Board"
                        >
                          <Edit2 size={16} />
                        </button>
                        <button
                          onClick={() => handleDelete(ac)}
                          className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                          title="Delete AC Board"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>

                    {/* AC Status Cards */}
                    <div className="grid grid-cols-2 gap-2.5">
                      <div className="bg-gradient-to-br from-blue-50 to-blue-100 px-3 py-2.5 rounded-lg border border-blue-200">
                        <div className="flex items-center gap-1.5 mb-0.5">
                          <Power size={14} className="text-blue-600" />
                          <p className="text-blue-600 text-xs font-semibold">
                            Power
                          </p>
                        </div>
                        <p className="text-lg font-bold text-blue-700">
                          {Number(ac.onoff_Res ?? ac.onoff ?? 0) === 1 ? "ON" : "OFF"}
                        </p>
                      </div>
                      <div className="bg-gradient-to-br from-cyan-50 to-cyan-100 px-3 py-2.5 rounded-lg border border-cyan-200">
                        <div className="flex items-center gap-1.5 mb-0.5">
                          <Thermometer size={14} className="text-cyan-600" />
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
            )}
          </div>
        )}

        {/* Add/Edit AC Board Modal */}
        {showModal && (
          <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-3 sm:p-4 z-50 backdrop-blur-sm">
            <div className="bg-white rounded-xl w-full max-w-xl max-h-[95vh] overflow-hidden shadow-2xl">
              <div className="bg-gradient-to-r from-slate-700 to-slate-900 text-white px-4 sm:px-6 py-4 sm:py-5 flex justify-between items-center">
                <h2 className="text-xl sm:text-2xl font-bold">
                  {editMode ? "Edit AC Board" : "Add New AC Board"}
                </h2>
                <button
                  onClick={handleClose}
                  className="hover:bg-white/20 p-1.5 sm:p-2 rounded-lg transition-colors"
                >
                  <X size={20} className="sm:w-6 sm:h-6" />
                </button>
              </div>

              <div className="p-4 sm:p-6 space-y-4 sm:space-y-5">
                <div>
                  <label className="block text-slate-700 font-semibold mb-2 text-sm sm:text-base">
                    AC Board Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={boardName}
                    onChange={(e) => setBoardName(e.target.value)}
                    placeholder="e.g., Master Bedroom AC"
                    className={`w-full px-3 sm:px-4 py-2.5 sm:py-3 text-sm sm:text-base border-2 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 transition-all ${
                      errors.boardName ? "border-red-500" : "border-slate-200"
                    }`}
                  />
                  {errors.boardName && (
                    <p className="text-red-500 text-xs sm:text-sm mt-1">
                      {errors.boardName}
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-slate-700 font-semibold mb-2 text-sm sm:text-base">
                    Default Temperature (°C) <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="number"
                    min="16"
                    max="30"
                    value={defaultTemp}
                    onChange={(e) => setDefaultTemp(e.target.value)}
                    placeholder="24"
                    className={`w-full px-3 sm:px-4 py-2.5 sm:py-3 text-sm sm:text-base border-2 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-500 transition-all ${
                      errors.defaultTemp ? "border-red-500" : "border-slate-200"
                    }`}
                  />
                  {errors.defaultTemp && (
                    <p className="text-red-500 text-xs sm:text-sm mt-1">
                      {errors.defaultTemp}
                    </p>
                  )}
                </div>

                <div className="bg-blue-50 border-l-4 border-blue-500 p-3 sm:p-4 rounded-lg">
                  <p className="text-blue-700 text-xs sm:text-sm leading-relaxed">
                    <strong className="font-semibold">Note:</strong> Each AC board maps to a standalone{" "}
                    <code className="font-mono">Air_N</code> controller supporting{" "}
                    <code className="font-mono">onoff</code> (0/1) and{" "}
                    <code className="font-mono">temp</code> (16–30°C) commands.
                  </p>
                </div>
              </div>

              <div className="bg-slate-50 px-4 sm:px-6 py-3 sm:py-4 flex flex-col-reverse sm:flex-row gap-2 sm:gap-3 sm:justify-end border-t-2 border-slate-200">
                <button
                  type="button"
                  onClick={handleClose}
                  className="w-full sm:w-auto px-4 sm:px-6 py-2.5 sm:py-3 text-sm sm:text-base border-2 border-slate-300 text-slate-700 rounded-xl hover:bg-slate-100 transition-colors font-semibold"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleSave}
                  disabled={loading}
                  className="w-full sm:w-auto bg-gradient-to-r from-teal-500 to-teal-600 hover:from-teal-600 hover:to-teal-700 text-white px-4 sm:px-6 py-2.5 sm:py-3 text-sm sm:text-base rounded-xl flex items-center justify-center gap-2 transition-all shadow-lg shadow-teal-500/30 font-semibold hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {loading ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 sm:h-5 sm:w-5 border-2 border-white border-t-transparent"></div>
                      <span>Saving...</span>
                    </>
                  ) : (
                    <>
                      {editMode ? <Edit2 size={18} /> : <Plus size={18} />}
                      {editMode ? "Update AC Board" : "Save AC Board"}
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

export default AcBoards;
