'use strict';

// Preview /dist locally: npm run serve [-- <port>]
const { serve } = require('./lib/server');
const { DIST } = require('./lib/assemble');

const port = Number(process.argv[2]) || 4173;
serve(DIST, port).then(({ url }) => {
  console.log(`Serving dist/ at ${url}/`);
}).catch((err) => {
  console.error(`Could not start server: ${err.message}`);
  process.exit(1);
});
