import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { format } from 'date-fns';
import { 
  Search, 
  Filter, 
  Download, 
  Edit, 
  Calendar, 
  Clock,
  CheckCircle2,
  AlertCircle,
  X,
  FileSpreadsheet
} from 'lucide-react';
import LoadingSpinner from '../components/LoadingSpinner';
import { STATUS_COLORS, STATUS_LABELS } from '../utils/constants';

const AttendanceHistory = () => {
  const [attendance, setAttendance] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [filters, setFilters] = useState({
    userId: '',
    startDate: format(new Date(new Date().setDate(1)), 'yyyy-MM-dd'),
    endDate: format(new Date(), 'yyyy-MM-dd'),
    status: ''
  });
  const [showModal, setShowModal] = useState(false);
  const [editingRecord, setEditingRecord] = useState(null);
  const [message, setMessage] = useState({ text: '', type: '' });
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });

  const [manualForm, setManualForm] = useState({
    userId: '',
    date: format(new Date(), 'yyyy-MM-dd'),
    type: 'both',
    checkInTime: '09:00',
    checkOutTime: '17:00',
    status: 'present',
    notes: ''
  });

  useEffect(() => {
    fetchUsers();
    fetchAttendance();
  }, []);

  const showMessage = (text, type = 'success') => {
    setMessage({ text, type });
    setTimeout(() => setMessage({ text: '', type: '' }), 5000);
  };

  const fetchUsers = async () => {
    try {
      const res = await axios.get('/api/users');
      setUsers(res.data.users || []);
    } catch (err) {
      console.error('Failed to load users');
    }
  };

  const fetchAttendance = async (page = 1) => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (filters.userId) params.append('userId', filters.userId);
      if (filters.startDate) params.append('startDate', filters.startDate);
      if (filters.endDate) params.append('endDate', filters.endDate);
      if (filters.status) params.append('status', filters.status);
      params.append('page', page);
      params.append('limit', '50');

      const res = await axios.get(`/api/attendance?${params.toString()}`);
      setAttendance(res.data.attendance || []);
      setPagination(res.data.pagination || { page: 1, totalPages: 1, total: 0 });
    } catch (err) {
      showMessage('Failed to load attendance records', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleManualSubmit = async (e) => {
    e.preventDefault();
    try {
      const checkInDateTime = manualForm.type !== 'check-out' 
        ? `${manualForm.date}T${manualForm.checkInTime}:00`
        : undefined;
      const checkOutDateTime = manualForm.type !== 'check-in'
        ? `${manualForm.date}T${manualForm.checkOutTime}:00`
        : undefined;

      if (editingRecord) {
        await axios.put(`/api/attendance/${editingRecord._id}`, {
          checkInTime: checkInDateTime,
          checkOutTime: checkOutDateTime,
          status: manualForm.status,
          notes: manualForm.notes
        });
        showMessage('Attendance updated successfully');
      } else {
        await axios.post('/api/attendance/manual', {
          userId: manualForm.userId,
          date: new Date(manualForm.date),
          type: manualForm.type,
          checkInTime: checkInDateTime,
          checkOutTime: checkOutDateTime,
          status: manualForm.status,
          notes: manualForm.notes
        });
        showMessage('Manual attendance recorded successfully');
      }

      closeModal();
      fetchAttendance(pagination.page);
    } catch (err) {
      showMessage(err.response?.data?.message || 'Operation failed', 'error');
    }
  };

  const handleEdit = (record) => {
    setEditingRecord(record);
    setManualForm({
      userId: record.user._id,
      date: format(new Date(record.date), 'yyyy-MM-dd'),
      type: 'both',
      checkInTime: record.checkIn?.time ? format(new Date(record.checkIn.time), 'HH:mm') : '09:00',
      checkOutTime: record.checkOut?.time ? format(new Date(record.checkOut.time), 'HH:mm') : '17:00',
      status: record.status,
      notes: record.notes || ''
    });
    setShowModal(true);
  };

  const openAddModal = () => {
    setEditingRecord(null);
    setManualForm({
      userId: '',
      date: format(new Date(), 'yyyy-MM-dd'),
      type: 'both',
      checkInTime: '09:00',
      checkOutTime: '17:00',
      status: 'present',
      notes: ''
    });
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingRecord(null);
  };

  const exportToCSV = () => {
    const headers = ['Date', 'Employee', 'Department', 'Check In', 'Check Out', 'Status', 'Hours', 'Type', 'Notes'];
    const rows = attendance.map(a => [
      format(new Date(a.date), 'yyyy-MM-dd'),
      a.user?.name || '',
      a.user?.department || '',
      a.checkIn?.time ? format(new Date(a.checkIn.time), 'HH:mm') : '-',
      a.checkOut?.time ? format(new Date(a.checkOut.time), 'HH:mm') : '-',
      a.status,
      a.workHours || '-',
      a.isManual ? 'Manual' : 'Self',
      a.notes || ''
    ]);

    const csv = [headers.join(','), ...rows.map(r => r.map(cell => `"${cell}"`).join(','))].join('
');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `attendance-${format(new Date(), 'yyyy-MM-dd')}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 mb-6">
        <div>
          <h1 className="text-3xl font-bold text-gray-900 flex items-center">
            <Calendar className="mr-3 text-blue-600" size={32} />
            Attendance History
          </h1>
          <p className="text-gray-500 mt-1">View and manage all attendance records</p>
        </div>
        <div className="flex space-x-3">
          <button
            onClick={openAddModal}
            className="btn-primary flex items-center space-x-2"
          >
            <Clock size={20} />
            <span>Manual Entry</span>
          </button>
          <button
            onClick={exportToCSV}
            className="btn-secondary flex items-center space-x-2"
          >
            <FileSpreadsheet size={20} />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {message.text && (
        <div className={`mb-6 p-4 rounded-lg flex items-center space-x-2 ${
          message.type === 'success' 
            ? 'bg-green-50 text-green-700 border border-green-200' 
            : 'bg-red-50 text-red-700 border border-red-200'
        }`}>
          {message.type === 'success' ? <CheckCircle2 size={20} /> : <AlertCircle size={20} />}
          <span>{message.text}</span>
        </div>
      )}

      <div className="card mb-6">
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Employee</label>
            <select
              value={filters.userId}
              onChange={(e) => setFilters({...filters, userId: e.target.value})}
              className="input-field"
            >
              <option value="">All Employees</option>
              {users.map(u => (
                <option key={u._id} value={u._id}>{u.name}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Start Date</label>
            <input
              type="date"
              value={filters.startDate}
              onChange={(e) => setFilters({...filters, startDate: e.target.value})}
              className="input-field"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">End Date</label>
            <input
              type="date"
              value={filters.endDate}
              onChange={(e) => setFilters({...filters, endDate: e.target.value})}
              className="input-field"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Status</label>
            <select
              value={filters.status}
              onChange={(e) => setFilters({...filters, status: e.target.value})}
              className="input-field"
            >
              <option value="">All Status</option>
              <option value="present">Present</option>
              <option value="late">Late</option>
              <option value="absent">Absent</option>
              <option value="half-day">Half Day</option>
              <option value="leave">Leave</option>
            </select>
          </div>
          <div className="flex items-end">
            <button
              onClick={() => fetchAttendance(1)}
              className="w-full btn-primary flex items-center justify-center space-x-2"
            >
              <Filter size={18} />
              <span>Apply Filters</span>
            </button>
          </div>
        </div>
      </div>

      <div className="mb-4 text-sm text-gray-500">
        Showing {attendance.length} of {pagination.total} records
      </div>

      <div className="card overflow-hidden">
        {loading ? (
          <div className="p-12 flex justify-center">
            <LoadingSpinner size="lg" />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-gray-200 bg-gray-50">
                  <th className="text-left py-4 px-6 text-xs font-semibold text-gray-500 uppercase">Date</th>
                  <th className="text-left py-4 px-6 text-xs font-semibold text-gray-500 uppercase">Employee</th>
                  <th className="text-left py-4 px-6 text-xs font-semibold text-gray-500 uppercase">Check In</th>
                  <th className="text-left py-4 px-6 text-xs font-semibold text-gray-500 uppercase">Check Out</th>
                  <th className="text-left py-4 px-6 text-xs font-semibold text-gray-500 uppercase">Status</th>
                  <th className="text-left py-4 px-6 text-xs font-semibold text-gray-500 uppercase">Hours</th>
                  <th className="text-left py-4 px-6 text-xs font-semibold text-gray-500 uppercase">Type</th>
                  <th className="text-right py-4 px-6 text-xs font-semibold text-gray-500 uppercase">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {attendance.map((record) => (
                  <tr key={record._id} className="hover:bg-gray-50 transition-colors">
                    <td className="py-4 px-6 text-sm font-medium text-gray-900">
                      {format(new Date(record.date), 'MMM dd, yyyy')}
                    </td>
                    <td className="py-4 px-6">
                      <div className="font-medium text-gray-900">{record.user?.name}</div>
                      <div className="text-sm text-gray-500">{record.user?.department || 'No department'}</div>
                    </td>
                    <td className="py-4 px-6">
                      {record.checkIn?.time ? (
                        <div>
                          <span className="font-medium">
                            {format(new Date(record.checkIn.time), 'hh:mm a')}
                          </span>
                          {record.checkIn.method === 'manual' && (
                            <span className="ml-2 text-xs text-blue-600 font-medium">(Manual)</span>
                          )}
                        </div>
                      ) : (
                        <span className="text-gray-400">-</span>
                      )}
                    </td>
                    <td className="py-4 px-6">
                      {record.checkOut?.time ? (
                        <div>
                          <span className="font-medium">
                            {format(new Date(record.checkOut.time), 'hh:mm a')}
                          </span>
                          {record.checkOut.method === 'manual' && (
                            <span className="ml-2 text-xs text-blue-600 font-medium">(Manual)</span>
                          )}
                        </div>
                      ) : (
                        <span className="text-yellow-600 text-sm">Not checked out</span>
                      )}
                    </td>
                    <td className="py-4 px-6">
                      <span className={`badge ${STATUS_COLORS[record.status]}`}>
                        {STATUS_LABELS[record.status]}
                      </span>
                    </td>
                    <td className="py-4 px-6 font-medium text-gray-900">
                      {record.workHours > 0 ? `${record.workHours}h` : '-'}
                    </td>
                    <td className="py-4 px-6">
                      <span className={`text-xs font-medium ${
                        record.isManual ? 'text-blue-600' : 'text-green-600'
                      }`}>
                        {record.isManual ? 'Manual' : 'Self'}
                      </span>
                    </td>
                    <td className="py-4 px-6 text-right">
                      <button 
                        onClick={() => handleEdit(record)}
                        className="p-2 text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors"
                        title="Edit record"
                      >
                        <Edit size={18} />
                      </button>
                    </td>
                  </tr>
                ))}
                {attendance.length === 0 && (
                  <tr>
                    <td colSpan="8" className="py-12 text-center text-gray-500">
                      <Calendar size={48} className="mx-auto mb-4 text-gray-300" />
                      <p>No attendance records found for the selected filters.</p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}

        {pagination.totalPages > 1 && (
          <div className="flex justify-between items-center p-4 border-t border-gray-200">
            <button
              onClick={() => fetchAttendance(pagination.page - 1)}
              disabled={pagination.page <= 1}
              className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Previous
            </button>
            <span className="text-sm text-gray-600">
              Page {pagination.page} of {pagination.totalPages}
            </span>
            <button
              onClick={() => fetchAttendance(pagination.page + 1)}
              disabled={pagination.page >= pagination.totalPages}
              className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Next
            </button>
          </div>
        )}
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-100 flex justify-between items-center">
              <h2 className="text-2xl font-bold">
                {editingRecord ? 'Edit Attendance' : 'Manual Attendance Entry'}
              </h2>
              <button onClick={closeModal} className="p-2 hover:bg-gray-100 rounded-lg">
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleManualSubmit} className="p-6 space-y-5">
              {!editingRecord && (
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Employee *
                  </label>
                  <select
                    value={manualForm.userId}
                    onChange={(e) => setManualForm({...manualForm, userId: e.target.value})}
                    className="input-field"
                    required
                  >
                    <option value="">Select Employee</option>
                    {users.map(u => (
                      <option key={u._id} value={u._id}>{u.name} ({u.email})</option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Date *
                </label>
                <input
                  type="date"
                  value={manualForm.date}
                  onChange={(e) => setManualForm({...manualForm, date: e.target.value})}
                  className="input-field"
                  required
                />
              </div>

              {!editingRecord && (
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Entry Type *
                  </label>
                  <select
                    value={manualForm.type}
                    onChange={(e) => setManualForm({...manualForm, type: e.target.value})}
                    className="input-field"
                  >
                    <option value="both">Check In & Out</option>
                    <option value="check-in">Check In Only</option>
                    <option value="check-out">Check Out Only</option>
                  </select>
                </div>
              )}

              {(manualForm.type === 'check-in' || manualForm.type === 'both') && (
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Check In Time
                  </label>
                  <input
                    type="time"
                    value={manualForm.checkInTime}
                    onChange={(e) => setManualForm({...manualForm, checkInTime: e.target.value})}
                    className="input-field"
                  />
                </div>
              )}

              {(manualForm.type === 'check-out' || manualForm.type === 'both') && (
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Check Out Time
                  </label>
                  <input
                    type="time"
                    value={manualForm.checkOutTime}
                    onChange={(e) => setManualForm({...manualForm, checkOutTime: e.target.value})}
                    className="input-field"
                  />
                </div>
              )}

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Status
                </label>
                <select
                  value={manualForm.status}
                  onChange={(e) => setManualForm({...manualForm, status: e.target.value})}
                  className="input-field"
                >
                  <option value="present">Present</option>
                  <option value="late">Late</option>
                  <option value="absent">Absent</option>
                  <option value="half-day">Half Day</option>
                  <option value="leave">Leave</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Notes
                </label>
                <textarea
                  value={manualForm.notes}
                  onChange={(e) => setManualForm({...manualForm, notes: e.target.value})}
                  className="input-field"
                  rows="3"
                  placeholder="Optional notes about this entry..."
                />
              </div>

              <div className="flex space-x-4 pt-4">
                <button
                  type="button"
                  onClick={closeModal}
                  className="flex-1 btn-secondary"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 btn-primary"
                >
                  {editingRecord ? 'Update Record' : 'Save Record'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AttendanceHistory;