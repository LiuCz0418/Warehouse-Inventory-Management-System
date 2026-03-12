import axios from 'axios'
import { ElMessage } from 'element-plus'

// 创建 axios 实例
const service = axios.create({
    baseURL: '', // 使用 Vite proxy
    timeout: 15000
})

// 请求拦截器
service.interceptors.request.use(
    config => {
        // 可以在这里添加 token
        // const token = localStorage.getItem('token')
        // if (token) {
        //   config.headers['Authorization'] = `Bearer ${token}`
        // }
        return config
    },
    error => {
        console.error('请求错误:', error)
        return Promise.reject(error)
    }
)

// 响应拦截器
service.interceptors.response.use(
    response => {
        const res = response.data
        if (res.code && res.code !== 200) {
            ElMessage.error(res.message || '请求失败')
            return Promise.reject(new Error(res.message || '请求失败'))
        }
        return res
    },
    error => {
        console.error('响应错误:', error)
        ElMessage.error(error.response?.data?.message || error.message || '网络请求失败')
        return Promise.reject(error)
    }
)

export default service
