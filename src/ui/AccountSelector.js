const {
    BrowserWindow
} = require('electron');

const path = require('path');

class AccountSelector {

    constructor(accountManager, browserManager) {

        this.accountManager =
            accountManager;

        this.browserManager =
            browserManager;

        this.window = null;
    }

    // ========================================================
    // CREAR SELECTOR
    // ========================================================

    createWindow() {

        if (
            this.window &&
            !this.window.isDestroyed()
        ) {

            this.window.focus();

            return this.window;
        }

        this.window =
            new BrowserWindow({

                width: 850,

                height: 700,

                minWidth: 700,

                minHeight: 550,

                title:
                    'NarutoBrowserKuro - Cuentas',

                resizable: true,

                webPreferences: {

                    nodeIntegration: true,

                    contextIsolation: false,

                    devTools: true
                }
            });

        this.window.setMenuBarVisibility(
            false
        );

        this.window.loadFile(
            path.join(
                __dirname,
                'account-selector.html'
            )
        );

        this.window.on(
            'closed',
            () => {

                this.window = null;

            }
        );

        return this.window;
    }

    // ========================================================
    // OBTENER CUENTAS
    // ========================================================

    getAccounts() {

        return this.accountManager
            .getAccounts();
    }

    // ========================================================
    // AGREGAR CUENTA
    // ========================================================

    addAccount(data) {

        if (
            !data ||
            !data.name ||
            !data.username ||
            !data.password
        ) {

            console.error(
                'Datos incompletos para agregar cuenta.'
            );

            return null;
        }

        const account =
            this.accountManager.addAccount({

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

            return null;
        }

        // ====================================================
        // GUARDAR CONTRASEÑA
        // ====================================================

        const passwordSaved =
            this.accountManager.savePassword(
                account.id,
                data.password
            );

        if (!passwordSaved) {

            console.error(
                `No se pudo guardar la contraseña de la cuenta ${account.id}`
            );
        }

        console.log(
            'Cuenta agregada:',
            account
        );

        return account;
    }

    // ========================================================
    // ACTUALIZAR SERVIDOR
    // ========================================================

    setLastServer(
        accountId,
        server
    ) {

        const id =
            Number(accountId);

        if (
            !Number.isInteger(id)
        ) {

            console.error(
                `ID de cuenta inválido: ${accountId}`
            );

            return false;
        }

        return this.accountManager
            .setLastServer(
                id,
                server
            );
    }

    // ========================================================
    // ACTUALIZAR REGIÓN
    // ========================================================

    setRegion(
        accountId,
        region
    ) {

        const id =
            Number(accountId);

        if (
            !Number.isInteger(id)
        ) {

            console.error(
                `ID de cuenta inválido: ${accountId}`
            );

            return false;
        }

        const validRegions = [
            'es',
            'en',
            'pt',
            'fr'
        ];

        const normalizedRegion =
            String(
                region || ''
            )
            .trim()
            .toLowerCase();

        if (
            !validRegions.includes(
                normalizedRegion
            )
        ) {

            console.error(
                `Región inválida: ${region}`
            );

            return false;
        }

        const account =
            this.accountManager.getAccount(
                id
            );

        if (!account) {

            console.error(
                `No existe la cuenta ${id}`
            );

            return false;
        }

        const result =
            this.accountManager.setRegion(
                id,
                normalizedRegion
            );

        if (result) {

            console.log(
                `Cuenta ${id}: región guardada como ${normalizedRegion}`
            );
        }

        return result;
    }

    // ========================================================
    // ELIMINAR CUENTA
    // ========================================================

    removeAccount(accountId) {

        const id =
            Number(accountId);

        if (
            !Number.isInteger(id)
        ) {

            console.error(
                `ID de cuenta inválido: ${accountId}`
            );

            return false;
        }

        const account =
            this.accountManager.getAccount(
                id
            );

        if (!account) {

            console.error(
                `No existe la cuenta ${id}`
            );

            return false;
        }

        console.log(
            `Eliminando cuenta: ${account.name} (${id})`
        );

        this.accountManager.removeAccount(
            id
        );

        return true;
    }

    // ========================================================
    // INICIAR CUENTAS
    // ========================================================

    openAccounts(accountIds) {

        if (
            !Array.isArray(
                accountIds
            )
        ) {

            console.error(
                'accountIds no es un array.'
            );

            return;
        }

        accountIds.forEach(
            accountId => {

                const id =
                    Number(accountId);

                if (
                    !Number.isInteger(id)
                ) {

                    console.error(
                        `ID inválido: ${accountId}`
                    );

                    return;
                }

                const account =
                    this.accountManager.getAccount(
                        id
                    );

                if (!account) {

                    console.error(
                        `No se encontró la cuenta ${id}`
                    );

                    return;
                }

                console.log(
                    `Abriendo cuenta ${account.name} (${id})`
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

                this.browserManager.openAccount(
                    id
                );
            }
        );
    }
}

module.exports = AccountSelector;