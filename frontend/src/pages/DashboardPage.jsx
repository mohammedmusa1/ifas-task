import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Users,
  UserCheck,
  UserX,
  CalendarOff,
  Plus,
  ArrowRight,
} from 'lucide-react';
import { getEmployees } from '../api/employees';
import { useToast } from '../context/ToastContext';
import { formatCurrency, formatDate, getErrorMessage } from '../utils/constants';
import StatCard from '../components/ui/StatCard';
import StatusBadge from '../components/ui/StatusBadge';
import LoadingSpinner from '../components/ui/LoadingSpinner';

const DashboardPage = () => {
  const toast = useToast();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState({
    total: 0,
    active: 0,
    inactive: 0,
    onLeave: 0,
    byDepartment: [],
  });
  const [recent, setRecent] = useState([]);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const res = await getEmployees();
        setStats(res.data.stats);
        setRecent(res.data.employees.slice(0, 5));
      } catch (error) {
        toast.error(getErrorMessage(error, 'Failed to load dashboard'));
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [toast]);

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <LoadingSpinner size="lg" label="Loading dashboard..." />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">Overview</h2>
          <p className="text-sm text-slate-500">Employee statistics and recent activity</p>
        </div>
        <Link to="/employees/new" className="btn-primary">
          <Plus className="h-4 w-4" />
          Add Employee
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard title="Total Employees" value={stats.total} icon={Users} accent="blue" />
        <StatCard title="Active" value={stats.active} icon={UserCheck} accent="green" />
        <StatCard title="Inactive" value={stats.inactive} icon={UserX} accent="slate" />
        <StatCard title="On Leave" value={stats.onLeave} icon={CalendarOff} accent="amber" />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="card lg:col-span-2">
          <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
            <h3 className="font-semibold text-slate-900">Recent Employees</h3>
            <Link
              to="/employees"
              className="inline-flex items-center gap-1 text-sm font-medium text-brand-600 hover:text-brand-700"
            >
              View all <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[640px] text-left text-sm">
              <thead className="bg-surface-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3 font-semibold">Employee</th>
                  <th className="px-5 py-3 font-semibold">Department</th>
                  <th className="px-5 py-3 font-semibold">Joined</th>
                  <th className="px-5 py-3 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {recent.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-5 py-10 text-center text-slate-500">
                      No employees yet.{' '}
                      <Link to="/employees/new" className="font-medium text-brand-600">
                        Add one
                      </Link>
                    </td>
                  </tr>
                ) : (
                  recent.map((emp) => (
                    <tr key={emp._id} className="hover:bg-slate-50/80">
                      <td className="px-5 py-3.5">
                        <p className="font-medium text-slate-900">{emp.fullName}</p>
                        <p className="text-xs text-slate-500">{emp.employeeId}</p>
                      </td>
                      <td className="px-5 py-3.5 text-slate-600">{emp.department}</td>
                      <td className="px-5 py-3.5 text-slate-600">{formatDate(emp.joiningDate)}</td>
                      <td className="px-5 py-3.5">
                        <StatusBadge status={emp.status} />
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card">
          <div className="border-b border-slate-200 px-5 py-4">
            <h3 className="font-semibold text-slate-900">By Department</h3>
          </div>
          <div className="space-y-3 p-5">
            {stats.byDepartment.length === 0 ? (
              <p className="text-sm text-slate-500">No department data yet.</p>
            ) : (
              stats.byDepartment.map((dept) => {
                const pct = stats.total ? Math.round((dept.count / stats.total) * 100) : 0;
                return (
                  <div key={dept._id}>
                    <div className="mb-1 flex items-center justify-between text-sm">
                      <span className="font-medium text-slate-700">{dept._id}</span>
                      <span className="text-slate-500">
                        {dept.count} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                      <div
                        className="h-full rounded-full bg-brand-500"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })
            )}
          </div>
          {recent[0] && (
            <div className="border-t border-slate-200 px-5 py-4 text-sm text-slate-500">
              Latest hire salary: {formatCurrency(recent[0].salary)}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default DashboardPage;
