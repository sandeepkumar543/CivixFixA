import { User } from '../models/User.js';
import { ApiError } from '../utils/apiError.js';
import { ApiResponse } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { ROLES } from '../constants/roles.js';

export const getUsers = asyncHandler(async (req, res) => {
  const { role, search, page = 1, limit = 20 } = req.query;

  const query = {};
  if (role) query.role = role;
  if (search) {
    query.$or = [
      { name: { $regex: search, $options: 'i' } },
      { email: { $regex: search, $options: 'i' } }
    ];
  }

  const skip = (Number(page) - 1) * Number(limit);

  const [users, total] = await Promise.all([
    User.find(query)
      .populate('department')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(Number(limit)),
    User.countDocuments(query)
  ]);

  return res.status(200).json(
    new ApiResponse(
      200,
      { users, total, page: Number(page), pages: Math.ceil(total / Number(limit)) },
      'Users retrieved successfully'
    )
  );
});

export const createWorker = asyncHandler(async (req, res) => {
  const { name, email, password, phone, departmentId } = req.body;

  if (!name || !email || !password || !departmentId) {
    throw new ApiError(400, 'Name, email, password, and departmentId are required');
  }

  const existing = await User.findOne({ email });
  if (existing) {
    throw new ApiError(400, 'User with this email already exists');
  }

  const worker = await User.create({
    name,
    email,
    password,
    phone: phone || '',
    role: ROLES.WORKER,
    department: departmentId
  });

  const workerObj = worker.toObject();
  delete workerObj.password;

  return res.status(201).json(
    new ApiResponse(201, { worker: workerObj }, 'Worker account created successfully')
  );
});

export const getWorkersByDepartment = asyncHandler(async (req, res) => {
  const { departmentId } = req.query;
  const query = { role: ROLES.WORKER, isActive: true };
  if (departmentId) query.department = departmentId;

  const workers = await User.find(query).populate('department');

  return res.status(200).json(
    new ApiResponse(200, { workers }, 'Workers list retrieved successfully')
  );
});

export const toggleUserStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const user = await User.findById(id);
  if (!user) {
    throw new ApiError(404, 'User not found');
  }

  user.isActive = !user.isActive;
  await user.save();

  return res.status(200).json(
    new ApiResponse(
      200,
      { user },
      `User account ${user.isActive ? 'activated' : 'deactivated'} successfully`
    )
  );
});
