require('dotenv').config();
const express = require('express');
const ngrok = require('ngrok');
const app = express();
const routes = require('./routes');

const { SERVER_PORT, NGROK_TOKEN } = process.env;

app.use('/alexa', routes);

const start = async () => {
    try {
        const port = SERVER_PORT || 3000;
        app.listen(port, () => {
            console.log(`[SYS] API de Control en puerto ${port}`);
        });

        if (NGROK_TOKEN) {
            const url = await ngrok.connect({
                authtoken: NGROK_TOKEN,
                addr: port
            });
            console.log(`\n🚀 URL PARA VOICE MONKEY: ${url}/alexa/[comando]\n`);
        }
    } catch (err) {
        console.error("[FATAL] Error en el arranque:", err);
    }
};

start();