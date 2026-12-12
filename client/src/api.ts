import axios from "axios";
export const api=axios.create({baseURL:"/api"});
api.interceptors.request.use(config=>{const token=localStorage.getItem("dg-corporate-token");if(token)config.headers.Authorization=`Bearer ${token}`;return config;});
export const getContent=async()=> (await api.get("/public/content")).data;
