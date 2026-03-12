const express = require('express');
const router = express.Router();
const { botControl } = require('./cerebro');

router.get('/entra', (req, res) => {
    botControl.spawn({
        port: process.env.MC_PORT,
        username: process.env.MC_USERNAME
    });
    res.send("Orden de entrada enviada.");
});

router.get('/ven', (req, res) => {
    botControl.venAlJugador(process.env.MC_OWNER);
    res.send("Bot teletransportándose.");
});

router.get('/minar', (req, res) => {
    const exito = botControl.toggleMineria();
    res.send(exito ? "Comando de minado ejecutado." : "Error: Faltan recursos.");
});

router.get('/dame-recursos', (req, res) => {
    botControl.entregarRecursos(process.env.MC_OWNER);
    res.send("Entregando botín.");
});

module.exports = router;