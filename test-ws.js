const WebSocket = require('ws');

const ws = new WebSocket('ws://nodewebsocket-container:8081');

ws.on('open', () => console.log('Conectou'));
ws.on('error', (err) => console.log('ERRO', err));
