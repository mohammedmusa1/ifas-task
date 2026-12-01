/**
 * Seed script – creates a default admin user and sample employees.
 * Usage: npm run seed  (requires .env with MONGODB_URI)
 */
require('dotenv').config();

const mongoose = require('mongoose');
const User = require('../src/models/User');
const Employee = require('../src/models/Employee');

const ADMIN = {
  name: 'Admin User',
  email: 'admin@ems.com',
  password: 'Admin@123',
  role: 'admin',
};

const SAMPLE_EMPLOYEES = [
  {
    employeeId: 'EMP001',
    fullName: 'Aisha Khan',
    email: 'aisha.khan@company.com',
    phone: '+91 98765 43210',
    department: 'Engineering',
    designation: 'Senior Software Engineer',
    joiningDate: '2022-03-15',
    salary: 1200000,
    status: 'Active',
  },
  {
    employeeId: 'EMP002',
    fullName: 'Rohan Mehta',
    email: 'rohan.mehta@company.com',
    phone: '+91 91234 56789',
    department: 'Product',
    designation: 'Product Manager',
    joiningDate: '2021-08-01',
    salary: 1400000,
    status: 'Active',
  },
  {
    employeeId: 'EMP003',
    fullName: 'Priya Sharma',
    email: 'priya.sharma@company.com',
    phone: '+91 99887 76655',
    department: 'Human Resources',
    designation: 'HR Manager',
    joiningDate: '2020-01-20',
    salary: 950000,
    status: 'Active',
  },
  {
    employeeId: 'EMP004',
    fullName: 'Vikram Patel',
    email: 'vikram.patel@company.com',
    phone: '+91 90123 45678',
    department: 'Finance',
    designation: 'Financial Analyst',
    joiningDate: '2023-06-10',
    salary: 850000,
    status: 'On Leave',
  },
  {
    employeeId: 'EMP005',
    fullName: 'Sneha Reddy',
    email: 'sneha.reddy@company.com',
    phone: '+91 97654 32109',
    department: 'Marketing',
    designation: 'Marketing Lead',
    joiningDate: '2022-11-05',
    salary: 1100000,
    status: 'Active',
  },
  {
    employeeId: 'EMP006',
    fullName: 'Arjun Nair',
    email: 'arjun.nair@company.com',
    phone: '+91 93456 78901',
    department: 'Sales',
    designation: 'Sales Executive',
    joiningDate: '2024-02-12',
    salary: 700000,
    status: 'Inactive',
  },
];

const seed = async () => {
  try {
    if (!process.env.MONGODB_URI) {
      throw new Error('MONGODB_URI is not set in .env');
    }

    await mongoose.connect(process.env.MONGODB_URI);
    console.log('Connected to MongoDB');

    const existingAdmin = await User.findOne({ email: ADMIN.email });
    if (existingAdmin) {
      console.log('Admin already exists:', ADMIN.email);
    } else {
      await User.create(ADMIN);
      console.log('Admin created:', ADMIN.email, '/', ADMIN.password);
    }

    for (const emp of SAMPLE_EMPLOYEES) {
      const exists = await Employee.findOne({
        $or: [{ employeeId: emp.employeeId }, { email: emp.email }],
      });
      if (exists) {
        console.log('Skip existing employee:', emp.employeeId);
      } else {
        await Employee.create(emp);
        console.log('Created employee:', emp.employeeId, emp.fullName);
      }
    }

    console.log('Seed completed successfully.');
    process.exit(0);
  } catch (error) {
    console.error('Seed failed:', error.message);
    process.exit(1);
  }
};

seed();
