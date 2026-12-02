module.exports={PORT:process.env.PORT||3000,
// Comma-separated allowed frontend origins (no trailing slash). '*' only for local dev.
ORIGIN:(process.env.FRONTEND_URL||'*').replace(/\/+(,|$)/g,'$1'),TICK:30,LEN:6000,HALF:260};
