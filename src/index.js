require('dotenv').config();
const express = require('express');
const app = express();
const routes = require('./routes');
// Importante: El require de cerebro ya inicializa el objeto
const { botControl } = require('./cerebro');

const { SERVER_PORT } = process.env;

// Middleware
app.use(express.json());
app.use('/alexa', routes);

// Ruta de salud (Para probar en el navegador)
app.get('/', (req, res) => {
    res.send('Servidor Express activo. Esperando órdenes de Alexa...');
});

/**
 * Función de arranque
 */
function startServer() {
    const port = parseInt(SERVER_PORT) || 3000;

    const server = app.listen(port, '0.0.0.0', () => {
        console.log("\n=============================================");
        console.log(`🚀 SERVIDOR EXPRESS ACTIVO`);
        console.log(`🌐 Escuchando en: http://localhost:${port}`);
        console.log(`🤖 ESTADO: Esperando comando de Alexa...`);
        console.log("=============================================\n");
    });

    // Manejo de errores para que no muera en silencio
    server.on('error', (err) => {
        if (err.code === 'EADDRINUSE') {
            console.error(`[FATAL] El puerto ${port} está ocupado. Usa 'taskkill /f /im node.exe'`);
        } else {
            console.error(`[ERROR]`, err);
        }
        process.exit(1);
    });
}

// Ejecutamos
startServer();

// Esto mantiene el proceso vivo incluso si hay un error menor
process.on('uncaughtException', (err) => {
    console.error('[CRITICAL] Error no esperado:', err);
});