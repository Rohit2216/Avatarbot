const { db } = require("../services/firebaseAdmin");

/**
 * Create a new AC room (stored under users/<uid>/ac_rooms/<roomId>)
 */
const createAcRoom = async (req, res) => {
  const userId = req.user?.uid;
  const { room_name, boards } = req.body;

  if (!userId) return res.status(401).json({ error: "Unauthorized" });
  if (!room_name || !room_name.trim() || !Array.isArray(boards) || !boards.length) {
    return res.status(400).json({ error: "room_name and boards required" });
  }

  try {
    const normalizedBoards = [];

    for (const b of boards) {
      if (!b.board_id || !b.board_id.startsWith("Air_")) {
        return res.status(400).json({ error: `Invalid AC board ID: ${b.board_id}` });
      }

      const boardSnap = await db.ref(`users/${userId}/${b.board_id}`).once("value");
      if (!boardSnap.exists()) {
        return res.status(404).json({ error: `AC board not found: ${b.board_id}` });
      }

      const boardData = boardSnap.val();
      const requestedDevices =
        Array.isArray(b.devices) && b.devices.length > 0
          ? b.devices
          : ["onoff", "temp"];
      const validDevices = requestedDevices.filter((d) =>
        Object.prototype.hasOwnProperty.call(boardData, d)
      );

      if (validDevices.length !== requestedDevices.length) {
        return res
          .status(400)
          .json({ error: `Invalid AC control in board ${b.board_id}` });
      }

      normalizedBoards.push({
        board_id: b.board_id,
        devices: validDevices,
      });
    }

    const roomRef = db.ref(`users/${userId}/ac_rooms`).push();
    const roomData = {
      room_name: room_name.trim(),
      boards: normalizedBoards,
      created_at: new Date().toISOString(),
    };

    await roomRef.set(roomData);

    return res.status(201).json({
      message: "AC Room created",
      roomId: roomRef.key,
      room: roomData,
    });
  } catch (err) {
    console.error("Error creating AC room:", err);
    return res.status(500).json({ error: err.message });
  }
};

/**
 * Get all AC rooms for the user
 */
const getAcRooms = async (req, res) => {
  const userId = req.user?.uid;
  if (!userId) return res.status(401).json({ error: "Unauthorized" });

  try {
    const roomsSnap = await db.ref(`users/${userId}/ac_rooms`).once("value");
    if (!roomsSnap.exists()) {
      return res.json({ total_rooms: 0, rooms: [] });
    }

    const rooms = roomsSnap.val();
    const result = [];

    for (const [roomId, room] of Object.entries(rooms)) {
      const boards = Array.isArray(room.boards) ? room.boards : [];
      let totalAcs = boards.length;
      let activeAcs = 0;

      for (const b of boards) {
        const boardSnap = await db.ref(`users/${userId}/${b.board_id}`).once("value");
        const board = boardSnap.val() || {};
        if (Number(board.onoff_Res ?? board.onoff ?? 0) === 1) {
          activeAcs++;
        }
      }

      result.push({
        roomId,
        room_name: room.room_name,
        total_devices: totalAcs,
        active_devices: activeAcs,
        created_at: room.created_at || null,
      });
    }

    return res.json({ total_rooms: result.length, rooms: result });
  } catch (err) {
    console.error("Error fetching AC rooms:", err);
    return res.status(500).json({ error: err.message });
  }
};

/**
 * Get a single AC room by ID
 */
const getAcRoomById = async (req, res) => {
  const userId = req.user?.uid;
  const { roomId } = req.params;

  if (!userId) return res.status(401).json({ error: "Unauthorized" });

  try {
    const roomSnap = await db.ref(`users/${userId}/ac_rooms/${roomId}`).once("value");
    if (!roomSnap.exists()) {
      return res.status(404).json({ error: "AC Room not found" });
    }

    const room = roomSnap.val();
    const roomBoards = Array.isArray(room.boards) ? room.boards : [];
    const boardsData = [];

    for (const b of roomBoards) {
      const boardSnap = await db.ref(`users/${userId}/${b.board_id}`).once("value");
      const board = boardSnap.val() || {};

      const devices = {};
      (b.devices || ["onoff", "temp"]).forEach((d) => {
        devices[d] = {
          command: board[d],
          status: board[`${d}_Res`],
        };
      });

      boardsData.push({
        board_id: b.board_id,
        board_name: board.board_name || b.board_id,
        devices,
      });
    }

    return res.json({
      roomId,
      room_name: room.room_name,
      boards: boardsData,
      created_at: room.created_at || null,
    });
  } catch (err) {
    console.error("Error fetching AC room:", err);
    return res.status(500).json({ error: err.message });
  }
};

/**
 * Update an AC room
 */
