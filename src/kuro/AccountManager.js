const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

class AccountManager {

    constructor() {

        this.accountsFile = path.join(
            __dirname,
            '..',
            '..',
            'data',
            'accounts.json'
        );

        this.credentialsFile = path.join(
            __dirname,
            '..',
            '..',
            'data',
            'credentials.dat'
        );

        this.accounts = [];

        this.load();
    }

    // ========================================================
    // CARGAR CUENTAS
    // ========================================================

    load() {

        try {

            if (!fs.existsSync(this.accountsFile)) {

                this.accounts = [];

                return;
            }

            const data =
                fs.readFileSync(
                    this.accountsFile,
                    'utf8'
                );

            if (!data.trim()) {

                this.accounts = [];

                return;
            }

            const parsed =
                JSON.parse(data);

            if (Array.isArray(parsed)) {

                this.accounts =
                    parsed.map(account => ({

                        id:
                            Number(account.id),

                        name:
                            account.name || '',

                        username:
                            account.username || '',

                        // Las cuentas existentes que todavía
                        // no tengan región serán ES.
                        region:
                            this.normalizeRegion(
                                account.region
                            ),

                        lastServer:
                            account.lastServer || null

                    }));

            } else {

                this.accounts = [];
            }

        } catch (error) {

            console.error(
                'Error al cargar las cuentas:',
                error
            );

            this.accounts = [];
        }
    }

    // ========================================================
    // GUARDAR CUENTAS
    // ========================================================

    save() {

        try {

            const directory =
                path.dirname(
                    this.accountsFile
                );

            if (!fs.existsSync(directory)) {

                fs.mkdirSync(
                    directory,
                    {
                        recursive: true
                    }
                );
            }

            fs.writeFileSync(

                this.accountsFile,

                JSON.stringify(
                    this.accounts,
                    null,
                    4
                ),

                'utf8'
            );

            return true;

        } catch (error) {

            console.error(
                'Error al guardar las cuentas:',
                error
            );

            return false;
        }
    }

    // ========================================================
    // NORMALIZAR REGIÓN
    // ========================================================

    normalizeRegion(region) {

        const validRegions = [
            'es',
            'en',
            'pt',
            'fr'
        ];

        if (
            typeof region !== 'string'
        ) {

            return 'es';
        }

        const normalized =
            region
                .trim()
                .toLowerCase();

        if (
            validRegions.includes(
                normalized
            )
        ) {

            return normalized;
        }

        return 'es';
    }

    // ========================================================
    // SIGUIENTE ID
    // ========================================================

    getNextId() {

        if (
            this.accounts.length === 0
        ) {

            return 1;
        }

        const ids =
            this.accounts
                .map(
                    account =>
                        Number(account.id)
                )
                .filter(
                    id =>
                        Number.isInteger(id)
                );

        if (
            ids.length === 0
        ) {

            return 1;
        }

        return Math.max(...ids) + 1;
    }

    // ========================================================
    // AGREGAR CUENTA
    // ========================================================

    addAccount(account) {

        const nextId =
            this.getNextId();

        const newAccount = {

            id:
                nextId,

            name:
                account.name || '',

            username:
                account.username || '',

            region:
                this.normalizeRegion(
                    account.region
                ),

            lastServer:
                account.lastServer || null
        };

        this.accounts.push(
            newAccount
        );

        this.save();

        return newAccount;
    }

    // ========================================================
    // ELIMINAR CUENTA
    // ========================================================

    removeAccount(id) {

        const accountId =
            Number(id);

        this.accounts =
            this.accounts.filter(
                account =>
                    Number(account.id) !==
                    accountId
            );

        this.deletePassword(
            accountId
        );

        this.save();
    }

    // ========================================================
    // OBTENER CUENTAS
    // ========================================================

    getAccounts() {

        return this.accounts;
    }

    // ========================================================
    // BUSCAR CUENTA
    // ========================================================

    getAccount(id) {

        const accountId =
            Number(id);

        return this.accounts.find(
            account =>
                Number(account.id) ===
                accountId
        );
    }

    // ========================================================
    // ÚLTIMO SERVIDOR
    // ========================================================

    setLastServer(id, server) {

        const account =
            this.getAccount(id);

        if (!account) {

            return false;
        }

        let normalizedServer =
            String(server || '')
                .trim()
                .toLowerCase();

        if (!normalizedServer) {

            return false;
        }

        // Permitir escribir:
        // 748
        // s748

        if (
            /^\d+$/.test(
                normalizedServer
            )
        ) {

            normalizedServer =
                `s${normalizedServer}`;
        }

        if (
            !/^s\d+$/.test(
                normalizedServer
            )
        ) {

            return false;
        }

        account.lastServer =
            normalizedServer;

        return this.save();
    }

    // ========================================================
    // ACTUALIZAR REGIÓN
    // ========================================================

