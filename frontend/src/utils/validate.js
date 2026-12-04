// Frontend validation - mirrors the Joi rules used by the backend.
export const isEmail = (v) => /^\S+@\S+\.\S+$/.test((v || '').trim());

export const validateRegister = ({ name, email, password, confirm }) => {
  const e = {};
  if (!name || name.trim().length < 2) e.name = 'Enter your name (at least 2 characters)';
  if (!isEmail(email)) e.email = 'Enter a valid email address';
  if (!password || password.length < 6) e.password = 'Password must be at least 6 characters';
  if (confirm !== password) e.confirm = 'Passwords do not match';
  return e;
};

export const validateLogin = ({ email, password }) => {
  const e = {};
  if (!isEmail(email)) e.email = 'Enter a valid email address';
  if (!password) e.password = 'Enter your password';
  return e;
};

export const validateDelivery = (d) => {
  const e = {};
  if (!d.name || d.name.trim().length < 2) e.name = 'Enter the receiver name';
  if (!d.phone || d.phone.trim().length < 7 || d.phone.trim().length > 20) e.phone = 'Enter a valid phone number (7-20 characters)';
  if (!d.line1 || d.line1.trim().length < 3) e.line1 = 'Enter the street address';
  if (!d.city || d.city.trim().length < 2) e.city = 'Enter the city';
  if (!d.state || d.state.trim().length < 2) e.state = 'Enter the state';
  if (!d.pincode || d.pincode.trim().length < 3) e.pincode = 'Enter the pincode';
  return e;
};

export const validateProduct = (p) => {
  const e = {};
  if (!p.name || p.name.trim().length < 2) e.name = 'Name must be at least 2 characters';
  if (!p.description || p.description.trim().length < 5) e.description = 'Description must be at least 5 characters';
  if (!(Number(p.price) > 0)) e.price = 'Price must be greater than 0';
  if (!p.category) e.category = 'Choose a category';
  if (p.stock === '' || !Number.isInteger(Number(p.stock)) || Number(p.stock) < 0) e.stock = 'Stock must be a whole number, 0 or more';
  if (p.imageUrl && !/^https?:\/\/\S+$/.test(p.imageUrl.trim())) e.imageUrl = 'Image must be an http(s) link';
  return e;
};
