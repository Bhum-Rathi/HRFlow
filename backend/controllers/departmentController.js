import Department from '../models/Department.js';
import Employee from '../models/Employee.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { assertObjectId, requireFields } from '../middleware/validateMiddleware.js';

/**
 * @desc    List all departments with employee counts and head details
 * @route   GET /api/v1/departments
 * @access  Authenticated
 */
export const getDepartments = asyncHandler(async (_req, res) => {
  const departments = await Department.aggregate([
    {
      $lookup: {
        from: 'employees',
        localField: '_id',
        foreignField: 'department',
        as: 'members',
      },
    },
    {
      $lookup: {
        from: 'employees',
        localField: 'head',
        foreignField: '_id',
        as: 'headDoc',
      },
    },
    {
      $project: {
        _id: 1,
        name: 1,
        description: 1,
        employeeCount: { $size: '$members' },
        head: {
          $cond: {
            if: { $gt: [{ $size: '$headDoc' }, 0] },
            then: {
              _id: { $arrayElemAt: ['$headDoc._id', 0] },
              fullName: { $arrayElemAt: ['$headDoc.fullName', 0] },
              email: { $arrayElemAt: ['$headDoc.email', 0] },
              employeeCode: { $arrayElemAt: ['$headDoc.employeeCode', 0] },
            },
            else: null,
          },
        },
        createdAt: 1,
        updatedAt: 1,
      },
    },
    { $sort: { name: 1 } },
  ]);

  sendSuccess(res, 200, 'Departments retrieved successfully.', departments);
});

/**
 * @desc    Create a new department
 * @route   POST /api/v1/departments
 * @access  HR
 */
export const createDepartment = asyncHandler(async (req, res) => {
  requireFields(req.body, ['name']);

  const name = String(req.body.name).trim();
  const description = String(req.body.description || '').trim();
  let head = null;

  if (req.body.head) {
    assertObjectId(String(req.body.head), 'department head employee ID');
    const employee = await Employee.findById(req.body.head);
    if (!employee) throw new ApiError(404, 'Selected department head does not exist.');
    head = employee._id;
  }

  const existing = await Department.findOne({ name }).collation({ locale: 'en', strength: 2 });
  if (existing) {
    throw new ApiError(409, 'A department with this name already exists.');
  }

  const department = await Department.create({ name, description, head });
  const populated = await Department.findById(department._id).populate(
    'head',
    'fullName email employeeCode'
  );

  sendSuccess(res, 201, 'Department created successfully.', {
    ...populated.toJSON(),
    employeeCount: 0,
  });
});

/**
 * @desc    Update department details or head
 * @route   PUT /api/v1/departments/:id
 * @access  HR
 */
export const updateDepartment = asyncHandler(async (req, res) => {
  assertObjectId(req.params.id, 'department ID');

  const department = await Department.findById(req.params.id);
  if (!department) {
    throw new ApiError(404, 'Department not found.');
  }

  if (req.body.name !== undefined) {
    const name = String(req.body.name).trim();
    if (name.length < 2) {
      throw new ApiError(400, 'Department name must be at least 2 characters.');
    }
    const existing = await Department.findOne({
      name,
      _id: { $ne: department._id },
    }).collation({ locale: 'en', strength: 2 });

    if (existing) {
      throw new ApiError(409, 'Another department with this name already exists.');
    }
    department.name = name;
  }

  if (req.body.description !== undefined) {
    department.description = String(req.body.description).trim();
  }

  if (req.body.head !== undefined) {
    if (!req.body.head) {
      department.head = null;
    } else {
      assertObjectId(String(req.body.head), 'department head employee ID');
      const employee = await Employee.findById(req.body.head);
      if (!employee) throw new ApiError(404, 'Selected department head does not exist.');
      department.head = employee._id;
    }
  }

  await department.save();

  const [populated, employeeCount] = await Promise.all([
    Department.findById(department._id).populate('head', 'fullName email employeeCode'),
    Employee.countDocuments({ department: department._id }),
  ]);

  sendSuccess(res, 200, 'Department updated successfully.', {
    ...populated.toJSON(),
    employeeCount,
  });
});

/**
 * @desc    Delete a department only when no employees are assigned to it
 * @route   DELETE /api/v1/departments/:id
 * @access  HR
 */
export const deleteDepartment = asyncHandler(async (req, res) => {
  assertObjectId(req.params.id, 'department ID');

  const department = await Department.findById(req.params.id);
  if (!department) {
    throw new ApiError(404, 'Department not found.');
  }

  const assignedCount = await Employee.countDocuments({ department: department._id });
  if (assignedCount > 0) {
    throw new ApiError(
      409,
      `Cannot delete "${department.name}" because ${assignedCount} employee(s) are still assigned to it. Reassign them first.`
    );
  }

  await department.deleteOne();

  sendSuccess(res, 200, 'Department deleted successfully.');
});
