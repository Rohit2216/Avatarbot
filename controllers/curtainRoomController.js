const { db } = require("../services/firebaseAdmin");

/**
 * Create a new Curtain room (stored under users/<uid>/curtain_rooms/<roomId>)
 */
const createCurtainRoom = async (req, res) => {
  const userId = req.user?.uid;
  const { room_name, boards } = req.body;

  if (!userId) return res.status(401).json({ error: "Unauthorized" });
  if (!room_name || !room_name.trim() || !Array.isArray(boards) || !boards.length) {
    return res.status(400).json({ error: "room_name and boards required" });
  }

  try {
    const normalizedBoards = [];

    for (const b of boards) {
      if (!b.board_id || !b.board_id.startsWith("Curtain_")) {
        return res
          .status(400)
          .json({ error: `Invalid Curtain board ID: ${b.board_id}` });
      }

      const boardSnap = await db.ref(`users/${userId}/${b.board_id}`).once("value");
      if (!boardSnap.exists()) {
        return res
          .status(404)
          .json({ error: `Curtain board not found: ${b.board_id}` });
      }

      const boardData = boardSnap.val();
      const requestedDevices =
        Array.isArray(b.devices) && b.devices.length > 0 ? b.devices : ["onoff"];
      const validDevices = requestedDevices.filter((d) =>
        Object.prototype.hasOwnProperty.call(boardData, d)
      );

      if (validDevices.length !== requestedDevices.length) {
        return res
          .status(400)
          .json({ error: `Invalid curtain control in board ${b.board_id}` });
      }

      normalizedBoards.push({
        board_id: b.board_id,
        devices: validDevices,
      });
    }

    const roomRef = db.ref(`users/${userId}/curtain_rooms`).push();
    const roomData = {
      room_name: room_name.trim(),
      boards: normalizedBoards,
      created_at: new Date().toISOString(),
    };

    await roomRef.set(roomData);

    return res.status(201).json({
      message: "Curtain Room created",
      roomId: roomRef.key,
      room: roomData,
    });
  } catch (err) {
    console.error("Error creating Curtain room:", err);
    return res.status(500).json({ error: err.message });
  }
};

/**
 * Get all Curtain rooms for the user
 */
const getCurtainRooms = async (req, res) => {
  const userId = req.user?.uid;
  if (!userId) return res.status(401).json({ error: "Unauthorized" });

  try {
    const roomsSnap = await db.ref(`users/${userId}/curtain_rooms`).once("value");
    if (!roomsSnap.exists()) {
      return res.json({ total_rooms: 0, rooms: [] });
    }

    const rooms = roomsSnap.val();
    const result = [];

    for (const [roomId, room] of Object.entries(rooms)) {
      const boards = Array.isArray(room.boards) ? room.boards : [];
      let totalCurtains = boards.length;
      let activeCurtains = 0;

      for (const b of boards) {
        const boardSnap = await db.ref(`users/${userId}/${b.board_id}`).once("value");
        const board = boardSnap.val() || {};
        if (Number(board.onoff_Res ?? board.onoff ?? 0) === 1) {
          activeCurtains++;
        }
      }

      result.push({
        roomId,
        room_name: room.room_name,
        total_devices: totalCurtains,
        active_devices: activeCurtains,
        created_at: room.created_at || null,
      });
    }

    return res.json({ total_rooms: result.length, rooms: result });
  } catch (err) {
    console.error("Error fetching Curtain rooms:", err);
    return res.status(500).json({ error: err.message });
  }
};

/**
 * Get a single Curtain room by ID
 */
