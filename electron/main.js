import { app, BrowserWindow, dialog, Menu, shell, utilityProcess } from 'electron';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/*
 * StreamChat desktop app. It runs the same server as `npm start` in its own process (so a busy chat
 * can never slow the window down) and shows it in a window. OBS connects to that server, so the overlay URLs are http://127.0.0.1:<port>/chat and
 * /focused, same as in development. The port is fixed because the window's saved settings are tied
 * to the address; set STREAMCHAT_PORT to change it.
 */
const HOST = '127.0.0.1';
const PORT = Number(process.env.STREAMCHAT_PORT) || 5757;
const ORIGIN = `http://${HOST}:${PORT}`;
const SERVER = path.join(path.dirname(fileURLToPath(import.meta.url)), '../build/index.js');

/** Resolves true if nothing is listening on the port yet. */
const portIsFree = () =>
	new Promise((resolve) => {
		const probe = net.createServer();
		probe.once('error', () => resolve(false));
		probe.listen(PORT, HOST, () => probe.close(() => resolve(true)));
	});

let win;
let server;
let serverReady = false;
let quitting = false;

/** Starts the server in a separate process and resolves once it accepts connections. */
function startServer() {
	return new Promise((resolve, reject) => {
		server = utilityProcess.fork(SERVER, [], {
			env: { ...process.env, HOST, PORT: String(PORT) },
			serviceName: 'StreamChat server',
			stdio: 'inherit'
		});
		server.on('exit', (code) => {
			if (!serverReady) return reject(new Error(`The server exited with code ${code}.`));
			if (quitting) return;
			dialog.showErrorBox('StreamChat', `The server stopped unexpectedly (code ${code}).`);
			app.quit();
		});
		const deadline = Date.now() + 15_000;
		const probe = () => {
			const socket = net.connect(PORT, HOST);
			socket.once('connect', () => {
				socket.destroy();
				serverReady = true;
				resolve();
			});
			socket.once('error', () => {
				socket.destroy();
				if (Date.now() < deadline) setTimeout(probe, 100);
				else reject(new Error('The server did not start in time.'));
			});
		};
		probe();
	});
}

function openWindow() {
	win = new BrowserWindow({
		width: 1100,
		height: 720,
		minWidth: 640,
		minHeight: 420,
		backgroundColor: '#000000',
		autoHideMenuBar: true,
		title: 'StreamChat',
		// The page draws its own title bar (see TitleBar.svelte); the system only draws the window buttons.
		titleBarStyle: 'hidden',
		titleBarOverlay: { color: '#000000', symbolColor: '#ffffff', height: 40 }
	});
	// Links to other sites open in the normal browser, and the window never navigates away from the app.
	win.webContents.setWindowOpenHandler(({ url }) => {
		// Chat links end up here: hand only web addresses to the system, never file: or app schemes.
		if (/^https?:\/\//i.test(url)) shell.openExternal(url);
		return { action: 'deny' };
	});
	win.webContents.on('will-navigate', (e, url) => {
		if (new URL(url).origin !== ORIGIN) e.preventDefault();
	});
	win.on('closed', () => (win = undefined));
	win.loadURL(ORIGIN);
}

if (!app.requestSingleInstanceLock()) {
	app.quit();
} else {
	app.on('second-instance', () => {
		if (win?.isMinimized()) win.restore();
		win?.focus();
	});
	// The server is part of the app, so closing the window quits everything.
	app.on('window-all-closed', () => app.quit());
	app.on('before-quit', () => {
		quitting = true;
		server?.kill();
	});

	app.whenReady().then(async () => {
		if (process.platform !== 'darwin') Menu.setApplicationMenu(null);
		if (!(await portIsFree())) {
			dialog.showErrorBox('StreamChat', `Port ${PORT} is already in use, so the app can't start.\n\nClose whatever is using it, or set STREAMCHAT_PORT to another port.`);
			return app.quit();
		}
		try {
			await startServer();
		} catch (e) {
			dialog.showErrorBox('StreamChat', `The server failed to start.\n\n${e?.stack ?? e}`);
			return app.quit();
		}
		openWindow();
	});
}
