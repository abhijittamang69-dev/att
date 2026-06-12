import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useAuth } from '../context/AuthContext';
import { format } from 'date-fns';
import { STATUS_COLORS, STATUS_LABELS } from '../utils/constants';
import { 
  Clock, 
  LogOut, 
  LogIn, 
  Calendar, 
  MapPin, 
  CheckCircle2,
  AlertCircle,
  Timer,
  Briefcase
} from 'lucide-react';
import LoadingSpinner from '../components/LoadingSpinner';

const Dashboard = () => {
  const { user, isEmployee, isAdministrator, isCoordinator } = useAuth();
  const [todayAttendance, setTodayAttendance] = useState(null);
  const [todayRecords, setTodayRecords] = useState([]);
  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [message, setMessage] = useState({ text: '', type: '' });

  useEffect(() => {
    fetchTodayData();
    const interval = setInterval(fetchTodayData, 30000);
    return () => clearInterval(interval);
  }, []);

  const fetchTodayData = async () => {
    try {
      const res = await axios.get('/api/attendance/today');
      const records = res.data.attendance || [];

      if (isEmployee) {
        const myRecord = records.find(a => a.user?._id === user.id || a.user?.id === user.id);
        setTodayAttendance(myRecord || null);
      } else {
        setTodayRecords(records);
      }
    } catch (err) {
      console.error('Failed to fetch attendance');
    }
  };

  const showMessage = (text, type = 'success') => {
    setMessage({ text, type });
    setTimeout(() => setMessage({ text: '', type: '' }), 5000);
  };

  const handleCheckIn = async () => {
    setActionLoading(true);
    try {
      const res = await axios.post('/api/attendance/check-in', { location: 'Web App' });
      showMessage(res.data.message, 'success');
      fetchTodayData();
    } catch (err) {
      showMessage(err.response?.data?.message || 'Check-in failed', 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const handleCheckOut = async () => {
    setActionLoading(true);
    try {
      const res = await axios.post('/api/attendance/check-out', { location: 'Web App' });
      showMessage(res.data.message, 'success');
      fetchTodayData();
    } catch (err) {
      showMessage(err.response?.data?.message || 'Check-out failed', 'error');
    } finally {
      setActionLoading(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-gray-500 mt-1">Welcome back, {user?.name}</p>
      </div>

      {message.text && (
        <div className={`mb-6 p-4 rounded-lg flex items-center space-x-2 ${
          message.type === 'success' ? 'bg-green-50 text-green-700 border border-green-200' : 
          'bg-red-50 text-red-700 border border-red-200'
        }`}>
          {message.type === 'success' ? <CheckCircle2 size={20} /> : <AlertCircle size={20} />}
          <span>{message.text}</span>
        </div>
      )}

      {(isAdministrator || isCoordinator) && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <div className="card flex items-center space-x-4">
            <div className="bg-blue-100 p-3 rounded-xl">
              <Briefcase size={24} className="text-blue-600" />
            </div>
            <div>
              <p className="text-2xl font-bold">{todayRecords.length}</p>
              <p className="text-sm text-gray-500">Total Today</p>
            </div>
          </div>
          <div className="card flex items-center space-x-4">
            <div className="bg-green-100 p-3 rounded-xl">
              <CheckCircle2 size={24} className="text-green-600" />
            </div>
            <div>
              <p className="text-2xl font-bold">
                {todayRecords.filter(r => r.status === 'present').length}
              </p>
              <p className="text-sm text-gray-500">Present</p>
            </div>
          </div>
          <div className="card flex items-center space-x-4">
            <div className="bg-yellow-100 p-3 rounded-xl">
              <AlertCircle size={24} className="text-yellow-600" />
            </div>
            <div>
              <p className="text-2xl font-bold">
                {todayRecords.filter(r => r.status === 'late').length}
              </p>
              <p className="text-sm text-gray-500">Late</p>
            </div>
          </div>
          <div className="card flex items-center space-x-4">
            <div className="bg-red-100 p-3 rounded-xl">
              <LogIn size={24} className="text-red-600" />
            </div>
            <div>
              <p className="text-2xl font-bold">
                {todayRecords.filter(r => !r.checkOut?.time).length}
              </p>
              <p className="text-sm text-gray-500">Not Checked Out</p>
            </div>
          </div>
        </div>
      )}

      {isEmployee && (
        <div className="max-w-2xl mx-auto">
          <div className="card">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold flex items-center">
                <Clock size={24} className="mr-2 text-blue-600" />
                Today's Attendance
              </h2>
              <span className="text-sm text-gray-500">
                {format(new Date(), 'EEEE, MMMM do, yyyy')}
              </span>
            </div>

            {todayAttendance ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between p-4 bg-gray-50 rounded-xl">
                  <div className="flex items-center space-x-3">
                    <div className="bg-green-100 p-2 rounded-lg">
                      <LogIn size={20} className="text-green-600" />
                    </div>
                    <div>
                      <p className="font-semibold">Check In</p>
                      <p className="text-sm text-gray-500">
                        {todayAttendance.checkIn?.time 
                          ? format(new Date(todayAttendance.checkIn.time), 'hh:mm a')
                          : 'Not checked in'}
                      </p>
                      {todayAttendance.checkIn?.location && (
                        <p className="text-xs text-gray-400 flex items-center mt-1">
                          <MapPin size={12} className="mr-1" />
                          {todayAttendance.checkIn.location}
                        </p>
                      )}
                    </div>
                  </div>
                  <span className={`badge ${STATUS_COLORS[todayAttendance.status]}`}>
                    {STATUS_LABELS[todayAttendance.status]}
                  </span>
                </div>

                {todayAttendance.checkOut?.time && (
                  <div className="flex items-center justify-between p-4 bg-gray-50 rounded-xl">
                    <div className="flex items-center space-x-3">
                      <div className="bg-red-100 p-2 rounded-lg">
                        <LogOut size={20} className="text-red-600" />
                      </div>
                      <div>
                        <p className="font-semibold">Check Out</p>
                        <p className="text-sm text-gray-500">
                          {format(new Date(todayAttendance.checkOut.time), 'hh:mm a')}
                        </p>
                        {todayAttendance.workHours > 0 && (
                          <p className="text-sm text-blue-600 font-medium mt-1">
                            <Timer size={14} className="inline mr-1" />
                            {todayAttendance.workHours} hours
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {!todayAttendance.checkOut?.time && todayAttendance.checkIn?.time && (
                  <button
                    onClick={handleCheckOut}
                    disabled={actionLoading}
                    className="w-full btn-danger flex items-center justify-center space-x-2 py-4 text-lg"
                  >
                    {actionLoading ? <LoadingSpinner size="sm" /> : <LogOut size={24} />}
                    <span>Check Out Now</span>
                  </button>
                )}
              </div>
            ) : (
              <div className="text-center py-8">
                <div className="bg-blue-50 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Clock size={40} className="text-blue-600" />
                </div>
                <p className="text-gray-500 mb-6">You haven't checked in today</p>
                <button
                  onClick={handleCheckIn}
                  disabled={actionLoading}
                  className="w-full btn-success flex items-center justify-center space-x-2 py-4 text-lg"
                >
                  {actionLoading ? <LoadingSpinner size="sm" /> : <LogIn size={24} />}
                  <span>Check In Now</span>
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {(isAdministrator || isCoordinator) && (
        <div className="card">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold flex items-center">
              <Calendar size={24} className="mr-2 text-blue-600" />
              Today's Overview
            </h2>
            <span className="text-sm text-gray-500">
              {format(new Date(), 'EEEE, MMMM do, yyyy')}
            </span>
          </div>

          {todayRecords.length > 0 ? (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-200">
                    <th className="text-left py-3 px-4 text-xs font-semibold text-gray-500 uppercase">Employee</th>
                    <th className="text-left py-3 px-4 text-xs font-semibold text-gray-500 uppercase">Check In</th>
                    <th className="text-left py-3 px-4 text-xs font-semibold text-gray-500 uppercase">Check Out</th>
                    <th className="text-left py-3 px-4 text-xs font-semibold text-gray-500 uppercase">Status</th>
                    <th className="text-left py-3 px-4 text-xs font-semibold text-gray-500 uppercase">Hours</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {todayRecords.map((record) => (
                    <tr key={record._id} className="hover:bg-gray-50 transition-colors">
                      <td className="py-4 px-4">
                        <div className="font-medium text-gray-900">{record.user?.name}</div>
                        <div className="text-sm text-gray-500">{record.user?.department || 'No department'}</div>
                      </td>
                      <td className="py-4 px-4">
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
                      <td className="py-4 px-4">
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
                      <td className="py-4 px-4">
                        <span className={`badge ${STATUS_COLORS[record.status]}`}>
                          {STATUS_LABELS[record.status]}
                        </span>
                      </td>
                      <td className="py-4 px-4 font-medium">
                        {record.workHours > 0 ? `${record.workHours}h` : '-'}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="text-center py-12">
              <Calendar size={48} className="text-gray-300 mx-auto mb-4" />
              <p className="text-gray-500">No attendance records for today yet.</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default Dashboard;