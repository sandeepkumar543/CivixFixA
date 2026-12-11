import { Department } from '../models/Department.js';
import { ApiError } from '../utils/apiError.js';
import { ApiResponse } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getDepartments = asyncHandler(async (req, res) => {
  const departments = await Department.find({ isActive: true })
    .populate('headWorker', 'name email phone')
    .sort({ name: 1 });

  return res.status(200).json(
    new ApiResponse(200, { departments }, 'Departments retrieved successfully')
  );
});

export const createDepartment = asyncHandler(async (req, res) => {
  const { name, code, description, contactPhone, headWorker } = req.body;

  if (!name || !code) {
    throw new ApiError(400, 'Department name and unique code are required');
  }

  const existing = await Department.findOne({
    $or: [{ name }, { code: code.toUpperCase() }]
  });

  if (existing) {
    throw new ApiError(400, 'Department with this name or code already exists');
  }

  const department = await Department.create({
    name,
    code: code.toUpperCase(),
    description: description || '',
    contactPhone: contactPhone || '',
    headWorker: headWorker || null
  });

  return res.status(201).json(
    new ApiResponse(201, { department }, 'Department created successfully')
  );
});

export const updateDepartment = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { name, description, contactPhone, headWorker } = req.body;

  const department = await Department.findById(id);
  if (!department) {
    throw new ApiError(404, 'Department not found');
  }

  if (name) department.name = name;
  if (description !== undefined) department.description = description;
  if (contactPhone !== undefined) department.contactPhone = contactPhone;
  if (headWorker !== undefined) department.headWorker = headWorker || null;

  await department.save();

  return res.status(200).json(
    new ApiResponse(200, { department }, 'Department updated successfully')
  );
});

export const deleteDepartment = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const department = await Department.findById(id);
  if (!department) {
    throw new ApiError(404, 'Department not found');
  }

  department.isActive = false;
  await department.save();

  return res.status(200).json(
    new ApiResponse(200, {}, 'Department deactivated successfully')
  );
});
