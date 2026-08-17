const {
    app,
    ipcMain
} = require('electron');

const BrowserManager =
    require('./src/browser/BrowserManager');

const AccountManager =
    require('./src/kuro/AccountManager');

const AccountSelector =
    require('./src/ui/AccountSelector');

const path = require('path');

// ============================================================
// GPU / RENDIMIENTO
// ============================================================
//
// Objetivo:
// - Priorizar aceleración por GPU.
// - Usar D3D11 mediante ANGLE.
// - Pasar rasterización a GPU.
// - Utilizar buffers de GPU.
// - Mantener composición acelerada.
// - No desactivar VSync ni los límites de frame todavía,
//   porque primero queremos comprobar estabilidad con Naruto.
//

app.commandLine.appendSwitch(
    'ignore-gpu-blocklist'
);

app.commandLine.appendSwitch(
    'enable-gpu-rasterization'
);

app.commandLine.appendSwitch(
    'enable-oop-rasterization'
);

app.commandLine.appendSwitch(
    'enable-zero-copy'
);

app.commandLine.appendSwitch(
    'enable-accelerated-2d-canvas'
);

app.commandLine.appendSwitch(
    'enable-native-gpu-memory-buffers'
);

app.commandLine.appendSwitch(
    'enable-threaded-compositing'
);

app.commandLine.appendSwitch(
    'enable-gpu-memory-buffer-video-frames'
);

app.commandLine.appendSwitch(
    'use-angle',
    'd3d11'
);

// ============================================================
// FLASH
// ============================================================

const pluginPath = path.join(
    __dirname,
    'flash',
    'pepflashplayer64.dll'
);

app.commandLine.appendSwitch(
    'ppapi-flash-path',
    pluginPath
);

app.commandLine.appendSwitch(
    'ppapi-flash-version',
    '32.0.0.465'
);

app.commandLine.appendSwitch(
    'enable-plugins'
);

// ============================================================
// MANAGERS
// ============================================================

const accountManager =
    new AccountManager();

const browserManager =
    new BrowserManager(
        accountManager
    );

const accountSelector =
    new AccountSelector(
        accountManager,
        browserManager
    );

// ============================================================
// IPC - OBTENER CUENTAS
// ============================================================

ipcMain.on(
    'accounts:get',
    (event) => {

        event.returnValue =
            accountManager.getAccounts();

    }
);

// ============================================================
// IPC - AGREGAR CUENTA
// ============================================================

ipcMain.on(
    'accounts:add',
    (event, data) => {

        if (
            !data ||
            !data.name ||
            !data.username ||
            !data.password
        ) {

            console.error(
                'Datos incompletos al agregar cuenta.'
            );

            return;
        }

        const account =
            accountManager.addAccount({

                name:
                    data.name.trim(),

                username:
                    data.username.trim(),

                region:
                    data.region || 'es',

                lastServer:
                    data.lastServer || null
            });

        if (!account) {

            console.error(
                'No se pudo crear la cuenta.'
            );

            return;
        }

        // ====================================================
        // GUARDAR CONTRASEÑA
        // ====================================================

        const passwordSaved =
            accountManager.savePassword(
                account.id,
                data.password
            );

        console.log(
            'Cuenta agregada:',
            account
        );

        console.log(
            'Contraseña guardada:',
            passwordSaved
        );

        // ====================================================
        // ACTUALIZAR SELECTOR
        // ====================================================

        if (
            accountSelector.window &&
            !accountSelector.window.isDestroyed()
        ) {

            accountSelector.window.webContents.send(
                'accounts:updated'
            );
        }
    }
);

// ============================================================
// IPC - CAMBIAR REGIÓN
// ============================================================

ipcMain.on(
    'accounts:set-region',
    (event, data) => {

        if (
            !data ||
            data.accountId === undefined ||
            data.region === undefined
        ) {

            console.error(
                'Datos incompletos para cambiar región.'
            );

            return;
        }

        const accountId =
            Number(
                data.accountId
            );

        if (
            !Number.isInteger(accountId)
        ) {

            console.error(
                `ID de cuenta inválido: ${data.accountId}`
            );

            return;
        }

        const validRegions = [
            'es',
            'en',
            'pt',
            'fr'
        ];

        const region =
            String(
                data.region
            )
            .trim()
            .toLowerCase();

        if (
            !validRegions.includes(
                region
            )
        ) {

            console.error(
                `Región inválida: ${region}`
            );

            return;
        }

        const account =
            accountManager.getAccount(
                accountId
            );

        if (!account) {

            console.error(
                `No existe la cuenta ${accountId}`
            );

            return;
        }

        const success =
            accountManager.setRegion(
                accountId,
                region
            );

        if (!success) {

            console.error(
                `No se pudo guardar la región ${region} para la cuenta ${accountId}`
            );

            return;
        }

        console.log(
            `Cuenta ${accountId}: región actualizada a ${region}`
        );

        // ====================================================
        // ACTUALIZAR SELECTOR
        // ====================================================

        if (
            accountSelector.window &&
            !accountSelector.window.isDestroyed()
        ) {

            accountSelector.window.webContents.send(
                'accounts:updated'
            );
        }
    }
);

