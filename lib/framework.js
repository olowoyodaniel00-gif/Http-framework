const http = require('http');
const url = require('url');
const { EventEmitter } = require('events');

class MicroHTTP extends EventEmitter {
  constructor() {
    super();
    this.routes = [];
    this.middlewares = [];
    this.errorHandler = null;
  }

  // Register Middleware
  use(fn) {
    this.middlewares.push(fn);
    return this;
  }

  // Register Error Handler
  onError(fn) {
    this.errorHandler = fn;
    return this;
  }

  // Helper to register HTTP methods
  _registerMethod(method, path, handler) {
    this.routes.push({ method: method.toUpperCase(), path, handler });
    return this;
  }

  get(path, handler) { return this._registerMethod('GET', path, handler); }
  post(path, handler) { return this._registerMethod('POST', path, handler); }
  put(path, handler) { return this._registerMethod('PUT', path, handler); }
  delete(path, handler) { return this._registerMethod('DELETE', path, handler); }

  // Start Server
  listen(port, callback) {
    const server = http.createServer(async (req, res) => {
      try {
        await this._handleRequest(req, res);
      } catch (err) {
        this._handleError(err, req, res);
      }
    });

    server.listen(port, callback);
  }

  async _handleRequest(req, res) {
    // 1. Parse URL
    const parsedUrl = url.parse(req.url, true);
    const { pathname, query } = parsedUrl;

    // 2. Attach Request/Response Abstractions
    const reqObj = {
      method: req.method,
      url: pathname,
      query,
      headers: req.headers,
      body: null
    };

    const resObj = {
      statusCode: 200,
      headers: { 'Content-Type': 'application/json' },
      _data: null,
      _sent: false,
      send: (data) => {
        if (resObj._sent) return;
        resObj._data = data;
        resObj._sent = true;
        res.writeHead(resObj.statusCode, resObj.headers);
        res.end(JSON.stringify(data));
      },
      json: (data, status = 200) => {
        resObj.statusCode = status;
        resObj.send(data);
      },
      status: (code) => {
        resObj.statusCode = code;
        return resObj;
      },
      end: () => {
        if (!resObj._sent) {
          res.writeHead(resObj.statusCode, resObj.headers);
          res.end();
        }
      }
    };

    // 3. Run Middleware
    for (const middleware of this.middlewares) {
      await middleware(reqObj, resObj, () => {});
      if (resObj._sent) return;
    }

    // 4. Route Matching
    const route = this._findRoute(reqObj.method, reqObj.url);
    
    if (!route) {
      resObj.status(404).json({ error: 'Not Found', message: 'Route not found' });
      return;
    }

    // 5. Execute Handler
    try {
      const result = await route.handler(reqObj, resObj, route.params);
      if (!resObj._sent && result !== undefined) {
        resObj.json(result);
      }
    } catch (err) {
      throw err;
    }
  }

  _findRoute(method, path) {
    const regexPattern = path.replace(/:(\w+)/g, '([^/]+)');
    const regex = new RegExp(`^${regexPattern}$`);
    
    for (const route of this.routes) {
      if (route.method === method) {
        const match = path.match(regex);
        if (match) {
          const params = {};
          const paramNames = path.match(/:(\w+)/g) || [];
          paramNames.forEach((name, index) => {
            params[name.replace(':', '')] = match[index + 1];
          });
          return { ...route, params };
        }
      }
    }
    return null;
  }

  _handleError(err, req, res) {
    console.error('Server Error:', err);
    if (this.errorHandler) {
      this.errorHandler(err, req, res);
    } else {
      res.status(500).json({ error: 'Internal Server Error', message: err.message });
    }
  }
}

module.exports = MicroHTTP;