const updateAcRoom = async (req, res) => {
  const userId = req.user?.uid;
  const { roomId } = req.params;
  const { room_name, boards } = req.body;

  if (!userId) return res.status(401).json({ error: "Unauthorized" });
  if (!room_name || !room_name.trim() || !Array.isArray(boards) || !boards.length) {
    return res.status(400).json({ error: "room_name and boards required" });
  }

  try {
    const roomRef = db.ref(`users/${userId}/ac_rooms/${roomId}`);
    const roomSnap = await roomRef.once("value");
    if (!roomSnap.exists()) {
      return res.status(404).json({ error: "AC Room not found" });
    }

    const normalizedBoards = [];
    for (const b of boards) {
      const boardSnap = await db.ref(`users/${userId}/${b.board_id}`).once("value");
      if (!boardSnap.exists()) {
        return res.status(404).json({ error: `AC board not found: ${b.board_id}` });
      }
      const boardData = boardSnap.val();
      const requestedDevices =
        Array.isArray(b.devices) && b.devices.length > 0
          ? b.devices
          : ["onoff", "temp"];
      const validDevices = requestedDevices.filter((d) =>
        Object.prototype.hasOwnProperty.call(boardData, d)
      );
      if (validDevices.length !== requestedDevices.length) {
        return res
          .status(400)
          .json({ error: `Invalid AC control in board ${b.board_id}` });
      }
      normalizedBoards.push({
        board_id: b.board_id,
        devices: validDevices,
      });
    }

    const updated = {
      ...roomSnap.val(),
      room_name: room_name.trim(),
      boards: normalizedBoards,
      updated_at: new Date().toISOString(),
    };

    await roomRef.set(updated);
    return res.json({ message: "AC Room updated", roomId, room: updated });
  } catch (err) {
    console.error("Error updating AC room:", err);
    return res.status(500).json({ error: err.message });
  }
};

/**
 * Delete an AC room
 */
const deleteAcRoom = async (req, res) => {
  const userId = req.user?.uid;
  const { roomId } = req.params;

  if (!userId) return res.status(401).json({ error: "Unauthorized" });

  try {
    const roomRef = db.ref(`users/${userId}/ac_rooms/${roomId}`);
    const snap = await roomRef.once("value");

    if (!snap.exists()) {
      return res.status(404).json({ error: "AC Room not found" });
    }

    await roomRef.remove();
    return res.json({ message: "AC Room deleted", roomId });
  } catch (err) {
    console.error("Error deleting AC room:", err);
    return res.status(500).json({ error: err.message });
  }
};

/**
 * Update AC device state (onoff: 0/1 or temp: <value>)
 * Matches commands: {Air_1/onoff,1/0} and {Air_1/temp,<value>}
 */
const updateAcState = async (req, res) => {
  const userId = req.user?.uid;
  const { roomId } = req.params;
  const { board_id, deviceName, state } = req.body;

  if (!userId) return res.status(401).json({ error: "Unauthorized" });
  if (!board_id || !deviceName || state === undefined) {
    return res
      .status(400)
      .json({ error: "board_id, deviceName, and state are required" });
  }

  if (!["onoff", "temp"].includes(deviceName)) {
    return res.status(400).json({
      error: "deviceName for AC must be 'onoff' or 'temp'",
    });
  }

  const numericState = Number(state);

  if (deviceName === "onoff" && ![0, 1].includes(numericState)) {
    return res.status(400).json({ error: "onoff state must be 0 or 1" });
  }

  if (
    deviceName === "temp" &&
    (!Number.isInteger(numericState) || numericState < 10 || numericState > 35)
  ) {
    return res
      .status(400)
      .json({ error: "temp must be an integer between 10 and 35" });
  }

  try {
    const roomSnap = await db.ref(`users/${userId}/ac_rooms/${roomId}`).once("value");
    if (!roomSnap.exists()) {
      return res.status(404).json({ error: "AC Room not found" });
    }

    const room = roomSnap.val();
    const boards = Array.isArray(room.boards) ? room.boards : [];
    const board = boards.find((b) => b.board_id === board_id);

    if (!board || !(board.devices || ["onoff", "temp"]).includes(deviceName)) {
      return res.status(404).json({ error: "AC device not found in room" });
    }

    const cmdRef = db.ref(`users/${userId}/${board_id}/${deviceName}`);
    await cmdRef.set(numericState);

    return res.json({
      message: "AC command sent",
      board_id,
      deviceName,
      state: numericState,
    });
  } catch (err) {
    console.error("AC state update error:", err);
    return res.status(500).json({ error: err.message });
  }
};

module.exports = {
  createAcRoom,
  getAcRooms,
  getAcRoomById,
  updateAcRoom,
  deleteAcRoom,
  updateAcState,
};
