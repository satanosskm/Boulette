export const ITEMS_HANDLING_FLAGS = {
    REMOTE_ALL: 7,
};

class ArchipelagoClient {
    constructor() {
        this.socket = null;
        this.data = {};
        this.dataPackage = null;
        this.items = {
            name: (game, id) => {
                if (this.dataPackage && this.dataPackage.games[game] && this.dataPackage.games[game].item_id_to_name) {
                    return this.dataPackage.games[game].item_id_to_name[id] || `Item ${id}`;
                }
                return `Item ${id}`;
            }
        };
        this.locations = {
            name: (game, id) => {
                if (this.dataPackage && this.dataPackage.games[game] && this.dataPackage.games[game].location_id_to_name) {
                    return this.dataPackage.games[game].location_id_to_name[id] || `Location ${id}`;
                }
                return `Location ${id}`;
            },
            check: (name) => {
                // Check in Boulette game by default
                const game = 'Boulette';
                const id = this.dataPackage && this.dataPackage.games[game] && this.dataPackage.games[game].location_name_to_id ? this.dataPackage.games[game].location_name_to_id[name] : null;
                if (id && this.socket && this.socket.readyState === WebSocket.OPEN) {
                    this.socket.send(JSON.stringify([{
                        cmd: 'LocationChecks',
                        locations: [id]
                    }]));
                }
            }
        };
        this.players = {
            alias: (id) => {
                if (this.data && this.data.players) {
                    const p = this.data.players.find(p => p.slot === id);
                    if (p) return p.alias || p.name;
                }
                return `Player ${id}`;
            },
            game: (id) => {
                if (this.data && this.data.players) {
                    const p = this.data.players.find(p => p.slot === id);
                    if (p) return p.game;
                }
                return 'Unknown';
            }
        };
        this.listeners = {
            'Connected': [],
            'Disconnected': [],
            'ReceivedItems': [],
            'RoomUpdate': [],
            'LocationInfo': [],
            'Error': [],
            'Log': [],
            'DataPackageReady': [],
            'PrintJSON': [],
        };
    }

    addListener(event, callback) {
        if (this.listeners[event]) this.listeners[event].push(callback);
    }

    _log(msg, type = 'system') {
        this.listeners['Log'].forEach(cb => cb(msg, type));
    }

    sync() {
        if (this.socket && this.socket.readyState === WebSocket.OPEN) {
            this.socket.send(JSON.stringify([{ cmd: 'Sync' }]));
        }
    }

    disconnect() {
        if (this.socket) {
            this.socket.close();
            this.socket = null;
        }
    }

    async connect({ hostname, port, game, name, password, items_handling }) {
        return new Promise((resolve, reject) => {
            let connectionResolved = false;
            const tryConnect = (useWss) => {
                const protocol = useWss ? 'wss' : 'ws';
                const url = `${protocol}://${hostname}:${port}`;
                this._log(`Tentative ${protocol.toUpperCase()}...`);
                
                try {
                    this.socket = new WebSocket(url);
                } catch (e) {
                    this._log(`Erreur WebSocket: ${e.message}`);
                    if (!connectionResolved) reject(e);
                    return;
                }

                this.socket.onopen = () => {
                    this._log("Canal ouvert. Identification...");
                };

                this.socket.onclose = () => {
                    this._log("Connexion perdue.", "system");
                    this.listeners['Disconnected'].forEach(cb => cb());
                    if (!connectionResolved) reject(new Error("Closed"));
                };

                this.socket.onmessage = (event) => {
                    let packets;
                    try {
                        packets = JSON.parse(event.data);
                    } catch (e) { return; }

                    packets.forEach(packet => {
                        if (packet.cmd === 'RoomInfo') {
                            this.socket.send(JSON.stringify([
                                { cmd: 'GetDataPackage' }, // Get all for name resolution
                                {
                                    cmd: 'Connect',
                                    password: password || "",
                                    game: game,
                                    name: name,
                                    uuid: Math.random().toString(36).substring(2),
                                    tags: [],
                                    version: { major: 0, minor: 6, build: 7, class: 'Version' },
                                    items_handling: items_handling
                                }
                            ]));
                        } else if (packet.cmd === 'DataPackage') {
                            this.dataPackage = { games: {} };
                            for (const [gName, gData] of Object.entries(packet.data.games)) {
                                this.dataPackage.games[gName] = {
                                    item_id_to_name: {},
                                    item_name_to_id: gData.item_name_to_id,
                                    location_id_to_name: {},
                                    location_name_to_id: gData.location_name_to_id
                                };
                                for (const [n, id] of Object.entries(gData.item_name_to_id)) {
                                    this.dataPackage.games[gName].item_id_to_name[id] = n;
                                }
                                for (const [n, id] of Object.entries(gData.location_name_to_id)) {
                                    this.dataPackage.games[gName].location_id_to_name[id] = n;
                                }
                            }
                            this._log("DataPackage synchronisé.");
                            this.listeners['DataPackageReady'].forEach(cb => cb());
                        } else if (packet.cmd === 'Connected') {
                            connectionResolved = true;
                            this.data = { ...packet };
                            let alias = name;
                            if (packet.players) {
                                const p = packet.players.find(p => p.slot === packet.slot);
                                if (p) alias = p.alias || p.name;
                            }
                            this.data.name = alias;
                            
                            this._log(`ID validé ! Bienvenue ${alias}.`, "success");
                            this.listeners['Connected'].forEach(cb => cb(this.data));
                            resolve(this.data);
                        } else if (packet.cmd === 'ReceivedItems') {
                            this.listeners['ReceivedItems'].forEach(cb => cb(packet));
                        } else if (packet.cmd === 'RoomUpdate') {
                            this.listeners['RoomUpdate'].forEach(cb => cb(packet));
                        } else if (packet.cmd === 'LocationInfo') {
                            this.listeners['LocationInfo'].forEach(cb => cb(packet));
                        } else if (packet.cmd === 'PrintJSON') {
                            this.listeners['PrintJSON'].forEach(cb => cb(packet));
                        } else if (packet.cmd === 'ConnectionRefused') {
                            const err = packet.errors.join(', ');
                            this._log(`Refusé: ${err}`, "fail");
                            if (!connectionResolved) reject(new Error(err));
                        }
                    });
                };

                this.socket.onerror = () => {
                    if (!connectionResolved && !useWss) {
                        this.socket.close();
                        tryConnect(true);
                    } else if (!connectionResolved) {
                        this._log("Serveur injoignable.");
                        reject(new Error("Unreachable"));
                    }
                };
            };

            const startWithWss = location.protocol === "https:";
            tryConnect(startWithWss);
        });
    }
}

export function createClient() {
    return new ArchipelagoClient();
}
