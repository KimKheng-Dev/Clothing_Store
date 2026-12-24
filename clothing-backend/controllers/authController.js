import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import db from '../models/index.js';
import { HttpError } from '../utils/httpError.js';

const SALT_ROUNDS = 10;

const buildSession = ({ id, email, full_name, role }, message) => ({
  token: jwt.sign({ id, email, role }, process.env.JWT_SECRET, { expiresIn: '1d' }),
  user: { id, email, role, full_name },
  message,
});

/** Employees are checked first, so a customer account can never block an admin's login. */
const findAccount = async (email) => {
  const employee = await db.Employee.findOne({ where: { email } });
  if (employee) return { record: employee, id: employee.employee_id, role: 'admin' };

  const customer = await db.Customer.findOne({ where: { email } });
  return customer && { record: customer, id: customer.customer_id, role: 'user' };
};

export const loginUser = async (req, res) => {
  const { email, password } = req.body;
  const account = await findAccount(email);

  // Same answer for both cases, so it does not reveal which emails are registered.
  if (!account || !(await bcrypt.compare(password, account.record.password_hash))) {
    throw new HttpError(401, 'Invalid email or password');
  }

  const { id, role, record } = account;
  res.json(buildSession({ id, role, email: record.email, full_name: record.full_name }, 'Login successful'));
};

export const registerUser = async (req, res) => {
  const { password, ...details } = req.body;
  if (await findAccount(details.email)) {
    throw new HttpError(409, 'Email already in use');
  }

  const customer = await db.Customer.create({
    ...details,
    password_hash: await bcrypt.hash(password, SALT_ROUNDS),
  });

  const { customer_id: id, email, full_name } = customer;
  res.status(201).json(buildSession({ id, email, full_name, role: 'user' }, 'Registration successful'));
};
