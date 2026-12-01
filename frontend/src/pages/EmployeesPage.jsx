import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, Search, Filter } from 'lucide-react';
import { deleteEmployee, getEmployees } from '../api/employees';
import { useToast } from '../context/ToastContext';
import { DEPARTMENTS, getErrorMessage } from '../utils/constants';
import EmployeeTable from '../components/employees/EmployeeTable';
import ConfirmModal from '../components/ui/ConfirmModal';
import LoadingSpinner from '../components/ui/LoadingSpinner';

const EmployeesPage = () => {
  const toast = useToast();
  const [employees, setEmployees] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [department, setDepartment] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => clearTimeout(timer);
  }, [search]);

  const fetchEmployees = useCallback(async () => {
    setLoading(true);
    try {
      const params = {};
      if (debouncedSearch) params.search = debouncedSearch;
      if (department) params.department = department;
      const res = await getEmployees(params);
      setEmployees(res.data.employees);
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to load employees'));
    } finally {
      setLoading(false);
    }
  }, [debouncedSearch, department, toast]);

  useEffect(() => {
    fetchEmployees();
  }, [fetchEmployees]);

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await deleteEmployee(deleteTarget._id);
      toast.success('Employee deleted successfully');
      setDeleteTarget(null);
      fetchEmployees();
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to delete employee'));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-semibold text-slate-900">All Employees</h2>
          <p className="text-sm text-slate-500">Search, filter, and manage employee records</p>
        </div>
        <Link to="/employees/new" className="btn-primary">
          <Plus className="h-4 w-4" />
          Add Employee
        </Link>
      </div>

      <div className="card">
        <div className="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              className="input pl-10"
              placeholder="Search by name, email, ID, designation..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="relative sm:w-56">
            <Filter className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <select
              className="input appearance-none pl-10"
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
            >
              <option value="">All Departments</option>
              {DEPARTMENTS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center py-16">
            <LoadingSpinner size="lg" label="Loading employees..." />
          </div>
        ) : (
          <>
            <EmployeeTable employees={employees} onDelete={setDeleteTarget} />
            <div className="border-t border-slate-200 px-5 py-3 text-sm text-slate-500">
              Showing {employees.length} employee{employees.length !== 1 ? 's' : ''}
            </div>
          </>
        )}
      </div>

      <ConfirmModal
        open={!!deleteTarget}
        title="Delete employee?"
        message={
          deleteTarget
            ? `This will permanently remove ${deleteTarget.fullName} (${deleteTarget.employeeId}) from the system.`
            : ''
        }
        confirmLabel="Delete"
        danger
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};

export default EmployeesPage;
