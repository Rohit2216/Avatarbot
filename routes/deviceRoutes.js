const express = require("express");
const router = express.Router();
const { toggleDevice } = require("../controllers/deviceController");
const { createRoom, getRooms, updateRoom, deleteRoom, getRoom, updateDeviceStates, getRoomById } = require("../controllers/roomController");
const { loginUser, registerUser, logoutUser } = require("../controllers/authController");
const verifyToken = require("../middlewares/auth");
const { addSwitch, updateSwitch, deleteSwitch, updateSwitchName, getSwitches, updateSwitchState } = require("../controllers/switchController");
const {deleteBoard, createBoard, updateBoard, updateDeviceState, getBoards, getBoard, getBoardById } = require("../controllers/boardController");
const { createAc, getAcs, getAcById, updateAc, deleteAc } = require("../controllers/acController");
const { createAcRoom, getAcRooms, getAcRoomById, updateAcRoom, deleteAcRoom, updateAcState } = require("../controllers/acRoomController");
const { createCurtain, getCurtains, getCurtainById, updateCurtain, deleteCurtain } = require("../controllers/curtainController");
const { createCurtainRoom, getCurtainRooms, getCurtainRoomById, updateCurtainRoom, deleteCurtainRoom, updateCurtainState } = require("../controllers/curtainRoomController");

router.post("/toggle", toggleDevice);
// router.post("/create",verifyToken, createRoom);

// Authentication Routes
router.post("/register", registerUser);
router.post("/signup", registerUser);
router.post("/login", loginUser);
router.post("/logout", logoutUser);

router.post("/create-room", verifyToken, createRoom);
router.get("/get-rooms", verifyToken, getRooms);
router.put("/update-room/:roomId", verifyToken, updateRoom);
router.delete("/delete-room/:roomId", verifyToken, deleteRoom);
router.get("/get-room-by-id/:roomId", verifyToken, getRoomById);
router.post("/update-device-state/:roomId", verifyToken, updateDeviceStates);


router.post("/add-switches/:roomId", verifyToken, addSwitch);
router.get("/get-switch/:roomId",verifyToken, getSwitches);
router.put("/update-switch-name/:roomId/:switchId", verifyToken, updateSwitchName);
router.put("/update-switch-state/:roomId/:switchId", verifyToken, updateSwitchState);
router.delete("/delete-switch/:roomId/:switchId", verifyToken, deleteSwitch);


router.post("/add-board", verifyToken, createBoard);
router.put("/update-board/:boardId", verifyToken, updateBoard);
router.get("/get-board", verifyToken, getBoards);
router.get("/get-board-by-id/:boardId", verifyToken, getBoardById);
router.delete("/delete-board/:boardId", verifyToken, deleteBoard);
// router.put("/update-device-state/:boardId/:deviceId", verifyToken, updateDeviceState);

// AC Board Routes
router.post("/add-ac", verifyToken, createAc);
router.get("/get-ac", verifyToken, getAcs);
router.get("/get-ac-by-id/:acId", verifyToken, getAcById);
router.put("/update-ac/:acId", verifyToken, updateAc);
router.delete("/delete-ac/:acId", verifyToken, deleteAc);

// AC Room Routes
router.post("/create-ac-room", verifyToken, createAcRoom);
router.get("/get-ac-rooms", verifyToken, getAcRooms);
router.get("/get-ac-room-by-id/:roomId", verifyToken, getAcRoomById);
router.put("/update-ac-room/:roomId", verifyToken, updateAcRoom);
router.delete("/delete-ac-room/:roomId", verifyToken, deleteAcRoom);
router.post("/update-ac-state/:roomId", verifyToken, updateAcState);

// Curtain Board Routes
router.post("/add-curtain", verifyToken, createCurtain);
router.get("/get-curtain", verifyToken, getCurtains);
router.get("/get-curtain-by-id/:curtainId", verifyToken, getCurtainById);
router.put("/update-curtain/:curtainId", verifyToken, updateCurtain);
router.delete("/delete-curtain/:curtainId", verifyToken, deleteCurtain);

// Curtain Room Routes
router.post("/create-curtain-room", verifyToken, createCurtainRoom);
router.get("/get-curtain-rooms", verifyToken, getCurtainRooms);
router.get("/get-curtain-room-by-id/:roomId", verifyToken, getCurtainRoomById);
router.put("/update-curtain-room/:roomId", verifyToken, updateCurtainRoom);
router.delete("/delete-curtain-room/:roomId", verifyToken, deleteCurtainRoom);
router.post("/update-curtain-state/:roomId", verifyToken, updateCurtainState);

module.exports = router;
