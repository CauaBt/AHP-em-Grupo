function log(message, meta = {}) {
  const timestamp = new Date().toISOString();
  console.log(`[${timestamp}] ${message}`, meta);
}

function error(message, meta = {}) {
  const timestamp = new Date().toISOString();
  console.error(`[${timestamp}] ${message}`, meta);
}

module.exports = { log, error };
