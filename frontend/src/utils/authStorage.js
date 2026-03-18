export const getToken = () => sessionStorage.getItem("token");

export const setToken = (token) => {
  if (token) {
    sessionStorage.setItem("token", token);
  }
};

export const removeToken = () => {
  sessionStorage.removeItem("token");
};

export const getUserInfo = () => sessionStorage.getItem("userInfo");

export const setUserInfo = (value) => {
  if (value) {
    sessionStorage.setItem("userInfo", value);
  }
};

export const removeUserInfo = () => {
  sessionStorage.removeItem("userInfo");
};

export const getUser = () => sessionStorage.getItem("user");

export const setUser = (value) => {
  if (value) {
    sessionStorage.setItem("user", value);
  }
};

export const removeUser = () => {
  sessionStorage.removeItem("user");
};
