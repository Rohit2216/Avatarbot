const { db } = require("../services/firebaseAdmin");

const sanitizeDeviceNames = (deviceNames, numSwitches, numFans) => {
  if (!deviceNames || typeof deviceNames !== "object") return {};

  const result = {};
  for (let i = 1; i <= numSwitches; i++) {
    const key = `Switch_${i}`;
    const val = typeof deviceNames[key] === "string" ? deviceNames[key].trim() : "";
    if (val) result[key] = val.slice(0, 40);
  }
  for (let i = 1; i <= numFans; i++) {
    const key = `Fan_${i}`;
    const val = typeof deviceNames[key] === "string" ? deviceNames[key].trim() : "";
    if (val) result[key] = val.slice(0, 40);
  }
  return result;
};

const createBoard = async (req, res) => {
  const userId = req.user?.uid;
  const { board_name, num_switches, num_fans, device_names } = req.body;

  if (!userId) {
    return res.status(401).json({ error: "Unauthorized: userId missing" });
  }

  if (!board_name) {
    return res.status(400).json({ error: "Board name is required" });
  }

  if (
    num_switches === undefined ||
    num_fans === undefined ||
    num_switches < 0 ||
    num_switches > 10 ||
    num_fans < 0 ||
    num_fans > 10
  ) {
    return res.status(400).json({
      error: "Switches and fans must be between 0 and 10",
    });
  }

  try {
    const userRef = db.ref(`users/${userId}`);
    const userSnapshot = await userRef.once("value");

    if (!userSnapshot.exists()) {
      await userRef.set({
        uid: userId,
        created_at: new Date().toISOString(),
      });
    }

    const userData = (await userRef.once("value")).val() || {};

    const existingBoards = Object.keys(userData).filter((key) =>
      key.startsWith("BOARD_")
    );

    for (const key of existingBoards) {
      if (
        userData[key]?.board_name &&
        userData[key].board_name.toLowerCase() === board_name.toLowerCase()
      ) {
        return res.status(400).json({
          error: "Board name already exists",
        });
      }
    }

    const boardNumber = existingBoards.length + 1;
    const boardKey = `BOARD_${boardNumber}`;

    const boardData = {
      board_name,
      Load: "@",
    };

    for (let i = 1; i <= num_switches; i++) {
      boardData[`Switch_${i}`] = 0;
      boardData[`Switch_${i}_Res`] = 0;
    }

    for (let i = 1; i <= num_fans; i++) {
      boardData[`Fan_${i}`] = 0;
      boardData[`Fan_${i}_Res`] = 0;
    }

    const cleanNames = sanitizeDeviceNames(device_names, num_switches, num_fans);
    if (Object.keys(cleanNames).length > 0) {
      boardData.device_names = cleanNames;
    }

    await db.ref(`users/${userId}/${boardKey}`).set(boardData);

    return res.status(201).json({
      message: "Board created successfully",
      boardKey,
      board: boardData,
    });
  } catch (error) {
    return res.status(500).json({
      error: "Internal server error",
      details: error.message,
    });
  }
};

