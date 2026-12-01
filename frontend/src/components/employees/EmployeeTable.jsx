import { Link } from 'react-router-dom';
import { Pencil, Trash2 } from 'lucide-react';
import StatusBadge from '../ui/StatusBadge';
import { formatCurrency, formatDate } from '../../utils/constants';

const EmployeeTable = ({ employees, onDelete }) => {
  if (employees.length === 0) {
    return (
      <div className="px-5 py-16 text-center">
        <p className="text-slate-600">No employees match your filters.</p>
        <Link to="/employees/new" className="mt-3 inline-block text-sm font-medium text-brand-600">
          Add a new employee
        </Link>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full min-w-[900px] text-left text-sm">
        <thead className="bg-surface-50 text-xs uppercase text-slate-500">
          <tr>
            <th className="px-5 py-3 font-semibold">ID</th>
            <th className="px-5 py-3 font-semibold">Name</th>
            <th className="px-5 py-3 font-semibold">Department</th>
            <th className="px-5 py-3 font-semibold">Designation</th>
            <th className="px-5 py-3 font-semibold">Joined</th>
            <th className="px-5 py-3 font-semibold">Salary</th>
            <th className="px-5 py-3 font-semibold">Status</th>
            <th className="px-5 py-3 font-semibold text-right">Actions</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {employees.map((emp) => (
            <tr key={emp._id} className="hover:bg-slate-50/80">
              <td className="px-5 py-3.5 font-medium text-slate-700">{emp.employeeId}</td>
              <td className="px-5 py-3.5">
                <p className="font-medium text-slate-900">{emp.fullName}</p>
                <p className="text-xs text-slate-500">{emp.email}</p>
              </td>
              <td className="px-5 py-3.5 text-slate-600">{emp.department}</td>
              <td className="px-5 py-3.5 text-slate-600">{emp.designation}</td>
              <td className="px-5 py-3.5 text-slate-600">{formatDate(emp.joiningDate)}</td>
              <td className="px-5 py-3.5 text-slate-600">{formatCurrency(emp.salary)}</td>
              <td className="px-5 py-3.5">
                <StatusBadge status={emp.status} />
              </td>
              <td className="px-5 py-3.5">
                <div className="flex items-center justify-end gap-1">
                  <Link
                    to={`/employees/${emp._id}/edit`}
                    className="rounded-lg p-2 text-slate-500 hover:bg-brand-50 hover:text-brand-600"
                    title="Edit"
                  >
                    <Pencil className="h-4 w-4" />
                  </Link>
                  <button
                    type="button"
                    className="rounded-lg p-2 text-slate-500 hover:bg-red-50 hover:text-red-600"
                    title="Delete"
                    onClick={() => onDelete(emp)}
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default EmployeeTable;
