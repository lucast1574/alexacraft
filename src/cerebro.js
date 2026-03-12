const mineflayer = require('mineflayer');

let bot;
let minandoActivo = false;
let bloquesDesdeAntorcha = 0;

const estados = {
    DISCONNECTED: 'OFF',
    IDLE: 'ESPERANDO_EQUIPO', // Entró al server pero no tiene nada
    READY: 'LISTO',           // Tiene pico y antorchas
    MINING: 'MINANDO'
};

let estadoActual = estados.DISCONNECTED;

const botControl = {
    spawn: (config) => {
        bot = mineflayer.createBot({
            host: 'localhost',
            port: parseInt(config.port),
            username: config.username
        });

        bot.on('spawn', () => {
            estadoActual = estados.IDLE;
            bot.chat("Alexa conectada. Tráeme a la mina y dame mi equipo.");
        });

        // Evento: Alexa recoge algo del suelo
        bot.on('playerCollect', (collector) => {
            if (collector.username === bot.username) {
                setTimeout(() => {
                    const tienePico = bot.inventory.items().some(i => i.name.includes('pickaxe'));
                    const tieneAntorchas = bot.inventory.items().some(i => i.name.includes('torch'));

                    if (tienePico && tieneAntorchas) {
                        bot.chat("¡Equipo recibido! Ya tengo picos y antorchas. Lista para trabajar.");
                        estadoActual = estados.READY;
                    }
                }, 500);
            }
        });

        bot.on('end', () => {
            estadoActual = estados.DISCONNECTED;
            setTimeout(() => botControl.spawn(config), 10000);
        });
    },

    venAlJugador: (owner) => {
        bot.chat(`/tp ${bot.username} ${owner}`);
        bot.chat("Ya estoy a tu lado. Suéltame el equipo (Q).");
        // Reiniciamos estado para obligar a verificar equipo
        estadoActual = estados.IDLE;
    },

    async loopMineria() {
        if (!minandoActivo || !bot) return;

        const pico = bot.inventory.items().find(i => i.name.includes('pickaxe'));
        const antorchas = bot.inventory.items().find(i => i.name.includes('torch'));

        if (!pico || !antorchas) {
            bot.chat("¡Se me acabó el material! Deteniendo minería.");
            minandoActivo = false;
            estadoActual = estados.IDLE;
            bot.setControlState('forward', false);
            return;
        }

        try {
            await bot.equip(pico, 'hand');
            await bot.look(bot.entity.yaw, 0, true);
            const block = bot.blockAtCursor(2);

            if (block && block.name !== 'air' && !['water', 'lava', 'bedrock'].includes(block.name)) {
                bot.setControlState('forward', false);
                await bot.dig(block);
                bloquesDesdeAntorcha++;

                if (bloquesDesdeAntorcha >= 5) {
                    await bot.equip(antorchas, 'hand');
                    const suelo = bot.blockAt(bot.entity.position.offset(0, -1, 0));
                    await bot.placeBlock(suelo, { x: 0, y: 1, z: 0 }).catch(() => { });
                    bloquesDesdeAntorcha = 0;
                    await bot.equip(pico, 'hand'); // Volver al pico
                }
            } else {
                bot.setControlState('forward', true);
            }
        } catch (e) { console.log("Error:", e.message); }

        setTimeout(() => this.loopMineria(), 300);
    },

    toggleMineria: () => {
        // Validación de seguridad
        const tienePico = bot.inventory.items().some(i => i.name.includes('pickaxe'));
        const tieneAntorchas = bot.inventory.items().some(i => i.name.includes('torch'));

        if (!tienePico || !tieneAntorchas) {
            bot.chat("No puedo minar. Me faltan picos o antorchas.");
            return false;
        }

        minandoActivo = !minandoActivo;
        if (minandoActivo) {
            estadoActual = estados.MINING;
            bot.chat("Iniciando minería en línea recta.");
            botControl.loopMineria();
        } else {
            estadoActual = estados.READY;
            bot.chat("Minería pausada.");
            bot.setControlState('forward', false);
        }
        return true;
    },

    entregarRecursos: async (owner) => {
        bot.chat(`/tp ${bot.username} ${owner}`);
        setTimeout(async () => {
            const items = bot.inventory.items();
            for (const item of items) {
                await bot.tossStack(item);
            }
            bot.chat("Hecho. Aquí tienes todo lo que encontré.");
        }, 1200);
    }
};

module.exports = { botControl, getEstado: () => estadoActual };