const express = require('express');
const morgan = require('morgan');
const os = require('node:os');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(morgan('combined'));
app.get('/', (req, res) =>
  res.json({
    message: 'Hello world from express-02-docker',
    version: process.env.APP_VERSION || 'dev',
    node: process.version,
    user: os.userInfo().username,
    hostname: os.hostname(),
  })
);
app.get('/health', (req, res) => res.json({ status: 'ok' }));

const server = app.listen(PORT, '0.0.0.0', () => console.log(`listening on ${PORT}`));
process.on('SIGTERM', () => server.close(() => process.exit(0)));