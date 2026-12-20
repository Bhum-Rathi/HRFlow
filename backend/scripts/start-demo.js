import crypto from 'node:crypto';
import { MongoMemoryServer } from 'mongodb-memory-server';

/**
 * Local demo launcher using an ephemeral in-memory MongoDB instance.
 * Intended strictly for quick local previews when no MongoDB server is installed.
 * All data resets when the process stops.
 */
const run = async () => {
  console.log('[demo] Starting temporary in-memory MongoDB...');
  const mongod = await MongoMemoryServer.create();
  const mongoUri = mongod.getUri('hrflow_demo');

  // Set runtime env before dynamically importing config/env.js and app.js
  process.env.NODE_ENV = process.env.NODE_ENV || 'development';
  process.env.PORT = process.env.PORT || '5000';
  process.env.CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173';
  process.env.APP_TIMEZONE = process.env.APP_TIMEZONE || 'Asia/Kolkata';
  process.env.MONGO_URI = mongoUri;
  if (!process.env.JWT_SECRET) {
    process.env.JWT_SECRET = crypto.randomBytes(48).toString('hex');
  }

  const [{ default: app }, { connectDB, disconnectDB }, { default: env }] = await Promise.all([
    import('../app.js'),
    import('../config/db.js'),
    import('../config/env.js'),
  ]);

  const [
    { default: User },
    { default: Department },
    { default: Employee },
    { default: LeaveRequest },
    { default: Attendance },
    { getDateKey, parseDateOnly },
  ] = await Promise.all([
    import('../models/User.js'),
    import('../models/Department.js'),
    import('../models/Employee.js'),
    import('../models/LeaveRequest.js'),
    import('../models/Attendance.js'),
    import('../utils/dateUtils.js'),
  ]);

  await connectDB();

  // Seed HR Admin account
  const hrEmail = 'hr@hrflow.local';
  const hrPassword = process.env.DEMO_HR_PASSWORD || 'DemoHr123!';
  const hrUser = await User.create({
    name: 'HR Administrator',
    email: hrEmail,
    password: hrPassword,
    role: 'hr',
  });

  // Seed departments
  const [eng, hrDept, design, ops] = await Department.insertMany([
    { name: 'Engineering', description: 'Software development, infrastructure, and QA.' },
    { name: 'Human Resources', description: 'Talent acquisition and people operations.' },
    { name: 'Product & Design', description: 'Product strategy, UX research, and design.' },
    { name: 'Operations', description: 'Finance coordination and business operations.' },
  ]);

  // Seed demo employee login + HR profiles
  const empPassword = process.env.DEMO_EMP_PASSWORD || 'DemoEmp123!';
  const empUser = await User.create({
    name: 'Aarav Sharma',
    email: 'aarav.sharma@hrflow.local',
    password: empPassword,
    role: 'employee',
  });

  const [aarav, priya, rohan] = await Employee.insertMany([
    {
      user: empUser._id,
      employeeCode: 'EMP-1001',
      fullName: 'Aarav Sharma',
      email: 'aarav.sharma@hrflow.local',
      phone: '+91 9876543210',
      department: eng._id,
      designation: 'Software Engineer',
      joiningDate: new Date('2025-06-01'),
      status: 'Active',
      address: { street: '42 MG Road', city: 'Bengaluru', state: 'Karnataka', postalCode: '560001', country: 'India' },
    },
    {
      employeeCode: 'EMP-1002',
      fullName: 'Priya Verma',
      email: 'priya.verma@hrflow.local',
      phone: '+91 9811122233',
      department: design._id,
      designation: 'Product Designer',
      joiningDate: new Date('2025-08-15'),
      status: 'Active',
      address: { street: '18 Indiranagar', city: 'Bengaluru', state: 'Karnataka', postalCode: '560038', country: 'India' },
    },
    {
      employeeCode: 'EMP-1003',
      fullName: 'Rohan Mehta',
      email: 'rohan.mehta@hrflow.local',
      phone: '+91 9822233344',
      department: ops._id,
      designation: 'Operations Analyst',
      joiningDate: new Date('2025-03-10'),
      status: 'Active',
      address: { street: '7 Park Street', city: 'Mumbai', state: 'Maharashtra', postalCode: '400001', country: 'India' },
    },
    {
      employeeCode: 'EMP-1004',
      fullName: 'Ananya Nair',
      email: 'ananya.nair@hrflow.local',
      phone: '+91 9844455566',
      department: hrDept._id,
      designation: 'Talent Partner',
      joiningDate: new Date('2024-11-04'),
      status: 'On Leave',
      address: { street: '90 Anna Salai', city: 'Chennai', state: 'Tamil Nadu', postalCode: '600002', country: 'India' },
    },
  ]);

  eng.head = aarav._id;
  await eng.save();

  // Seed sample leaves so dashboard widgets show real MongoDB data immediately
  await LeaveRequest.insertMany([
    {
      employee: aarav._id,
      leaveType: 'Casual Leave',
      startDate: parseDateOnly('2026-12-28'),
      endDate: parseDateOnly('2026-12-29'),
      totalDays: 2,
      reason: 'Year-end family travel.',
      status: 'Pending',
    },
    {
      employee: priya._id,
      leaveType: 'Sick Leave',
      startDate: parseDateOnly('2026-12-10'),
      endDate: parseDateOnly('2026-12-11'),
      totalDays: 2,
      reason: 'Recovering from seasonal flu.',
      status: 'Approved',
      reviewedBy: hrUser._id,
      reviewedAt: new Date('2026-12-09'),
    },
    {
      employee: rohan._id,
      leaveType: 'Other',
      startDate: parseDateOnly('2026-12-02'),
      endDate: parseDateOnly('2026-12-04'),
      totalDays: 3,
      reason: 'Personal paperwork trip.',
      status: 'Rejected',
      rejectionReason: 'Month-end operations close requires coverage.',
      reviewedBy: hrUser._id,
      reviewedAt: new Date('2026-11-29'),
    },
  ]);

  // Seed a past attendance record for Aarav so today's Check In button stays ready to test
  const yesterday = new Date(Date.now() - 24 * 60 * 60 * 1000);
  const yesterdayKey = getDateKey(yesterday);
  const checkIn = new Date(yesterday);
  checkIn.setUTCHours(4, 0, 0, 0);
  const checkOut = new Date(yesterday);
  checkOut.setUTCHours(12, 30, 0, 0);

  await Attendance.create({
    employee: aarav._id,
    dateKey: yesterdayKey,
    checkInTime: checkIn,
    checkOutTime: checkOut,
    totalHours: 8.5,
    status: 'Present',
  });

  const server = app.listen(env.port, () => {
    console.log('');
    console.log(`[demo] HRFlow API running at http://localhost:${env.port}`);
    console.log(`[demo] In-memory MongoDB active (data resets on stop).`);
    console.log(`[demo] HR Login:       ${hrEmail} / ${hrPassword}`);
    console.log(`[demo] Employee Login: aarav.sharma@hrflow.local / ${empPassword}`);
    console.log('');
  });

  const shutdown = async () => {
    console.log('\n[demo] Stopping server and in-memory MongoDB...');
    server.close(async () => {
      await disconnectDB();
      await mongod.stop();
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
};

run().catch((err) => {
  console.error('[demo] Failed to start:', err);
  process.exit(1);
});