// ============================================================
// IPC - CAMBIAR SERVIDOR
// ============================================================

ipcMain.on(
    'accounts:set-server',
    (event, data) => {

        if (
            !data ||
            data.accountId === undefined ||
            data.server === undefined
        ) {

            console.error(
                'Datos incompletos para cambiar servidor.'
            );

            return;
        }

        const accountId =
            Number(
                data.accountId
            );

        if (
            !Number.isInteger(accountId)
        ) {

            console.error(
                `ID de cuenta inválido: ${data.accountId}`
            );

            return;
        }

        const account =
            accountManager.getAccount(
                accountId
            );

        if (!account) {

            console.error(
                `No existe la cuenta ${accountId}`
            );

            return;
        }

        let server =
            String(
                data.server
            )
            .trim()
            .toLowerCase();

        if (!server) {

            console.error(
                'Servidor vacío.'
            );

            return;
        }

        // ====================================================
        // NORMALIZAR SERVIDOR
        // ====================================================

        if (
            /^\d+$/.test(
                server
            )
        ) {

            server =
                `s${server}`;
        }

        if (
            !/^s\d+$/.test(
                server
            )
        ) {

            console.error(
                `Servidor inválido: ${server}`
            );

            return;
        }

        const success =
            accountManager.setLastServer(
                accountId,
                server
            );

        if (!success) {

            console.error(
                `No se pudo guardar el servidor ${server}`
            );

            return;
        }

        console.log(
            `Cuenta ${accountId}: servidor actualizado a ${server}`
        );

        // ====================================================
        // ACTUALIZAR SELECTOR
        // ====================================================

        if (
            accountSelector.window &&
            !accountSelector.window.isDestroyed()
        ) {

            accountSelector.window.webContents.send(
                'accounts:updated'
            );
        }
    }
);

// ============================================================
// IPC - ELIMINAR CUENTA
// ============================================================

ipcMain.on(
    'accounts:delete',
    (event, accountId) => {

        const id =
            Number(
                accountId
            );

        if (
            !Number.isInteger(id)
        ) {

            console.error(
                `ID de cuenta inválido: ${accountId}`
            );

            return;
        }

        const account =
            accountManager.getAccount(
                id
            );

        if (!account) {

            console.error(
                `No existe la cuenta ${id}`
            );

            return;
        }

        console.log(
            `Eliminando cuenta: ${account.name} (${id})`
        );

        accountManager.removeAccount(
            id
        );

        // ====================================================
        // ACTUALIZAR SELECTOR
        // ====================================================

        if (
            accountSelector.window &&
            !accountSelector.window.isDestroyed()
        ) {

            accountSelector.window.webContents.send(
                'accounts:updated'
            );
        }
    }
);

// ============================================================
// IPC - INICIAR CUENTAS
// ============================================================

ipcMain.on(
    'accounts:start',
    (event, accountIds) => {

        if (
            !Array.isArray(
                accountIds
            )
        ) {

            console.error(
                'accounts:start recibió datos inválidos.'
            );

            return;
        }

        console.log('');
        console.log(
            '========================================'
        );
        console.log(
            'INICIANDO CUENTAS'
        );
        console.log(
            '========================================'
        );

        accountIds.forEach(
            accountId => {

                const id =
                    Number(
                        accountId
                    );

                if (
                    !Number.isInteger(id)
                ) {

                    console.error(
                        `ID inválido: ${accountId}`
                    );

                    return;
                }

                const account =
                    accountManager.getAccount(
                        id
                    );

                if (!account) {

                    console.error(
                        `No existe la cuenta ${id}`
                    );

                    return;
                }

                console.log(
                    `Iniciando: ${account.name} (${id})`
                );

                console.log(
                    `Región: ${
                        account.region || 'es'
                    }`
                );

                console.log(
                    `Servidor: ${
                        account.lastServer || 'Ninguno'
                    }`
                );

                browserManager.openAccount(
                    id
                );
            }
        );

        console.log(
            '========================================'
        );

        console.log('');
    }
);

// ============================================================
// INICIAR APLICACIÓN
// ============================================================

app.whenReady().then(
    () => {

        console.log(
            'NarutoBrowserKuro iniciado.'
        );

        console.log(
            'GPU: aceleración habilitada'
        );

        console.log(
            'GPU: rasterización habilitada'
        );

        console.log(
            'GPU: ANGLE D3D11'
        );

        accountSelector.createWindow();

        app.on(
            'activate',
            () => {

                if (
                    browserManager
                        .getWindows()
                        .length === 0
                ) {

                    if (
                        !accountSelector.window ||
                        accountSelector.window.isDestroyed()
                    ) {

                        accountSelector.createWindow();

                    } else {

                        accountSelector.window.focus();

                    }
                }
            }
        );
    }
);

// ============================================================
// CERRAR APLICACIÓN
// ============================================================

app.on(
    'window-all-closed',
    () => {

        if (
            process.platform !== 'darwin'
        ) {

            app.quit();
        }
    }
);