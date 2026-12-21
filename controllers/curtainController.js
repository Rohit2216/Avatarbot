const { db } = require("../services/firebaseAdmin");

/**
 * Create a new Curtain board (auto-generates Curtain_1, Curtain_2, ... under users/<uid>/Curtain_<n>)
 */
const createCurtain = async (req, res) => {
  const userId = req.user?.uid;
  const { board_name } = req.body;

  if (!userId) {
    return res.status(401).json({ error: "Unauthorized: userId missing" });
  }

  if (!board_name || !board_name.trim()) {
    return res.status(400).json({ error: "Curtain board name is required" });
  }

  const trimmedName = board_name.trim();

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
    const existingCurtainKeys = Object.keys(userData).filter((key) =>
      key.startsWith("Curtain_")
    );

    // Check duplicate curtain board name
    for (const key of existingCurtainKeys) {
      if (
        userData[key]?.board_name &&
        userData[key].board_name.toLowerCase() === trimmedName.toLowerCase()
      ) {
        return res.status(400).json({
          error: "Curtain board name already exists",
        });
      }
    }

    // Generate next Curtain_N key safely without colliding after deletions
    const maxNum = existingCurtainKeys.reduce((max, key) => {
      const n = parseInt(key.replace("Curtain_", ""), 10);
      return Number.isFinite(n) && n > max ? n : max;
    }, 0);
    const curtainKey = `Curtain_${maxNum + 1}`;

    // Structure matching hardware command protocol: {Curtain_1/onoff,0/1}
    const curtainData = {
      board_name: trimmedName,
      onoff: 0,
      onoff_Res: 0,
    };

    await db.ref(`users/${userId}/${curtainKey}`).set(curtainData);

    return res.status(201).json({
      message: "Curtain board created successfully",
      boardKey: curtainKey,
      boardId: curtainKey,
      board: curtainData,
    });
  } catch (error) {
    console.error("Error creating curtain board:", error);
    return res.status(500).json({
      error: "Internal server error",
      details: error.message,
    });
  }
};

/**
 * Get all Curtain boards (Curtain_*) for the authenticated user
 */
const getCurtains = async (req, res) => {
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
      .filter(([key]) => key.startsWith("Curtain_"))
      .map(([boardId, board]) => ({ boardId, ...board }));

    return res.json({ total: boards.length, boards });
  } catch (err) {
    console.error("Error fetching curtain boards:", err);
    return res.status(500).json({ error: err.message });
  }
};

/**
 * Get single Curtain board by ID (Curtain_N)
 */
const getCurtainById = async (req, res) => {
  const userId = req.user?.uid;
  const { curtainId } = req.params;

  if (!userId) return res.status(401).json({ error: "Unauthorized" });
  if (!curtainId || !curtainId.startsWith("Curtain_")) {
    return res.status(400).json({ error: "Invalid Curtain board ID" });
  }

  try {
    const curtainRef = db.ref(`users/${userId}/${curtainId}`);
    const snap = await curtainRef.once("value");

    if (!snap.exists()) {
      return res.status(404).json({ error: "Curtain board not found" });
    }

    return res.json({ boardId: curtainId, ...snap.val() });
  } catch (err) {
    console.error("Error fetching curtain board:", err);
    return res.status(500).json({ error: err.message });
  }
};

/**
 * Update a Curtain board
 */
const updateCurtain = async (req, res) => {
  const userId = req.user?.uid;
  const { curtainId } = req.params;
  const { board_name } = req.body;

  if (!userId) return res.status(401).json({ error: "Unauthorized" });
  if (!curtainId || !curtainId.startsWith("Curtain_")) {
    return res.status(400).json({ error: "Invalid Curtain board ID" });
  }
  if (!board_name || !board_name.trim()) {
    return res.status(400).json({ error: "Curtain board name is required" });
  }

  const trimmedName = board_name.trim();

  try {
    const userRef = db.ref(`users/${userId}`);
    const userSnap = await userRef.once("value");
    const userData = userSnap.val() || {};

    if (!userData[curtainId]) {
      return res.status(404).json({ error: "Curtain board not found" });
    }

    const duplicate = Object.entries(userData).some(([key, b]) => {
      return (
        key.startsWith("Curtain_") &&
        key !== curtainId &&
        b?.board_name?.toLowerCase() === trimmedName.toLowerCase()
      );
    });

    if (duplicate) {
      return res.status(400).json({ error: "Curtain board name already exists" });
    }

    const existing = userData[curtainId];
    const updated = {
      board_name: trimmedName,
      onoff: existing.onoff ?? 0,
      onoff_Res: existing.onoff_Res ?? 0,
    };

    await db.ref(`users/${userId}/${curtainId}`).set(updated);

    return res.json({
      message: "Curtain board updated",
      boardId: curtainId,
      board: updated,
    });
  } catch (err) {
    console.error("Error updating curtain board:", err);
    return res.status(500).json({ error: err.message });
  }
};

/**
 * Delete a Curtain board and clean up linked curtain rooms
 */
const deleteCurtain = async (req, res) => {
  const userId = req.user?.uid;
  const { curtainId } = req.params;

  if (!userId) return res.status(401).json({ error: "Unauthorized" });
  if (!curtainId || !curtainId.startsWith("Curtain_")) {
    return res.status(400).json({ error: "Invalid Curtain board ID" });
  }

  try {
    const curtainRef = db.ref(`users/${userId}/${curtainId}`);
    const snap = await curtainRef.once("value");

    if (!snap.exists()) {
      return res.status(404).json({ error: "Curtain board not found" });
    }

    await curtainRef.remove();

    // Clean up curtain rooms linked to this curtain board
    const curtainRoomsRef = db.ref(`users/${userId}/curtain_rooms`);
    const curtainRoomsSnap = await curtainRoomsRef.once("value");

    if (curtainRoomsSnap.exists()) {
      const updates = {};
      const curtainRooms = curtainRoomsSnap.val();

      Object.entries(curtainRooms).forEach(([rid, room]) => {
        const boards = Array.isArray(room.boards) ? room.boards : [];
        const remaining = boards.filter((b) => b.board_id !== curtainId);
        if (remaining.length === 0) {
          updates[rid] = null;
        } else if (remaining.length !== boards.length) {
          updates[`${rid}/boards`] = remaining;
        }
      });

      if (Object.keys(updates).length) {
        await curtainRoomsRef.update(updates);
      }
    }

    return res.json({ message: "Curtain board deleted", boardId: curtainId });
  } catch (err) {
    console.error("Error deleting curtain board:", err);
    return res.status(500).json({ error: err.message });
  }
};

module.exports = {
  createCurtain,
  getCurtains,
  getCurtainById,
  updateCurtain,
  deleteCurtain,
};
