import request from '@/utils/request'

export function login(payload) {
  return request({
    url: '/api/auth/login',
    method: 'post',
    data: payload
  })
}

export function getUsers() {
  return request({
    url: '/api/users',
    method: 'get'
  })
}

export function createUser(payload) {
  return request({
    url: '/api/users',
    method: 'post',
    data: payload
  })
}

export function updateUser(id, payload) {
  return request({
    url: `/api/users/${id}`,
    method: 'put',
    data: payload
  })
}

export function deleteUser(id) {
  return request({
    url: `/api/users/${id}`,
    method: 'delete'
  })
}

export function getRolePermissions() {
  return request({
    url: '/api/role-permissions',
    method: 'get'
  })
}

export function updateRolePermissions(role, paths) {
  return request({
    url: `/api/role-permissions/${role}`,
    method: 'put',
    data: { paths }
  })
}
