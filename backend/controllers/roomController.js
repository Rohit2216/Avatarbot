const { db } = require("../services/firebaseAdmin");

const createRoom = async (req, res) => {
  const userId = req.user?.uid;
  const { room_name, boards } = req.body;

  if (!userId) return res.status(401).json({ error: "Unauthorized" });
  if (!room_name || !Array.isArray(boards) || !boards.length) {
    return res.status(400).json({ error: "room_name and boards required" });
  }

  try {
    for (const b of boards) {
      const boardSnap = await db.ref(`users/${userId}/${b.board_id}`).once("value");
      if (!boardSnap.exists()) {
        return res.status(404).json({ error: `Board not found: ${b.board_id}` });
      }

      const boardData = boardSnap.val();
      const validDevices = b.devices.filter(d => boardData.hasOwnProperty(d));

      if (validDevices.length !== b.devices.length) {
        return res.status(400).json({ error: `Invalid device in board ${b.board_id}` });
      }
    }

    const roomRef = db.ref(`users/${userId}/rooms`).push();
    const roomData = {
      room_name,
      boards,
      created_at: new Date().toISOString()
    };

    await roomRef.set(roomData);

    res.status(201).json({
      message: "Room created",
      roomId: roomRef.key,
      room: roomData
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const getRooms = async (req, res) => {
  const userId = req.user?.uid;
  if (!userId) return res.status(401).json({ error: "Unauthorized" });

  try {
    const roomsSnap = await db.ref(`users/${userId}/rooms`).once("value");
    if (!roomsSnap.exists()) {
      return res.json({ total_rooms: 0, rooms: [] });
    }

    const rooms = roomsSnap.val();
    const result = [];

    for (const [roomId, room] of Object.entries(rooms)) {
      let totalDevices = 0;
      let activeDevices = 0;
      let switchCount = 0;
      let fanCount = 0;
      let acCount = 0;
      let curtainCount = 0;

      const roomBoards = Array.isArray(room.boards) ? room.boards : [];

      for (const b of roomBoards) {
        const boardSnap = await db.ref(`users/${userId}/${b.board_id}`).once("value");
        const board = boardSnap.val() || {};
        const devicesList = Array.isArray(b.devices) ? b.devices : [];

        if (b.board_id && b.board_id.startsWith("Air_")) {
          totalDevices += 1;
          acCount += 1;
          if (Number(board.onoff ?? board.onoff_Res ?? 0) === 1) activeDevices++;
        } else if (b.board_id && b.board_id.startsWith("Curtain_")) {
          totalDevices += 1;
          curtainCount += 1;
          if (
            boardSnap.exists() &&
            !Object.prototype.hasOwnProperty.call(board, "onoff_Res")
          ) {
            const defaultRes = Number(board.onoff ?? 0);
            await db.ref(`users/${userId}/${b.board_id}`).update({ onoff_Res: defaultRes });
            board.onoff_Res = defaultRes;
          }
          if (Number(board.onoff_Res ?? board.onoff ?? 0) === 1) activeDevices++;
        } else {
          totalDevices += devicesList.length;
          devicesList.forEach(d => {
            if (d.startsWith("Fan_")) fanCount++;
            else switchCount++;
            const val = Number(board[d] ?? board[`${d}_Res`] ?? 0);
            if (d.startsWith("Fan_") ? [1, 2, 3].includes(val) : val === 1) {
              activeDevices++;
            }
          });
        }
      }

      result.push({
        roomId,
        room_name: room.room_name,
        total_devices: totalDevices,
        active_devices: activeDevices,
        board_count: roomBoards.length,
        boards: roomBoards.map(b => ({
          board_id: b.board_id,
          devices: Array.isArray(b.devices) ? b.devices : []
        })),
        device_counts: {
          switches: switchCount,
          fans: fanCount,
          ac: acCount,
          curtain: curtainCount
        },
        created_at: room.created_at || null
      });
    }

    res.json({ total_rooms: result.length, rooms: result });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const getRoomById = async (req, res) => {
  const userId = req.user?.uid;
  const { roomId } = req.params;

  if (!userId) return res.status(401).json({ error: "Unauthorized" });

  try {
    const roomSnap = await db.ref(`users/${userId}/rooms/${roomId}`).once("value");
    if (!roomSnap.exists()) return res.status(404).json({ error: "Room not found" });

    const room = roomSnap.val();
    const boardsData = [];

    for (const b of room.boards) {
      const boardSnap = await db.ref(`users/${userId}/${b.board_id}`).once("value");
      const board = boardSnap.val() || {};

      if (
        b.board_id &&
        b.board_id.startsWith("Curtain_") &&
        boardSnap.exists() &&
        !Object.prototype.hasOwnProperty.call(board, "onoff_Res")
      ) {
        const defaultRes = Number(board.onoff ?? 0);
        await db.ref(`users/${userId}/${b.board_id}`).update({ onoff_Res: defaultRes });
        board.onoff_Res = defaultRes;
      }

      const devices = {};
      b.devices.forEach(d => {
        devices[d] = {
          command: board[d],
          status: board[`${d}_Res`]
        };
      });

      boardsData.push({
        board_id: b.board_id,
        board_name: board.board_name || b.board_id,
        device_names: board.device_names || {},
        devices
      });
    }

    res.json({
      roomId,
      room_name: room.room_name,
      boards: boardsData,
      created_at: room.created_at || null
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const updateRoom = async (req, res) => {
  const userId = req.user?.uid;
  const { roomId } = req.params;
  const { room_name, boards } = req.body;

  if (!userId) return res.status(401).json({ error: "Unauthorized" });

  try {
    const roomRef = db.ref(`users/${userId}/rooms/${roomId}`);
    const roomSnap = await roomRef.once("value");
    if (!roomSnap.exists()) return res.status(404).json({ error: "Room not found" });

    for (const b of boards) {
      const boardSnap = await db.ref(`users/${userId}/${b.board_id}`).once("value");
      if (!boardSnap.exists()) {
        return res.status(404).json({ error: `Board not found: ${b.board_id}` });
      }
    }

    const updated = {
      ...roomSnap.val(),
      room_name,
      boards,
      updated_at: new Date().toISOString()
    };

    await roomRef.set(updated);
    res.json({ message: "Room updated", roomId, room: updated });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const deleteRoom = async (req, res) => {
  const userId = req.user?.uid;
  const { roomId } = req.params;

  if (!userId) return res.status(401).json({ error: "Unauthorized" });

  try {
    const roomRef = db.ref(`users/${userId}/rooms/${roomId}`);
    const snap = await roomRef.once("value");

    if (!snap.exists()) return res.status(404).json({ error: "Room not found" });

    await roomRef.remove();

    res.json({ message: "Room deleted", roomId });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

const updateDeviceStates = async (req, res) => {
  const userId = req.user?.uid;
  const { roomId } = req.params;
  const { board_id, deviceName, state } = req.body;

  if (!userId) return res.status(401).json({ error: "Unauthorized" });

  try {
    const roomSnap = await db.ref(`users/${userId}/rooms/${roomId}`).once("value");
    if (!roomSnap.exists()) return res.status(404).json({ error: "Room not found" });

    const room = roomSnap.val();
    const board = room.boards.find(b => b.board_id === board_id);
    if (!board || !board.devices.includes(deviceName)) {
      return res.status(404).json({ error: "Device not found in room" });
    }

    const cmdRef = db.ref(`users/${userId}/${board_id}/${deviceName}`);
    await cmdRef.set(state);

    return res.json({ message: "Command sent", deviceName, state });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
};

module.exports = {
  createRoom,
  getRooms,
  getRoomById,
  updateRoom,
  deleteRoom,
  updateDeviceStates,
};
