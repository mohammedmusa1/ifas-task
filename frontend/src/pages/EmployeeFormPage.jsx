import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { createEmployee, getEmployee, updateEmployee } from '../api/employees';
import { useToast } from '../context/ToastContext';
import {
  DEPARTMENTS,
  STATUSES,
  getErrorMessage,
  toInputDate,
} from '../utils/constants';
import LoadingSpinner from '../components/ui/LoadingSpinner';

const emptyForm = {
  employeeId: '',
  fullName: '',
  email: '',
  phone: '',
  department: '',
  designation: '',
  joiningDate: '',
  salary: '',
  status: 'Active',
};

const EmployeeFormPage = () => {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();
  const toast = useToast();

  const [form, setForm] = useState(emptyForm);
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!isEdit) return;

    const load = async () => {
      setLoading(true);
      try {
        const res = await getEmployee(id);
        const emp = res.data.employee;
        setForm({
          employeeId: emp.employeeId || '',
          fullName: emp.fullName || '',
          email: emp.email || '',
          phone: emp.phone || '',
          department: emp.department || '',
          designation: emp.designation || '',
          joiningDate: toInputDate(emp.joiningDate),
          salary: emp.salary ?? '',
          status: emp.status || 'Active',
        });
      } catch (error) {
        toast.error(getErrorMessage(error, 'Failed to load employee'));
        navigate('/employees');
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [id, isEdit, navigate, toast]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);

    const payload = {
      ...form,
      salary: Number(form.salary),
      employeeId: form.employeeId.trim().toUpperCase(),
    };

    try {
      if (isEdit) {
        await updateEmployee(id, payload);
        toast.success('Employee updated successfully');
      } else {
        await createEmployee(payload);
        toast.success('Employee created successfully');
      }
      navigate('/employees');
    } catch (error) {
      toast.error(getErrorMessage(error, 'Failed to save employee'));
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center py-20">
        <LoadingSpinner size="lg" label="Loading employee..." />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <Link
          to="/employees"
          className="mb-3 inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-800"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to employees
        </Link>
        <h2 className="text-xl font-semibold text-slate-900">
          {isEdit ? 'Edit Employee' : 'Add Employee'}
        </h2>
        <p className="text-sm text-slate-500">
          {isEdit ? 'Update employee details below.' : 'Fill in the details to create a new record.'}
        </p>
      </div>

      <form onSubmit={handleSubmit} className="card p-5 sm:p-6">
        <div className="grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="employeeId" className="label">
              Employee ID
            </label>
            <input
              id="employeeId"
              name="employeeId"
              className="input uppercase"
              value={form.employeeId}
              onChange={handleChange}
              placeholder="EMP007"
              required
            />
          </div>

          <div>
            <label htmlFor="fullName" className="label">
              Full Name
            </label>
            <input
              id="fullName"
              name="fullName"
              className="input"
              value={form.fullName}
              onChange={handleChange}
              placeholder="Jane Doe"
              required
            />
          </div>

          <div>
            <label htmlFor="email" className="label">
              Email
            </label>
            <input
              id="email"
              name="email"
              type="email"
              className="input"
              value={form.email}
              onChange={handleChange}
              placeholder="jane@company.com"
              required
            />
          </div>

          <div>
            <label htmlFor="phone" className="label">
              Phone
            </label>
            <input
              id="phone"
              name="phone"
              className="input"
              value={form.phone}
              onChange={handleChange}
              placeholder="+91 98765 43210"
              required
            />
          </div>

          <div>
            <label htmlFor="department" className="label">
              Department
            </label>
            <select
              id="department"
              name="department"
              className="input"
              value={form.department}
              onChange={handleChange}
              required
            >
              <option value="">Select department</option>
              {DEPARTMENTS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="designation" className="label">
              Designation
            </label>
            <input
              id="designation"
              name="designation"
              className="input"
              value={form.designation}
              onChange={handleChange}
              placeholder="Software Engineer"
              required
            />
          </div>

          <div>
            <label htmlFor="joiningDate" className="label">
              Joining Date
            </label>
            <input
              id="joiningDate"
              name="joiningDate"
              type="date"
              className="input"
              value={form.joiningDate}
              onChange={handleChange}
              required
            />
          </div>

          <div>
            <label htmlFor="salary" className="label">
              Salary (INR)
            </label>
            <input
              id="salary"
              name="salary"
              type="number"
              min="0"
              step="1000"
              className="input"
              value={form.salary}
              onChange={handleChange}
              placeholder="800000"
              required
            />
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="status" className="label">
              Status
            </label>
            <select
              id="status"
              name="status"
              className="input sm:max-w-xs"
              value={form.status}
              onChange={handleChange}
              required
            >
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="mt-8 flex flex-col-reverse gap-3 border-t border-slate-200 pt-5 sm:flex-row sm:justify-end">
          <Link to="/employees" className="btn-secondary text-center">
            Cancel
          </Link>
          <button type="submit" className="btn-primary" disabled={saving}>
            {saving ? <LoadingSpinner size="sm" /> : null}
            {saving ? 'Saving...' : isEdit ? 'Update Employee' : 'Create Employee'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default EmployeeFormPage;