const getCurtainRoomById = async (req, res) => {
  const userId = req.user?.uid;
  const { roomId } = req.params;

  if (!userId) return res.status(401).json({ error: "Unauthorized" });

  try {
    const roomSnap = await db
      .ref(`users/${userId}/curtain_rooms/${roomId}`)
      .once("value");
    if (!roomSnap.exists()) {
      return res.status(404).json({ error: "Curtain Room not found" });
    }

    const room = roomSnap.val();
    const roomBoards = Array.isArray(room.boards) ? room.boards : [];
    const boardsData = [];

    for (const b of roomBoards) {
      const boardSnap = await db.ref(`users/${userId}/${b.board_id}`).once("value");
      const board = boardSnap.val() || {};

      const devices = {};
      (b.devices || ["onoff"]).forEach((d) => {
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
    console.error("Error fetching Curtain room:", err);
    return res.status(500).json({ error: err.message });
  }
};

/**
 * Update a Curtain room
 */
const updateCurtainRoom = async (req, res) => {
  const userId = req.user?.uid;
  const { roomId } = req.params;
  const { room_name, boards } = req.body;

  if (!userId) return res.status(401).json({ error: "Unauthorized" });
  if (!room_name || !room_name.trim() || !Array.isArray(boards) || !boards.length) {
    return res.status(400).json({ error: "room_name and boards required" });
  }

  try {
    const roomRef = db.ref(`users/${userId}/curtain_rooms/${roomId}`);
    const roomSnap = await roomRef.once("value");
    if (!roomSnap.exists()) {
      return res.status(404).json({ error: "Curtain Room not found" });
    }

    const normalizedBoards = [];
    for (const b of boards) {
      const boardSnap = await db.ref(`users/${userId}/${b.board_id}`).once("value");
      if (!boardSnap.exists()) {
        return res
          .status(404)
          .json({ error: `Curtain board not found: ${b.board_id}` });
      }
      const boardData = boardSnap.val();
      const requestedDevices =
        Array.isArray(b.devices) && b.devices.length > 0 ? b.devices : ["onoff"];
      const validDevices = requestedDevices.filter((d) =>
        Object.prototype.hasOwnProperty.call(boardData, d)
      );
      if (validDevices.length !== requestedDevices.length) {
        return res
          .status(400)
          .json({ error: `Invalid curtain control in board ${b.board_id}` });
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
    return res.json({ message: "Curtain Room updated", roomId, room: updated });
  } catch (err) {
    console.error("Error updating Curtain room:", err);
    return res.status(500).json({ error: err.message });
  }
};

/**
 * Delete a Curtain room
 */
const deleteCurtainRoom = async (req, res) => {
  const userId = req.user?.uid;
  const { roomId } = req.params;

  if (!userId) return res.status(401).json({ error: "Unauthorized" });

  try {
    const roomRef = db.ref(`users/${userId}/curtain_rooms/${roomId}`);
    const snap = await roomRef.once("value");

    if (!snap.exists()) {
      return res.status(404).json({ error: "Curtain Room not found" });
    }

    await roomRef.remove();
    return res.json({ message: "Curtain Room deleted", roomId });
  } catch (err) {
    console.error("Error deleting Curtain room:", err);
    return res.status(500).json({ error: err.message });
  }
};

/**
 * Update Curtain state (onoff: 0/1)
 * Matches command: {Curtain_1/onoff,0/1}
 */
const updateCurtainState = async (req, res) => {
  const userId = req.user?.uid;
  const { roomId } = req.params;
  const { board_id, deviceName = "onoff", state } = req.body;

  if (!userId) return res.status(401).json({ error: "Unauthorized" });
  if (!board_id || state === undefined) {
    return res.status(400).json({ error: "board_id and state are required" });
  }

  if (deviceName !== "onoff") {
    return res.status(400).json({
      error: "deviceName for Curtain must be 'onoff'",
    });
  }

  const numericState = Number(state);
  if (![0, 1].includes(numericState)) {
    return res.status(400).json({ error: "onoff state must be 0 or 1" });
  }

  try {
    const roomSnap = await db
      .ref(`users/${userId}/curtain_rooms/${roomId}`)
      .once("value");
    if (!roomSnap.exists()) {
      return res.status(404).json({ error: "Curtain Room not found" });
    }

    const room = roomSnap.val();
    const boards = Array.isArray(room.boards) ? room.boards : [];
    const board = boards.find((b) => b.board_id === board_id);

    if (!board || !(board.devices || ["onoff"]).includes(deviceName)) {
      return res.status(404).json({ error: "Curtain device not found in room" });
    }

    const cmdRef = db.ref(`users/${userId}/${board_id}/${deviceName}`);
    await cmdRef.set(numericState);

    return res.json({
      message: "Curtain command sent",
      board_id,
      deviceName,
      state: numericState,
    });
  } catch (err) {
    console.error("Curtain state update error:", err);
    return res.status(500).json({ error: err.message });
  }
};

module.exports = {
  createCurtainRoom,
  getCurtainRooms,
  getCurtainRoomById,
  updateCurtainRoom,
  deleteCurtainRoom,
  updateCurtainState,
};
