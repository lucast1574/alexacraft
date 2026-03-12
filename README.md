# Alexa Minecraft Bot Control 🤖⛏️

Este proyecto permite controlar un bot de Minecraft mediante comandos de voz de **Alexa**. Utiliza una combinación de **Mineflayer** para el control del bot, **Express** para la API, **Ngrok** para la exposición pública y **Voice Monkey** para la integración con rutinas de Alexa.

## 🚀 Características

- **Conexión Automática:** El bot se une al servidor local especificado.
- **Minería en Línea Recta:** Mina automáticamente y coloca antorchas cada 5 bloques para evitar la aparición de enemigos.
- **Teletransportación:** El bot puede ir hacia el dueño mediante un comando `/tp`.
- **Entrega de Recursos:** El bot suelta todo su inventario al jugador cuando se le solicita.
- **Integración con Alexa:** Control total mediante webhooks activados por voz.

## 🛠️ Tecnologías

- [Node.js](https://nodejs.org/)
- [Mineflayer](https://github.com/PrismarineJS/mineflayer) (Bot de Minecraft)
- [Express](https://expressjs.com/) (API REST)
- [Ngrok](https://ngrok.com/) (Túnel seguro para webhooks)
- [Voice Monkey](https://voicemonkey.io/) (Integración Alexa -> Webhook)

## 📋 Requisitos Previos

1. **Minecraft:** Tener un mundo o servidor abierto en LAN (o servidor local).
2. **Ngrok:** Una cuenta de Ngrok y su respectivo `authtoken`.
3. **Voice Monkey:** Una cuenta para crear "monkeys" que disparen las URLs generadas por el proyecto.

## ⚙️ Configuración

1. Clona el repositorio.
2. Instala las dependencias:
   ```bash
   npm install
   ```
3. Crea un archivo `.env` en la raíz del proyecto con el siguiente contenido:
   ```env
   MC_PORT=tu_puerto_minecraft
   MC_USERNAME=NombreDelBot
   MC_OWNER=TuNombreDeUsuario
   NGROK_TOKEN=tu_token_de_ngrok
   SERVER_PORT=3000
   ```

## 🎮 Uso

1. Inicia la aplicación:
   ```bash
   npm start
   ```
2. Al iniciar, la consola mostrará una **URL de Ngrok**. Esta es la URL que debes usar en tus rutinas de Alexa a través de Voice Monkey.
3. La estructura de las URLs para Voice Monkey es:
   - `[URL_NGROK]/alexa/entra`: Conecta el bot al servidor.
   - `[URL_NGROK]/alexa/ven`: El bot viene hacia ti.
   - `[URL_NGROK]/alexa/minar`: Inicia o detiene la minería.
   - `[URL_NGROK]/alexa/dame-recursos`: El bot te entrega todo lo recolectado.

## 📂 Estructura del Proyecto

- `src/index.js`: Punto de entrada, configuración de Express y Ngrok.
- `src/routes.js`: Definición de los endpoints de la API.
- `src/cerebro.js`: Lógica core del bot (estados, minería, inventario).
- `package.json`: Dependencias y scripts del proyecto.

---
*Hecho con ❤️ para automatizar la minería en Minecraft.*
