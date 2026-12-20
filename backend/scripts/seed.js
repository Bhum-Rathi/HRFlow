import env from '../config/env.js';
import { connectDB, disconnectDB } from '../config/db.js';
import User from '../models/User.js';
import Department from '../models/Department.js';
import Employee from '../models/Employee.js';

/**
 * Bootstraps an initial HR Admin account and optional starter departments
 * idempotently so running `npm run seed` multiple times is safe.
 */
const seed = async () => {
  if (!env.mongoUri) {
    throw new Error('MONGO_URI is required in backend/.env to run the seed script.');
  }
  if (!env.seedHrPassword || env.seedHrPassword.length < 8) {
    throw new Error(
      'SEED_HR_PASSWORD (at least 8 characters) must be set in backend/.env before seeding.'
    );
  }

  await connectDB();

  // 1. Ensure initial HR Admin user exists
  const hrEmail = env.seedHrEmail.toLowerCase();
  let hrUser = await User.findOne({ email: hrEmail });

  if (!hrUser) {
    hrUser = await User.create({
      name: env.seedHrName,
      email: hrEmail,
      password: env.seedHrPassword,
      role: 'hr',
      isActive: true,
    });
    console.log(`[seed] Created HR Admin account: ${hrEmail}`);
  } else {
    console.log(`[seed] HR Admin account already exists: ${hrEmail}`);
  }

  // 2. Seed starter departments if none exist yet
  const deptCount = await Department.countDocuments();
  let engDept;
  let hrDept;

  if (deptCount === 0) {
    const inserted = await Department.insertMany([
      {
        name: 'Engineering',
        description: 'Software development, infrastructure, and quality engineering.',
      },
      {
        name: 'Human Resources',
        description: 'Talent acquisition, people operations, and employee relations.',
      },
      {
        name: 'Product & Design',
        description: 'Product management, UX research, and interface design.',
      },
      {
        name: 'Operations',
        description: 'Business operations, finance coordination, and administration.',
      },
    ]);
    engDept = inserted[0];
    hrDept = inserted[1];
    console.log(`[seed] Created ${inserted.length} starter departments.`);
  } else {
    engDept = await Department.findOne({ name: 'Engineering' });
    hrDept = await Department.findOne({ name: 'Human Resources' });
    console.log(`[seed] Departments already present (${deptCount}), skipping starter inserts.`);
  }

  // 3. Seed one sample employee account only if employees collection is empty and --with-demo passed
  if (process.argv.includes('--with-demo') && (await Employee.countDocuments()) === 0 && engDept) {
    const demoEmail = 'aarav.sharma@hrflow.local';
    let demoUser = await User.findOne({ email: demoEmail });
    if (!demoUser) {
      demoUser = await User.create({
        name: 'Aarav Sharma',
        email: demoEmail,
        password: env.seedHrPassword,
        role: 'employee',
      });
    }

    const demoEmployee = await Employee.create({
      user: demoUser._id,
      employeeCode: 'EMP-1001',
      fullName: 'Aarav Sharma',
      email: demoEmail,
      phone: '+91 9876543210',
      department: engDept._id,
      designation: 'Software Engineer',
      joiningDate: new Date('2025-06-01'),
      status: 'Active',
      address: {
        street: '42 MG Road',
        city: 'Bengaluru',
        state: 'Karnataka',
        postalCode: '560001',
        country: 'India',
      },
    });

    if (hrDept) {
      // Keep HR department without forced head; assign Engineering head to demo employee
      engDept.head = demoEmployee._id;
      await engDept.save();
    }

    console.log(`[seed] Created demo employee account: ${demoEmail}`);
  }

  console.log('[seed] Seeding completed successfully.');
};

seed()
  .catch((err) => {
    console.error('[seed] Failed:', err.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await disconnectDB();
  });
