const fs = require('fs');
const path = require('path');

const DATA_FILE = path.join(__dirname, '..', 'items.json');

class Store {
  constructor() {
    this.ensureFileExists();
  }

  ensureFileExists() {
    if (!fs.existsSync(DATA_FILE)) {
      fs.writeFileSync(DATA_FILE, JSON.stringify([]), 'utf8');
    }
  }

  _read() {
    try {
      const data = fs.readFileSync(DATA_FILE, 'utf8');
      return JSON.parse(data);
    } catch (err) {
      console.error('Error reading data file:', err);
      return [];
    }
  }

  _write(items) {
    try {
      fs.writeFileSync(DATA_FILE, JSON.stringify(items, null, 2), 'utf8');
    } catch (err) {
      console.error('Error writing data file:', err);
      throw new Error('Failed to persist data');
    }
  }

  getAll() {
    return this._read();
  }

  getById(id) {
    const items = this._read();
    return items.find(item => item.id === id) || null;
  }

  create(item) {
    const items = this._read();
    const newItem = {
      id: Date.now().toString(),
      ...item,
      createdAt: new Date().toISOString()
    };
    items.push(newItem);
    this._write(items);
    return newItem;
  }

  update(id, updates) {
    const items = this._read();
    const index = items.findIndex(item => item.id === id);
    
    if (index === -1) return null;

    items[index] = { ...items[index], ...updates, updatedAt: new Date().toISOString() };
    this._write(items);
    return items[index];
  }

  delete(id) {
    const items = this._read();
    const initialLength = items.length;
    const newItems = items.filter(item => item.id !== id);
    
    if (newItems.length === initialLength) return false;

    this._write(newItems);
    return true;
  }
}

module.exports = new Store();