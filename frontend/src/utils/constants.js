export const API_URL = process.env.REACT_APP_API_URL || 'http://localhost:5000/api';

export const ROLES = {
  ADMINISTRATOR: 'administrator',
  COORDINATOR: 'coordinator',
  EMPLOYEE: 'employee'
};

export const STATUS_COLORS = {
  present: 'bg-green-100 text-green-800 border-green-200',
  late: 'bg-yellow-100 text-yellow-800 border-yellow-200',
  absent: 'bg-red-100 text-red-800 border-red-200',
  'half-day': 'bg-orange-100 text-orange-800 border-orange-200',
  leave: 'bg-blue-100 text-blue-800 border-blue-200'
};

export const STATUS_LABELS = {
  present: 'Present',
  late: 'Late',
  absent: 'Absent',
  'half-day': 'Half Day',
  leave: 'Leave'
};

export const ROLE_COLORS = {
  administrator: 'bg-purple-100 text-purple-800',
  coordinator: 'bg-blue-100 text-blue-800',
  employee: 'bg-gray-100 text-gray-800'
};

export const ROLE_LABELS = {
  administrator: 'Administrator',
  coordinator: 'Coordinator',
  employee: 'Employee'
};