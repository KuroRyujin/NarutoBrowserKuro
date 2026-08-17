const {
    contextBridge,
    ipcRenderer
} = require('electron');

console.log(
    '[KURO PRELOAD] PRELOAD CARGADO'
);

contextBridge.exposeInMainWorld(
    'kuroAPI',
    {

        // ====================================================
        // RESET
        // ====================================================

        reload: () => {

            console.log(
                '[KURO PRELOAD] kuro-reload'
            );

            ipcRenderer.send(
                'kuro-reload'
            );
        },

        // ====================================================
        // LIMPIAR CACHE
        // ====================================================

        clearCache: () => {

            console.log(
                '[KURO PRELOAD] kuro-clear-cache'
            );

            ipcRenderer.send(
                'kuro-clear-cache'
            );
        },

        // ====================================================
        // MUTE / UNMUTE
        // ====================================================

        toggleMute: () => {

            console.log(
                '[KURO PRELOAD] kuro-toggle-mute'
            );

            ipcRenderer.send(
                'kuro-toggle-mute'
            );
        }

    }
);