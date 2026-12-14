// `npm start`: the production server on its own, without the desktop window.
// adapter-node would listen on every network interface by default, which would let anyone on the
// network drive the overlays; keep it on this computer unless HOST says otherwise.
process.env.HOST ||= '127.0.0.1';
process.env.PORT ||= '5757';
await import('../build/index.js');
