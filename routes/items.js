const store = require('../lib/store');

// Validation Helper
const validateItem = (item) => {
  const errors = [];
  if (!item.name || typeof item.name !== 'string') errors.push('Name is required');
  if (typeof item.price !== 'number' || item.price < 0) errors.push('Valid price is required');
  if (!['s', 'm', 'l'].includes(item.size)) errors.push('Size must be s, m, or l');
  return errors;
};

// Create Item
const createItem = async (req, res) => {
  const { name, price, size } = req.body;
  const errors = validateItem({ name, price, size });

  if (errors.length > 0) {
    return res.status(400).json({ error: 'Validation Failed', details: errors });
  }

  const item = store.create({ name, price, size });
  return res.status(201).json({ message: 'Item created', data: item });
};

// Get All Items
const getAllItems = async (req, res) => {
  const items = store.getAll();
  return res.json({ count: items.length, data: items });
};

// Get One Item
const getItemById = async (req, res, params) => {
  const { id } = params;
  const item = store.getById(id);

  if (!item) {
    return res.status(404).json({ error: 'Not Found', message: 'Item not found' });
  }

  return res.json({ data: item });
};

// Update Item
const updateItem = async (req, res, params) => {
  const { id } = params;
  const { name, price, size } = req.body;
  
  const existing = store.getById(id);
  if (!existing) {
    return res.status(404).json({ error: 'Not Found', message: 'Item not found' });
  }

  const errors = validateItem({ name, price, size });
  if (errors.length > 0) {
    return res.status(400).json({ error: 'Validation Failed', details: errors });
  }

  const updatedItem = store.update(id, { name, price, size });
  return res.json({ message: 'Item updated', data: updatedItem });
};

// Delete Item
const deleteItem = async (req, res, params) => {
  const { id } = params;
  const success = store.delete(id);

  if (!success) {
    return res.status(404).json({ error: 'Not Found', message: 'Item not found' });
  }

  return res.json({ message: 'Item deleted', data: null });
};

module.exports = {
  createItem,
  getAllItems,
  getItemById,
  updateItem,
  deleteItem
};