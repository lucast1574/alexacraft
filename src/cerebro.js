const mineflayer = require('mineflayer');

let bot;
let minandoActivo = false;
let bloquesDesdeAntorcha = 0;
let yawMineria = 0;

const estados = {
    DISCONNECTED: 'OFF',
    IDLE: 'ESPERANDO_EQUIPO', // Entró al server pero no tiene nada
    READY: 'LISTO',           // Tiene pico y antorchas
    MINING: 'MINANDO'
};

let estadoActual = estados.DISCONNECTED;

const botControl = {
    spawn: (config) => {
        if (bot && bot.entity) {
            console.log("Alexa ya está en el juego.");
            return false;
        }

        bot = mineflayer.createBot({
            host: 'localhost',
            port: parseInt(config.port),
            username: config.username
        });

        bot.on('spawn', () => {
            estadoActual = estados.IDLE;
            // Configuraciones de supervivencia y protección
            bot.chat(`/gamemode survival ${bot.username}`);
            bot.chat(`/gamerule keepInventory true`);
            bot.chat(`/effect give ${bot.username} saturation infinite 255 true`);
            
            bot.chat("Alexa conectada. Protecciones activadas.");
        });

        bot.on('end', () => {
            estadoActual = estados.DISCONNECTED;
            bot = null;
            setTimeout(() => {
                if (!bot) botControl.spawn(config);
            }, 10000);
        });

        return true;
    },

    venAlJugador: (owner) => {
        if (!bot) return;
        minandoActivo = false;
        bot.clearControlStates();
        bot.chat(`/tp ${bot.username} ${owner}`);
        estadoActual = estados.IDLE;
    },

    async buscarYMinarMenas(posInicial = null) {
        if (!bot || !minandoActivo) return;

        const esMena = (block) => {
            if (!block) return false;
            const n = block.name.toLowerCase();
            return (n.includes('ore') || n.includes('amethyst') || n.includes('debris')) && n !== 'air';
        };

        const pico = bot.inventory.items().find(i => i.name.includes('pickaxe'));
        if (!pico) return;

        // Si no hay posición inicial, chequear el perímetro inmediato de 1 bloque
        if (!posInicial) {
            const dx = Math.round(-Math.sin(yawMineria));
            const dz = Math.round(-Math.cos(yawMineria));
            const rx = -dz; const rz = dx;
            const lx = dz; const lz = -dx;

            const botPos = bot.entity.position.floored();
            const chequeos = [
                botPos.offset(rx, 0, rz), botPos.offset(rx, 1, rz),
                botPos.offset(lx, 0, lz), botPos.offset(lx, 1, lz),
                botPos.offset(0, 2, 0)
            ];

            for (const pos of chequeos) {
                const bloque = bot.blockAt(pos);
                if (esMena(bloque)) {
                    await this.buscarYMinarMenas(pos);
                }
            }
            return;
        }

        // Si hay una posición, minarla y buscar adyacentes (VEIN MINING)
        const bloqueObjetivo = bot.blockAt(posInicial);
        if (esMena(bloqueObjetivo)) {
            try {
                bot.setControlState('forward', false);
                await bot.equip(pico, 'hand');
                await bot.dig(bloqueObjetivo);
                
                // Buscar en las 6 direcciones adyacentes al bloque que acabamos de picar
                const direcciones = [
                    posInicial.offset(1, 0, 0), posInicial.offset(-1, 0, 0),
                    posInicial.offset(0, 1, 0), posInicial.offset(0, -1, 0),
                    posInicial.offset(0, 0, 1), posInicial.offset(0, 0, -1)
                ];

                for (const proximaPos of direcciones) {
                    if (!minandoActivo) break;
                    const proximoBloque = bot.blockAt(proximaPos);
                    if (esMena(proximoBloque)) {
                        await this.buscarYMinarMenas(proximaPos);
                    }
                }
            } catch (e) {}
        }
    },

    async chequearAsfixia() {
        if (!bot) return;
        // Chequeamos la posición de la cabeza
        const posCabeza = bot.entity.position.offset(0, 1.6, 0);
        const bloqueEnCabeza = bot.blockAt(posCabeza);
        
        // Si hay un bloque sólido (no aire/agua/lava) asfixiando al bot
        if (bloqueEnCabeza && bloqueEnCabeza.name !== 'air' && bloqueEnCabeza.name !== 'water' && bloqueEnCabeza.name !== 'lava') {
            const pala = bot.inventory.items().find(i => i.name.includes('shovel'));
            const pico = bot.inventory.items().find(i => i.name.includes('pickaxe'));
            // Elegir herramienta según el bloque (pala para grava/arena)
            const herramienta = (bloqueEnCabeza.name.includes('gravel') || bloqueEnCabeza.name.includes('sand')) && pala ? pala : pico;
            
            if (herramienta) {
                try {
                    await bot.equip(herramienta, 'hand');
                    await bot.dig(bloqueEnCabeza);
                } catch (e) {}
            }
        }
    },

    async loopMineria() {
        if (!minandoActivo || !bot || !bot.entity) return;

        // 1. Reaccionar a asfixia (grava/arena cayendo encima)
        await this.chequearAsfixia();
        
        // 2. Buscar y minar vetas completas de minerales
        await this.buscarYMinarMenas();

        const pico = bot.inventory.items().find(i => i.name.includes('pickaxe'));
        const antorchas = bot.inventory.items().find(i => i.name.includes('torch'));
        const slotsVacios = bot.inventory.emptySlotCount();

        // Si falta equipo o el inventario está lleno, ir a entregar
        if (!pico || !antorchas || slotsVacios === 0) {
            let razon = "";
            if (!pico) razon = "¡Se me rompió el pico!";
            else if (!antorchas) razon = "¡Me quedé sin antorchas!";
            else if (slotsVacios === 0) razon = "¡Inventario lleno!";

            bot.chat(`${razon} Deteniendo minería para entregarte los materiales.`);
            botControl.entregarRecursos(process.env.MC_OWNER);
            return;
        }

        try {
            const dx = Math.round(-Math.sin(yawMineria));
            const dz = Math.round(-Math.cos(yawMineria));

            // Centrarse activamente
            const pos = bot.entity.position;
            const centerOffset = 0.5;
            if (Math.abs(dz) > 0.5) {
                const targetX = Math.floor(pos.x) + centerOffset;
                if (Math.abs(pos.x - targetX) > 0.15) {
                    bot.setControlState('left', pos.x > targetX);
                    bot.setControlState('right', pos.x < targetX);
                } else {
                    bot.setControlState('left', false);
                    bot.setControlState('right', false);
                }
            } else if (Math.abs(dx) > 0.5) {
                const targetZ = Math.floor(pos.z) + centerOffset;
                if (Math.abs(pos.z - targetZ) > 0.15) {
                    bot.setControlState('left', pos.z < targetZ);
                    bot.setControlState('right', pos.z > targetZ);
                } else {
                    bot.setControlState('left', false);
                    bot.setControlState('right', false);
                }
            }

            // Mantener dirección cardinal
            await bot.look(yawMineria, 0, true);
            
            const floorPos = bot.entity.position.floored();
            const posFrentePies = floorPos.offset(dx, 0, dz);
            const posFrenteCabeza = floorPos.offset(dx, 1, dz);
            const posSueloFrente = floorPos.offset(dx, -1, dz);

            const bloquePies = bot.blockAt(posFrentePies);
            const bloqueCabeza = bot.blockAt(posFrenteCabeza);
            const bloqueSueloFrente = bot.blockAt(posSueloFrente);
            const bloqueTecho = bot.blockAt(floorPos.offset(0, 2, 0));
            const bloqueEncimaTecho = bot.blockAt(floorPos.offset(0, 3, 0));

            const esPeligroso = (b) => b && (b.name.includes('lava') || b.name.includes('water'));
            const esGravedad = (b) => b && (b.name.includes('gravel') || b.name.includes('sand'));
            const esCaida = !bloqueSueloFrente || bloqueSueloFrente.name === 'air';

            // EMERGENCIA: Peligro encima
            if (esPeligroso(bloqueTecho) || esPeligroso(bloqueEncimaTecho) || esGravedad(bloqueEncimaTecho)) {
                bot.setControlState('forward', false);
                bot.setControlState('back', true);
                bot.chat("¡PELIGRO DESDE ARRIBA! Retrocediendo.");
                await new Promise(r => setTimeout(r, 800));
                bot.setControlState('back', false);
                yawMineria = Math.round((yawMineria + Math.PI / 2) / (Math.PI / 2)) * (Math.PI / 2);
                return setTimeout(() => botControl.loopMineria(), 500);
            }

            // Peligro al frente
            if (esPeligroso(bloquePies) || esPeligroso(bloqueCabeza) || esCaida) {
                bot.setControlState('forward', false);
                bot.chat("¡Peligro al frente! Cambiando de rumbo.");
                yawMineria = Math.round((yawMineria + Math.PI / 2) / (Math.PI / 2)) * (Math.PI / 2);
                return setTimeout(() => botControl.loopMineria(), 500);
            }

            const hayBloque = (bloquePies && bloquePies.name !== 'air' && bloquePies.name !== 'bedrock') || 
                             (bloqueCabeza && bloqueCabeza.name !== 'air' && bloqueCabeza.name !== 'bedrock');

            if (hayBloque) {
                bot.setControlState('forward', false);
                const palas = bot.inventory.items().filter(i => i.name.includes('shovel'));
                const picos = bot.inventory.items().filter(i => i.name.includes('pickaxe'));
                
                const minarConHerramienta = async (b) => {
                    if (!b || b.name === 'air') return;
                    const herramienta = esGravedad(b) && palas.length > 0 ? palas[0] : picos[0];
                    if (herramienta) await bot.equip(herramienta, 'hand');
                    await bot.dig(b);
                };

                if (bloqueCabeza && bloqueCabeza.name !== 'air' && bloqueCabeza.name !== 'bedrock') await minarConHerramienta(bloqueCabeza);
                if (bloquePies && bloquePies.name !== 'air' && bloquePies.name !== 'bedrock') await minarConHerramienta(bloquePies);

                bloquesDesdeAntorcha++;

                if (bloquesDesdeAntorcha >= 6) {
                    const sueloPropio = bot.blockAt(bot.entity.position.offset(0, -1, 0));
                    if (sueloPropio && sueloPropio.name !== 'air' && antorchas) {
                        await bot.equip(antorchas, 'hand');
                        await bot.look(yawMineria, -Math.PI / 2, true);
                        await bot.placeBlock(sueloPropio, { x: 0, y: 1, z: 0 }).catch(() => {});
                        await bot.look(yawMineria, 0, true);
                    }
                    bloquesDesdeAntorcha = 0;
                    if (picos[0]) await bot.equip(picos[0], 'hand');
                }
            } else {
                bot.setControlState('forward', true);
            }
        } catch (e) {
            bot.setControlState('forward', false);
        }

        setTimeout(() => botControl.loopMineria(), 200);
    },

    toggleMineria: () => {
        if (!bot) return false;
        const tienePico = bot.inventory.items().some(i => i.name.includes('pickaxe'));
        const tieneAntorchas = bot.inventory.items().some(i => i.name.includes('torch'));
        if (!tienePico || !tieneAntorchas) return false;

        minandoActivo = !minandoActivo;
        if (minandoActivo) {
            estadoActual = estados.MINING;
            yawMineria = Math.round(bot.entity.yaw / (Math.PI / 2)) * (Math.PI / 2);
            bot.chat(`Minería recta activada.`);
            botControl.loopMineria();
        } else {
            estadoActual = estados.READY;
            bot.clearControlStates();
        }
        return true;
    },

    entregarRecursos: async (owner) => {
        if (!bot) return;
        minandoActivo = false;
        bot.clearControlStates();
        bot.chat(`/tp ${bot.username} ${owner}`);
        setTimeout(async () => {
            const items = bot.inventory.items();
            for (const item of items) {
                if (!item.name.includes('pickaxe') && !item.name.includes('torch')) {
                    try {
                        await bot.tossStack(item);
                        await new Promise(r => setTimeout(r, 100));
                    } catch (e) {}
                }
            }
            bot.chat("Materiales entregados.");
        }, 1500);
    }
};

module.exports = { botControl, getEstado: () => estadoActual };