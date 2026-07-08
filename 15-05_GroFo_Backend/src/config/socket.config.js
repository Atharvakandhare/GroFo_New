let connectedDrivers = new Map();

io.on('connection', (socket) => {
    console.log(`[SOCKET] New connection: ${socket.id}`);

    socket.on('register_driver', (driverId) => {
        console.log(`[SOCKET] Driver registered: ${driverId} (socket: ${socket.id})`);
        connectedDrivers.set(driverId, socket.id);
    });

    socket.on('disconnect', () => {
        // Remove from connectedDrivers
        for (let [id, socketId] of connectedDrivers.entries()) {
            if (socketId === socket.id) {
                connectedDrivers.delete(id);
                break;
            }
        }
    });
});
