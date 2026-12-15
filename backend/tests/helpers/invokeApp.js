import { EventEmitter } from 'node:events';
import { Duplex } from 'node:stream';

/**
 * In-process Express request dispatcher (executes full middleware + router pipeline
 * without binding TCP ports, allowing sandboxed test execution).
 */
export function invokeApp(app, { method = 'GET', url = '/', headers = {}, body = undefined, cookies = [] }) {
  return new Promise((resolve, reject) => {
    const rawBody = body !== undefined ? Buffer.from(JSON.stringify(body), 'utf8') : null;

    const reqHeaders = {};
    for (const [k, v] of Object.entries(headers)) {
      reqHeaders[k.toLowerCase()] = v;
    }
    if (rawBody) {
      reqHeaders['content-type'] = reqHeaders['content-type'] || 'application/json';
      reqHeaders['content-length'] = String(rawBody.length);
    }
    if (cookies.length > 0) {
      reqHeaders.cookie = cookies.join('; ');
    }

    const socket = new Duplex({
      read() {},
      write(_chunk, _encoding, cb) {
        cb();
      },
    });
    socket.remoteAddress = '127.0.0.1';

    const req = new Duplex({
      read() {
        if (rawBody) {
          this.push(rawBody);
        }
        this.push(null);
      },
    });
    req.method = method.toUpperCase();
    req.url = url;
    req.originalUrl = url;
    req.headers = reqHeaders;
    req.socket = socket;
    req.connection = socket;
    req.httpVersion = '1.1';
    req.httpVersionMajor = 1;
    req.httpVersionMinor = 1;

    const resHeaders = {};
    const chunks = [];
    const res = new EventEmitter();
    res.statusCode = 200;
    res.headersSent = false;
    res.locals = {};
    res.socket = socket;

    res.setHeader = (name, value) => {
      resHeaders[name.toLowerCase()] = value;
    };
    res.getHeader = (name) => resHeaders[name.toLowerCase()];
    res.getHeaders = () => ({ ...resHeaders });
    res.hasHeader = (name) => name.toLowerCase() in resHeaders;
    res.removeHeader = (name) => {
      delete resHeaders[name.toLowerCase()];
    };
    res.writeHead = (statusCode, headersObj) => {
      res.statusCode = statusCode;
      if (headersObj) {
        for (const [k, v] of Object.entries(headersObj)) {
          res.setHeader(k, v);
        }
      }
      res.headersSent = true;
      return res;
    };
    res.write = (chunk) => {
      if (chunk) {
        chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk)));
      }
      return true;
    };
    res.end = (chunk) => {
      if (chunk) {
        chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk)));
      }
      res.headersSent = true;
      const text = Buffer.concat(chunks).toString('utf8');
      let parsedBody = text;
      const ct = String(resHeaders['content-type'] || '');
      if (ct.includes('application/json') && text) {
        try {
          parsedBody = JSON.parse(text);
        } catch {
          // keep text
        }
      }
      res.emit('finish');
      resolve({
        status: res.statusCode,
        headers: resHeaders,
        body: parsedBody,
      });
    };

    app.handle(req, res, (err) => {
      if (err) reject(err);
    });
  });
}
