// The local stand-in for Firebase, and pretend phones. Needs the emulators (see README.md).
import { createRequire } from 'node:module'; const q = createRequire('/home/user/fb/'), t = createRequire('/home/user/tools/');
const A = q('firebase/app'), D = q('firebase/database'), U = q('firebase/auth'); export const rtc = t('@roamhq/wrtc').RTCPeerConnection; let k = 0;
export const FB = () => { const n = 'app' + k++; return { ...D, ...U, initializeApp: c => A.initializeApp(c, n) }; };
export const CFG = { apiKey: 'local', projectId: 'demo-kin', databaseURL: 'http://127.0.0.1:9000?ns=demo-kin-default-rtdb' }, EMU = { host: '127.0.0.1', port: 9000, auth: 'http://127.0.0.1:9099' };
export const wait = ms => new Promise(r => setTimeout(r, ms)); export async function until(f, ms = 8000, what = '') { const t0 = Date.now(); for (;;) { const v = await f(); if (v) return v; if (Date.now() - t0 > ms) throw new Error('waited too long: ' + what); await wait(20); } }
export const raw = async (path, o = {}) => (await fetch(`http://127.0.0.1:9000/${path}.json?ns=demo-kin-default-rtdb`, { headers: { Authorization: 'Bearer owner' }, ...o })).json();
