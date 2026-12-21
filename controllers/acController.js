const { db } = require("../services/firebaseAdmin");

/**
 * Create a new AC board (auto-generates Air_1, Air_2, ... under users/<uid>/Air_<n>)
 */
const createAc = async (req, res) => {
  const userId = req.user?.uid;
  const { board_name, default_temp } = req.body;

  if (!userId) {
    return res.status(401).json({ error: "Unauthorized: userId missing" });
  }

  if (!board_name || !board_name.trim()) {
    return res.status(400).json({ error: "AC board name is required" });
  }

  const trimmedName = board_name.trim();
  const initialTemp =
    default_temp !== undefined && Number.isFinite(Number(default_temp))
      ? Math.min(30, Math.max(16, Math.round(Number(default_temp))))
      : 24;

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
    const existingAcKeys = Object.keys(userData).filter((key) =>
      key.startsWith("Air_")
    );

    // Check duplicate AC board name
    for (const key of existingAcKeys) {
      if (
        userData[key]?.board_name &&
        userData[key].board_name.toLowerCase() === trimmedName.toLowerCase()
      ) {
        return res.status(400).json({
          error: "AC board name already exists",
        });
      }
    }

    // Generate next Air_N key safely without colliding after deletions
    const maxNum = existingAcKeys.reduce((max, key) => {
      const n = parseInt(key.replace("Air_", ""), 10);
      return Number.isFinite(n) && n > max ? n : max;
    }, 0);
    const acKey = `Air_${maxNum + 1}`;

    // Structure matching hardware command protocol: {Air_1/onoff,1/0} & {Air_1/temp,<value>}
    const acData = {
      board_name: trimmedName,
      onoff: 0,
      onoff_Res: 0,
      temp: initialTemp,
      temp_Res: initialTemp,
    };

    await db.ref(`users/${userId}/${acKey}`).set(acData);

    return res.status(201).json({
      message: "AC board created successfully",
      boardKey: acKey,
      boardId: acKey,
      board: acData,
    });
  } catch (error) {
    console.error("Error creating AC board:", error);
    return res.status(500).json({
      error: "Internal server error",
      details: error.message,
    });
  }
};

/**
 * Get all AC boards (Air_*) for the authenticated user
 */
const getAcs = async (req, res) => {
  const userId = req.user?.uid;
  if (!userId) return res.status(401).json({ error: "Unauthorized" });

  try {
    const userRef = db.ref(`users/${userId}`);
    const snap = await userRef.once("value");

    if (!snap.exists()) {
      return res.status(200).json({ total: 0, boards: [] });
    }

    const data = snap.val();
    const boards = Object.entries(data)
      .filter(([key]) => key.startsWith("Air_"))
      .map(([boardId, board]) => ({ boardId, ...board }));

    return res.json({ total: boards.length, boards });
  } catch (err) {
    console.error("Error fetching AC boards:", err);
    return res.status(500).json({ error: err.message });
  }
};

/**
 * Get single AC board by ID (Air_N)
 */
const getAcById = async (req, res) => {
  const userId = req.user?.uid;
  const { acId } = req.params;

  if (!userId) return res.status(401).json({ error: "Unauthorized" });
  if (!acId || !acId.startsWith("Air_")) {
    return res.status(400).json({ error: "Invalid AC board ID" });
  }

  try {
    const acRef = db.ref(`users/${userId}/${acId}`);
    const snap = await acRef.once("value");

    if (!snap.exists()) {
      return res.status(404).json({ error: "AC board not found" });
    }

    return res.json({ boardId: acId, ...snap.val() });
  } catch (err) {
    console.error("Error fetching AC board:", err);
    return res.status(500).json({ error: err.message });
  }
};

/**
 * Update an AC board
 */
const updateAc = async (req, res) => {
  const userId = req.user?.uid;
  const { acId } = req.params;
  const { board_name, default_temp } = req.body;

  if (!userId) return res.status(401).json({ error: "Unauthorized" });
  if (!acId || !acId.startsWith("Air_")) {
    return res.status(400).json({ error: "Invalid AC board ID" });
  }
  if (!board_name || !board_name.trim()) {
    return res.status(400).json({ error: "AC board name is required" });
  }

  const trimmedName = board_name.trim();

  try {
    const userRef = db.ref(`users/${userId}`);
    const userSnap = await userRef.once("value");
    const userData = userSnap.val() || {};

    if (!userData[acId]) {
      return res.status(404).json({ error: "AC board not found" });
    }

    // Check duplicate AC board name
    const duplicate = Object.entries(userData).some(([key, b]) => {
      return (
        key.startsWith("Air_") &&
        key !== acId &&
        b?.board_name?.toLowerCase() === trimmedName.toLowerCase()
      );
    });

    if (duplicate) {
      return res.status(400).json({ error: "AC board name already exists" });
    }

    const existing = userData[acId];
    const updatedTemp =
      default_temp !== undefined && Number.isFinite(Number(default_temp))
        ? Math.min(30, Math.max(16, Math.round(Number(default_temp))))
        : existing.temp ?? 24;

    const updated = {
      board_name: trimmedName,
      onoff: existing.onoff ?? 0,
      onoff_Res: existing.onoff_Res ?? 0,
      temp: updatedTemp,
      temp_Res: existing.temp_Res ?? updatedTemp,
    };

    await db.ref(`users/${userId}/${acId}`).set(updated);

    return res.json({ message: "AC board updated", boardId: acId, board: updated });
  } catch (err) {
    console.error("Error updating AC board:", err);
    return res.status(500).json({ error: err.message });
  }
};

/**
 * Delete an AC board and remove linked AC rooms (or unlink from AC rooms)
 */
const deleteAc = async (req, res) => {
  const userId = req.user?.uid;
  const { acId } = req.params;

  if (!userId) return res.status(401).json({ error: "Unauthorized" });
  if (!acId || !acId.startsWith("Air_")) {
    return res.status(400).json({ error: "Invalid AC board ID" });
  }

  try {
    const acRef = db.ref(`users/${userId}/${acId}`);
    const snap = await acRef.once("value");

    if (!snap.exists()) {
      return res.status(404).json({ error: "AC board not found" });
    }

    await acRef.remove();

    // Clean up AC rooms linked to this AC board
    const acRoomsRef = db.ref(`users/${userId}/ac_rooms`);
    const acRoomsSnap = await acRoomsRef.once("value");

    if (acRoomsSnap.exists()) {
      const updates = {};
      const acRooms = acRoomsSnap.val();

      Object.entries(acRooms).forEach(([rid, room]) => {
        const boards = Array.isArray(room.boards) ? room.boards : [];
        const remaining = boards.filter((b) => b.board_id !== acId);
        if (remaining.length === 0) {
          updates[rid] = null;
        } else if (remaining.length !== boards.length) {
          updates[`${rid}/boards`] = remaining;
        }
      });

      if (Object.keys(updates).length) {
        await acRoomsRef.update(updates);
      }
    }

    return res.json({ message: "AC board deleted", boardId: acId });
  } catch (err) {
    console.error("Error deleting AC board:", err);
    return res.status(500).json({ error: err.message });
  }
};

module.exports = {
  createAc,
  getAcs,
  getAcById,
  updateAc,
  deleteAc,
};
