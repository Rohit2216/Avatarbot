// import axios from 'axios'

// const api = axios.create({
//     baseURL: import.meta.env.VITE_BACKEND_URL,
//     headers:{
//         'Content-Type':'application/json'
//     }
// })

// const getToken = () => localStorage.getItem("token")

// api.interceptors.request.use(
//     (config)=>{
//         const token = getToken()

//         if(token){
//             config.headers.Authorization = `Bearer ${token}`;
//         }
//         return config
//     },
//     (error)=>Promise.reject(error)
// )

// api.interceptors.response.use(
//     (response)=> response,
//     (error)=>{
//         if(error.respionse?.status === 401){
//             console.error("Unauthorized! Redirecting to login...")
//             localStorage.removeItem('token')
//             localStorage.removeItem('isAuthenticated');
//             localStorage.removeItem('user');
//             window.location.href='/#/signin';
//         }
//         return Promise.reject(error.response?.data || error.message);
//     }
// )

// const authApi = {
//     login : (credential) => api.post(`/login`,credential),
//     logout:()=>api.post('/logout')
// }

// const boardApi = {
//     getBoardById:(id)=>api.get(`/get-board-by-id/${id}`),
//     createBoard:(data)=>api.post(`/add-board`,data),
//     updateBoardById:(id)=>api.put(`/update-board/${id}`)
// }

// const roomApi = {
//     getRooms: () => api.get('/get-rooms'),
//     getRoomById: (id) => api.get(`/get-room-by-id/${id}`),
//     createRoom: (data) => api.post('/devices/create-room', data),
//     updateRoom: (id, data) => api.put(`/update-room/${id}`, data),
//     deleteRoom: (id) => api.delete(`/delete-room/${id}`)
// }
// export {authApi,boardApi, roomApi}


import axios from 'axios'

const api = axios.create({
    baseURL: import.meta.env.VITE_BACKEND_URL,
    headers:{
        'Content-Type':'application/json'
    }
})

const getToken = () => localStorage.getItem("token")

api.interceptors.request.use(
    (config)=>{
        const token = getToken()

        if(token){
            config.headers.Authorization = `Bearer ${token}`;
        }
        return config
    },
    (error)=>Promise.reject(error)
)

api.interceptors.response.use(
    (response)=> response,
    (error)=>{
        if(error.response?.status === 401){
            console.error("Unauthorized! Redirecting to login...")
            localStorage.removeItem('token')
            localStorage.removeItem('isAuthenticated');
            localStorage.removeItem('user');
            window.location.href='/#/signin';
        }
        return Promise.reject(error.response?.data || error.message);
    }
)

const authApi = {
    register: (userData) => api.post('/register', userData),
    signup: (userData) => api.post('/register', userData),
    login: (credential) => api.post('/login', credential),
    logout: () => api.post('/logout')
}

const boardApi = {
    getBoards: () => api.get(`/get-board`),
    getBoardById:(id)=>api.get(`/get-board-by-id/${id}`),
    createBoard:(data)=>api.post(`/add-board`, {
        board_name: data.name,
        num_switches: data.switches,
        num_fans: data.fans
    }),
    updateBoardById:(id, data)=>api.put(`/update-board/${id}`, {
        board_name: data.name,
        num_switches: data.switches,
        num_fans: data.fans
    }),
    deleteBoard: (id) => api.delete(`/delete-board/${id}`)
}

// const roomApi = {
//     getRooms: () => api.get('/get-rooms'),
//     getRoomById: (id) => api.get(`/get-room-by-id/${id}`),
//     createRoom: (data) => api.post('/create-room', data),
//     updateRoom: (id, data) => api.put(`/update-room/${id}`, data),
//     deleteRoom: (id) => api.delete(`/delete-room/${id}`),
//     updateDeviceState: (roomId, data) =>api.post(`/update-device-state/${roomId}`, { deviceName: data.deviceName,
//     state: data.state
//   })

  

// }

const roomApi = {
  getRooms: () => api.get('/get-rooms'),

  getRoomById: (id) =>
    api.get(`/get-room-by-id/${id}`),

  createRoom: (data) =>
    api.post('/create-room', data),

  updateRoom: (id, data) =>
    api.put(`/update-room/${id}`, data),

  deleteRoom: (id) =>
    api.delete(`/delete-room/${id}`),

  updateDeviceState: (roomId, data) =>
    api.post(`/update-device-state/${roomId}`, {
      board_id: data.board_id,
      deviceName: data.deviceName,
      state: data.state
    })
};


const switchApi = {
    // addSwitch: (roomId, data) => api.post(`/add-switches/${roomId}`, data),
    // updateSwitchState: (roomId, switchId, data) => api.put(`/update-switch-state/${roomId}/${switchId}`, data),
    // deleteSwitch: (roomId, switchId) => api.delete(`/delete-switch/${roomId}/${switchId}`)
}