    setRegion(id, region) {

        const account =
            this.getAccount(id);

        if (!account) {

            return false;
        }

        const normalizedRegion =
            this.normalizeRegion(
                region
            );

        account.region =
            normalizedRegion;

        return this.save();
    }

    // ========================================================
    // OBTENER REGIÓN
    // ========================================================

    getRegion(id) {

        const account =
            this.getAccount(id);

        if (!account) {

            return 'es';
        }

        return this.normalizeRegion(
            account.region
        );
    }

    // ========================================================
    // URL DE INICIO
    // ========================================================

    getStartUrl(id) {

        const account =
            this.getAccount(id);

        if (!account) {

            return null;
        }

        const region =
            this.getRegion(id);

        if (
            account.lastServer
        ) {

            return (
                'https://naruto.narutowebgame.com' +
                `/${region}/serverlist/${account.lastServer}` +
                '?leftbar_collapse=yes&logintype=4'
            );
        }

        return (
            'https://naruto.narutowebgame.com' +
            `/${region}/serverlist`
        );
    }

    // ========================================================
    // GUARDAR CONTRASEÑA
    //
    // La contraseña NO se guarda en accounts.json.
    // Se mantiene el sistema AES actual.
    // ========================================================

    savePassword(id, password) {

        if (
            !password ||
            typeof password !== 'string'
        ) {

            return false;
        }

        try {

            const directory =
                path.dirname(
                    this.credentialsFile
                );

            if (!fs.existsSync(directory)) {

                fs.mkdirSync(
                    directory,
                    {
                        recursive: true
                    }
                );
            }

            let credentials = {};

            if (
                fs.existsSync(
                    this.credentialsFile
                )
            ) {

                const encrypted =
                    fs.readFileSync(
                        this.credentialsFile,
                        'utf8'
                    );

                if (
                    encrypted.trim()
                ) {

                    credentials =
                        JSON.parse(
                            encrypted
                        );
                }
            }

            credentials[
                String(id)
            ] =
                this.encryptPassword(
                    password
                );

            fs.writeFileSync(

                this.credentialsFile,

                JSON.stringify(
                    credentials,
                    null,
                    4
                ),

                'utf8'
            );

            return true;

        } catch (error) {

            console.error(
                'Error al guardar contraseña:',
                error
            );

            return false;
        }
    }

    // ========================================================
    // OBTENER CONTRASEÑA
    // ========================================================

    getPassword(id) {

        try {

            if (
                !fs.existsSync(
                    this.credentialsFile
                )
            ) {

                return null;
            }

            const data =
                fs.readFileSync(
                    this.credentialsFile,
                    'utf8'
                );

            if (!data.trim()) {

                return null;
            }

            const credentials =
                JSON.parse(data);

            const encrypted =
                credentials[
                    String(id)
                ];

            if (!encrypted) {

                return null;
            }

            return this.decryptPassword(
                encrypted
            );

        } catch (error) {

            console.error(
                'Error al obtener contraseña:',
                error
            );

            return null;
        }
    }

    // ========================================================
    // ELIMINAR CONTRASEÑA
    // ========================================================

    deletePassword(id) {

        try {

            if (
                !fs.existsSync(
                    this.credentialsFile
                )
            ) {

                return;
            }

            const data =
                fs.readFileSync(
                    this.credentialsFile,
                    'utf8'
                );

            if (!data.trim()) {

                return;
            }

            const credentials =
                JSON.parse(data);

            delete credentials[
                String(id)
            ];

            fs.writeFileSync(

                this.credentialsFile,

                JSON.stringify(
                    credentials,
                    null,
                    4
                ),

                'utf8'
            );

        } catch (error) {

            console.error(
                'Error al eliminar contraseña:',
                error
            );
        }
    }

    // ========================================================
    // CIFRAR
    // ========================================================

    encryptPassword(password) {

        const key =
            crypto
                .createHash('sha256')
                .update(
                    'NarutoBrowserKuro-Local-Key'
                )
                .digest();

        const iv =
            crypto.randomBytes(16);

        const cipher =
            crypto.createCipheriv(
                'aes-256-cbc',
                key,
                iv
            );

        let encrypted =
            cipher.update(
                password,
                'utf8',
                'hex'
            );

        encrypted +=
            cipher.final('hex');

        return {

            iv:
                iv.toString('hex'),

            data:
                encrypted
        };
    }

    // ========================================================
    // DESCIFRAR
    // ========================================================

    decryptPassword(encrypted) {

        const key =
            crypto
                .createHash('sha256')
                .update(
                    'NarutoBrowserKuro-Local-Key'
                )
                .digest();

        const iv =
            Buffer.from(
                encrypted.iv,
                'hex'
            );

        const decipher =
            crypto.createDecipheriv(
                'aes-256-cbc',
                key,
                iv
            );

        let decrypted =
            decipher.update(
                encrypted.data,
                'hex',
                'utf8'
            );

        decrypted +=
            decipher.final('utf8');

        return decrypted;
    }
}

module.exports = AccountManager;