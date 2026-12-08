const NodeCache = require('node-cache');

const cache = new NodeCache({ stdTTL: 60 });
const HUBS_CACHE_KEY = 'hubs:all';

module.exports = { cache, HUBS_CACHE_KEY };
