const MicroHTTP = require('./lib/framework');
const store = require('./lib/store');
const itemsRoutes = require('./routes/items');

// Initialize the framework
const app = new MicroHTTP();

// Middleware: Body Parser
app.use((req, res, next) => {
  let body = '';
  
  req.on('data', chunk => {
    body += chunk.toString();
  });
  
  req.on('end', () => {
    try {
      if (body) {
        req.body = JSON.parse(body);
      }
    } catch (err) {
      req.body = null;
    }
    next();
  });
  
  // Handle empty body
  req.on('end', () => {
    if (!req.body) req.body = {};
    next();
  });
});

// Middleware: Logger
app.use((req, res, next) => {
  console.log(`${req.method} ${req.url}`);
  next();
});

// Error Handler Middleware
app.onError((err, req, res) => {
  console.error('Error:', err.message);
  res.status(500).json({
    error: 'Internal Server Error',
    message: err.message,
    timestamp: new Date().toISOString()
  });
});

// Register Routes
app.get('/items', itemsRoutes.getAllItems);
app.get('/items/:id', itemsRoutes.getItemById);
app.post('/items', itemsRoutes.createItem);
app.put('/items/:id', itemsRoutes.updateItem);
app.delete('/items/:id', itemsRoutes.deleteItem);

// Health Check Endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Start Server
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🚀 Inventory API Server running on http://localhost:${PORT}`);
  console.log(`📁 Data stored in: items.json`);
});