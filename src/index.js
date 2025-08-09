// const express = require('express');
// const cors = require('cors');
// const client = require('prom-client');

// const register = new client.Registry();

// // Collect default metrics
// client.collectDefaultMetrics({
//     register: client.register
// })
// const app = express();

// const PORT=8088;

// app.use(cors());

// app.get('/data',(req,res)=>{
//     res.json({
//         message: 'Hello from the server!'
//     });
// });

// app.get('/metrics',async(req,res)=>{
//     res.setHeader('Content-Type', client.register.contentType);
//     const metrics = await client.register.metrics();
//     res.send(metrics)
// })
// app.listen(PORT,()=>{
//     console.log(`Server is running on port ${PORT}`)
// });

const express = require('express');
const cors = require('cors');
const client = require('prom-client');

const register = new client.Registry();

// Collect default metrics
client.collectDefaultMetrics({ register });

// Create custom metrics
const httpRequestDurationMicroseconds = new client.Histogram({
  name: 'http_request_duration_seconds',
  help: 'Duration of HTTP requests in seconds',
  labelNames: ['method', 'route', 'code'],
  buckets: [0.1, 0.3, 0.5, 0.7, 1, 3, 5, 7, 10] // buckets for response times
});

const customCounter = new client.Counter({
  name: 'custom_events_total',
  help: 'Total number of custom events',
  labelNames: ['event_type']
});

const activeUsersGauge = new client.Gauge({
  name: 'active_users',
  help: 'Number of active users'
});

// Register custom metrics
register.registerMetric(httpRequestDurationMicroseconds);
register.registerMetric(customCounter);
register.registerMetric(activeUsersGauge);

const app = express();
const PORT = 8088;

app.use(cors());

// Add middleware to track request duration
app.use((req, res, next) => {
  const end = httpRequestDurationMicroseconds.startTimer();
  res.on('finish', () => {
    end({ method: req.method, route: req.route?.path || req.path, code: res.statusCode });
  });
  next();
});

app.get('/data', (req, res) => {
  // Increment counter for this specific endpoint
  customCounter.inc({ event_type: 'data_endpoint_call' });
  
  // Simulate active users
  activeUsersGauge.set(Math.floor(Math.random() * 100));
  
  res.json({
    message: 'Hello from the server!'
  });
});

app.get('/metrics', async (req, res) => {
  res.setHeader('Content-Type', register.contentType);
  const metrics = await register.metrics();
  res.send(metrics);
});

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});