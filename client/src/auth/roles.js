export const USER_ROLES = {
  EMPLOYEE: 'Employee',
  MANAGER: 'Manager',
}

export function getDashboardPath(user) {
  return user?.role === USER_ROLES.MANAGER ? '/manager' : '/employee'
}