const getBoards = async (req, res) => {
  const userId = req.user?.uid;

  if (!userId) return res.status(401).json({ error: "Unauthorized" });

  try {
    const userRef = db.ref(`users/${userId}`);
    const snap = await userRef.once("value");

    if (!snap.exists()) {
      return res.status(200).json({ boards: [] });
    }

    const data = snap.val();

    const boards = Object.entries(data)
      .filter(([key]) => key.startsWith("BOARD_"))
      .map(([boardId, board]) => ({ boardId, ...board }));

    res.json({ total: boards.length, boards });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const getBoardById = async (req, res) => {
  const userId = req.user?.uid;
  const { boardId } = req.params;

  if (!userId) return res.status(401).json({ error: "Unauthorized" });

  try {
    const boardRef = db.ref(`users/${userId}/${boardId}`);
    const snap = await boardRef.once("value");

    if (!snap.exists()) {
      return res.status(404).json({ error: "Board not found" });
    }

    res.json({ boardId, ...snap.val() });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const updateBoard = async (req, res) => {
  const userId = req.user?.uid;
  const { boardId } = req.params;
  const { board_name, num_switches, num_fans, device_names } = req.body;

  if (!userId) return res.status(401).json({ error: "Unauthorized" });

  try {
    const boardRef = db.ref(`users/${userId}/${boardId}`);
    const snap = await boardRef.once("value");

    if (!snap.exists()) return res.status(404).json({ error: "Board not found" });

    const existing = snap.val();

    const updated = {
      board_name,
      Load: existing.Load || "@",
    };

    for (let i = 1; i <= num_switches; i++) {
      updated[`Switch_${i}`] = existing[`Switch_${i}`] ?? 0;
      updated[`Switch_${i}_Res`] = existing[`Switch_${i}_Res`] ?? 0;
    }

    for (let i = 1; i <= num_fans; i++) {
      updated[`Fan_${i}`] = existing[`Fan_${i}`] ?? 0;
      updated[`Fan_${i}_Res`] = existing[`Fan_${i}_Res`] ?? 0;
    }

    const sourceNames =
      device_names !== undefined ? device_names : existing.device_names;
    const cleanNames = sanitizeDeviceNames(sourceNames, num_switches, num_fans);
    if (Object.keys(cleanNames).length > 0) {
      updated.device_names = cleanNames;
    }

    await boardRef.set(updated);

    res.json({ message: "Board updated", boardId, board: updated });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const updateBoardDeviceName = async (req, res) => {
  const userId = req.user?.uid;
  const { boardId } = req.params;
  const { device_key, device_name } = req.body;

  if (!userId) return res.status(401).json({ error: "Unauthorized" });
  if (!boardId || !boardId.startsWith("BOARD_")) {
    return res.status(400).json({ error: "Invalid board ID" });
  }
  if (!device_key || !/^(Switch|Fan)_\d+$/.test(device_key)) {
    return res.status(400).json({ error: "Invalid device key" });
  }

  const trimmedName = typeof device_name === "string" ? device_name.trim().slice(0, 40) : "";

  try {
    const boardRef = db.ref(`users/${userId}/${boardId}`);
    const snap = await boardRef.once("value");
    if (!snap.exists()) {
      return res.status(404).json({ error: "Board not found" });
    }

    const board = snap.val();
    if (!Object.prototype.hasOwnProperty.call(board, device_key)) {
      return res.status(404).json({ error: `Device ${device_key} not found on board` });
    }

    const namesRef = db.ref(`users/${userId}/${boardId}/device_names`);
    await namesRef.update({
      [device_key]: trimmedName || null,
    });

    const updatedNamesSnap = await namesRef.once("value");
    return res.json({
      message: "Device name updated",
      boardId,
      device_key,
      device_name: trimmedName,
      device_names: updatedNamesSnap.val() || {},
    });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

const deleteBoard = async (req, res) => {
  const userId = req.user?.uid;
  const { boardId } = req.params;

  if (!userId) return res.status(401).json({ error: "Unauthorized" });

  try {
    const boardRef = db.ref(`users/${userId}/${boardId}`);
    const snap = await boardRef.once("value");

    if (!snap.exists()) return res.status(404).json({ error: "Board not found" });

    await boardRef.remove();

    const roomsRef = db.ref(`users/${userId}/rooms`);
    const roomsSnap = await roomsRef.once("value");

    if (roomsSnap.exists()) {
      const updates = {};
      const rooms = roomsSnap.val();

      Object.entries(rooms).forEach(([rid, room]) => {
        if (room.board_id === boardId) {
          updates[rid] = null;
        }
      });

      if (Object.keys(updates).length) {
        await roomsRef.update(updates);
      }
    }

    res.json({ message: "Board deleted", boardId });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const updateDeviceState = async (req, res) => {
  const userId = req.user.uid;
  const { boardId } = req.params;
  const { device_type, device_number, state } = req.body;

  if (!device_type || !device_number || state === undefined) {
    return res.status(400).json({
      error: "device_type, device_number, and state are required"
    });
  }

  if (!["Switch", "Fan"].includes(device_type)) {
    return res.status(400).json({
      error: "device_type must be 'Switch' or 'Fan'"
    });
  }

  if (![0, 1].includes(state)) {
    return res.status(400).json({
      error: "state must be 0 or 1"
    });
  }

  try {
    const deviceKey = `${device_type}_${device_number}`;
    const updates = {
      [deviceKey]: state,
      [`${deviceKey}_Res`]: state
    };

    await db.ref(`users/${userId}/${boardId}`).update(updates);

    res.status(200).json({
      message: `${device_type} ${device_number} updated successfully`,
      state
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const toggleDeviceState = async (req, res) => {
  const userId = req.user.uid;
  const { boardId } = req.params;
  const { device_type, device_number } = req.body;

  if (!device_type || !device_number) {
    return res.status(400).json({
      error: "device_type and device_number are required"
    });
  }

  if (!["Switch", "Fan"].includes(device_type)) {
    return res.status(400).json({
      error: "device_type must be 'Switch' or 'Fan'"
    });
  }

  try {
    const deviceKey = `${device_type}_${device_number}`;
    const deviceRef = db.ref(`users/${userId}/${boardId}/${deviceKey}`);

    const snapshot = await deviceRef.once("value");

    if (!snapshot.exists()) {
      return res.status(404).json({
        error: `${device_type} ${device_number} does not exist on this board`
      });
    }

    const currentState = snapshot.val();
    const newState = currentState === 1 ? 0 : 1;

    const updates = {
      [deviceKey]: newState,
      [`${deviceKey}_Res`]: newState,
      last_updated: new Date().toISOString()
    };

    await db.ref(`users/${userId}/${boardId}`).update(updates);

    res.status(200).json({
      message: `${device_type} ${device_number} toggled successfully`,
      boardId,
      device: deviceKey,
      previous_state: currentState,
      new_state: newState,
      timestamp: updates.last_updated
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const getDeviceState = async (req, res) => {
  const userId = req.user.uid;
  const { boardId } = req.params;
  const { device_type, device_number } = req.query;

  if (!device_type || !device_number) {
    return res.status(400).json({
      error: "device_type and device_number are required as query parameters"
    });
  }

  try {
    const deviceKey = `${device_type}_${device_number}`;
    const deviceRef = db.ref(`users/${userId}/${boardId}/${deviceKey}`);

    const snapshot = await deviceRef.once("value");

    if (!snapshot.exists()) {
      return res.status(404).json({
        error: `${device_type} ${device_number} does not exist on this board`
      });
    }

    const state = snapshot.val();
    const resSnapshot = await db.ref(`users/${userId}/${boardId}/${deviceKey}_Res`).once("value");

    res.status(200).json({
      boardId,
      device: deviceKey,
      state,
      response_state: resSnapshot.val(),
      synced: state === resSnapshot.val()
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

module.exports = {
  createBoard,
  getBoards,
  getBoardById,
  updateBoard,
  updateBoardDeviceName,
  updateDeviceState,
  deleteBoard,
  getDeviceState,
  toggleDeviceState
};