const acApi = {
  getAcs: () => api.get('/get-ac'),
  getAcById: (id) => api.get(`/get-ac-by-id/${id}`),
  createAc: (data) => api.post('/add-ac', {
    board_name: data.name,
    default_temp: data.defaultTemp ?? 24
  }),
  updateAcById: (id, data) => api.put(`/update-ac/${id}`, {
    board_name: data.name,
    default_temp: data.defaultTemp
  }),
  deleteAc: (id) => api.delete(`/delete-ac/${id}`)
};

const acRoomApi = {
  getAcRooms: () => api.get('/get-ac-rooms'),
  getAcRoomById: (id) => api.get(`/get-ac-room-by-id/${id}`),
  createAcRoom: (data) => api.post('/create-ac-room', data),
  updateAcRoom: (id, data) => api.put(`/update-ac-room/${id}`, data),
  deleteAcRoom: (id) => api.delete(`/delete-ac-room/${id}`),
  updateAcState: (roomId, data) =>
    api.post(`/update-ac-state/${roomId}`, {
      board_id: data.board_id,
      deviceName: data.deviceName,
      state: data.state
    })
};

const curtainApi = {
  getCurtains: () => api.get('/get-curtain'),
  getCurtainById: (id) => api.get(`/get-curtain-by-id/${id}`),
  createCurtain: (data) => api.post('/add-curtain', {
    board_name: data.name
  }),
  updateCurtainById: (id, data) => api.put(`/update-curtain/${id}`, {
    board_name: data.name
  }),
  deleteCurtain: (id) => api.delete(`/delete-curtain/${id}`)
};

const curtainRoomApi = {
  getCurtainRooms: () => api.get('/get-curtain-rooms'),
  getCurtainRoomById: (id) => api.get(`/get-curtain-room-by-id/${id}`),
  createCurtainRoom: (data) => api.post('/create-curtain-room', data),
  updateCurtainRoom: (id, data) => api.put(`/update-curtain-room/${id}`, data),
  deleteCurtainRoom: (id) => api.delete(`/delete-curtain-room/${id}`),
  updateCurtainState: (roomId, data) =>
    api.post(`/update-curtain-state/${roomId}`, {
      board_id: data.board_id,
      deviceName: data.deviceName || 'onoff',
      state: data.state
    })
};

export {authApi, boardApi, roomApi, switchApi, acApi, acRoomApi, curtainApi, curtainRoomApi}


// import axios from 'axios'

// const api = axios.create({
//     baseURL: import.meta.env.VITE_BACKEND_URL,
//     headers:{
//         'Content-Type':'application/json'
//     }
// })

// const getToken = () => localStorage.getItem("token")

// api.interceptors.request.use(
//     (config)=>{
//         const token = getToken()

//         if(token){
//             config.headers.Authorization = `Bearer ${token}`;
//         }
//         return config
//     },
//     (error)=>Promise.reject(error)
// )

// api.interceptors.response.use(
//     (response)=> response,
//     (error)=>{
//         if(error.response?.status === 401){
//             console.error("Unauthorized! Redirecting to login...")
//             localStorage.removeItem('token')
//             localStorage.removeItem('isAuthenticated');
//             localStorage.removeItem('user');
//             window.location.href='/#/signin';
//         }
//         return Promise.reject(error.response?.data || error.message);
//     }
// )

// const authApi = {
//     login : (credential) => api.post(`/login`,credential),
//     logout:()=>api.post('/logout')
// }

// const boardApi = {
//     // Note: You'll need to create this endpoint on your backend
//     // For now, this might return an error until the backend supports it
//     getBoards: () => api.get(`/get-board`),
    
//     getBoardById:(id)=>api.get(`/get-board-by-id/${id}`),
    
//     createBoard:(data)=>api.post(`/add-board`, {
//         board_name: data.name,
//         num_switches: data.switches,
//         num_fans: data.fans
//     }),
    
//     updateBoardById:(id, data)=>api.put(`/update-board/${id}`, {
//         board_name: data.name,
//         num_switches: data.switches,
//         num_fans: data.fans
//     }),
    
//     // Note: You'll need to create this endpoint on your backend
//     deleteBoard: (id) => api.delete(`/delete-board/${id}`)
// }

// const roomApi = {
//     getRooms: () => api.get('/get-rooms'),
//     getRoomById: (id) => api.get(`/get-room-by-id/${id}`),
//     createRoom: (data) => api.post('/devices/create-room', data),
//     updateRoom: (id, data) => api.put(`/update-room/${id}`, data),
//     deleteRoom: (id) => api.delete(`/delete-room/${id}`)
// }

// export {authApi, boardApi, roomApi}