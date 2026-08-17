const https = require('https');
const fs = require('fs');
const path = require('path');

class SwfInterceptor {

    constructor(options = {}) {

        this.accountId =
            options.accountId || 'GLOBAL';

        this.host =
            options.host ||
            'cdnnarutoxi-lm.oasgames.com';

        this.port =
            options.port || 443;

        this.certPath =
            options.certPath ||
            path.join(
                process.cwd(),
                'host-test-certs',
                'kuro-test.pfx'
            );

        this.certPassword =
            options.certPassword ||
            'kurotest';

        this.swfCacheDir =
            options.swfCacheDir ||
            path.join(
                process.cwd(),
                'cache',
                'swf'
            );

        // Compatibilidad con BrowserManager actual.
        if (
            options.entryPath
        ) {

            this.swfCacheDir =
                path.dirname(
                    options.entryPath
                );
        }

        this.localIp =
            '127.0.0.1';

        this.server =
            null;

        this.started =
            false;
    }

    // ========================================================
    // START
    // ========================================================

    async start() {

        if (
            this.started
        ) {

            console.log(
                '[KURO SWF] Interceptor ya iniciado.'
            );

            return true;
        }

        console.log('');
        console.log(
            '========================================'
        );

        console.log(
            '[KURO SWF] INICIANDO OVERRIDE SWF'
        );

        console.log(
            `Host: ${this.host}`
        );

        console.log(
            `Local: ${this.localIp}:${this.port}`
        );

        console.log(
            `Carpeta SWF: ${this.swfCacheDir}`
        );

        console.log(
            'Modo: OVERRIDE MANUAL + DIAGNÓSTICO'
        );

        console.log(
            '========================================'
        );

        console.log('');

        // ----------------------------------------------------
        // Crear carpeta
        // ----------------------------------------------------

        try {

            fs.mkdirSync(
                this.swfCacheDir,
                {
                    recursive: true
                }
            );

        } catch (error) {

            console.error(
                '[KURO SWF] Error creando carpeta:',
                error
            );

            return false;
        }

        // ----------------------------------------------------
        // Certificado
        // ----------------------------------------------------

        if (
            !fs.existsSync(
                this.certPath
            )
        ) {

            console.error(
                '[KURO SWF] Certificado no encontrado:'
            );

            console.error(
                this.certPath
            );

            return false;
        }

        // ----------------------------------------------------
        // Mostrar SWF locales
        // ----------------------------------------------------

        this.logOverrides();

        // ----------------------------------------------------
        // Host resolver
        // ----------------------------------------------------

        this.installHostResolver();

        // ----------------------------------------------------
        // Crear HTTPS
        // ----------------------------------------------------

        const success =
            await this.createServer();

        if (
            !success
        ) {

            return false;
        }

        this.started =
            true;

        console.log('');
        console.log(
            '========================================'
        );

        console.log(
            '[KURO SWF] OVERRIDE SWF ACTIVO'
        );

        console.log(
            `https://${this.host}:${this.port}`
        );

        console.log(
            `Carpeta: ${this.swfCacheDir}`
        );

        console.log(
            '========================================'
        );

        console.log('');

        return true;
    }

    // ========================================================
    // HOST RESOLVER
    // ========================================================

    installHostResolver() {

        try {

            const {
                app
            } =
                require('electron');

            app.commandLine.appendSwitch(
                'host-resolver-rules',
                `MAP ${this.host} ${this.localIp}`
            );

            console.log(
                '[KURO SWF] Host resolver instalado:'
            );

            console.log(
                `${this.host} -> ${this.localIp}`
            );

        } catch (error) {

            console.error(
                '[KURO SWF] Error instalando host resolver:',
                error
            );
        }
    }

    // ========================================================
    // MOSTRAR OVERRIDES
    // ========================================================

    logOverrides() {

        try {

            const files =
                fs.readdirSync(
                    this.swfCacheDir
                );

            const swfs =
                files.filter(
                    file =>
                        path.extname(
                            file
                        ).toLowerCase() ===
                        '.swf'
                );

            console.log(
                `[KURO SWF] Overrides encontrados: ${swfs.length}`
            );

            if (
                swfs.length === 0
            ) {

                console.log(
                    '[KURO SWF] No hay overrides locales.'
                );

                return;
            }

            for (
                const file of swfs
            ) {

                try {

                    const fullPath =
                        path.join(
                            this.swfCacheDir,
                            file
                        );

                    const stats =
                        fs.statSync(
                            fullPath
                        );

                    console.log(
                        `  [LOCAL] ${file} (${stats.size} bytes)`
                    );

                } catch (
                    error
                ) {

                    console.log(
                        `  [LOCAL] ${file}`
                    );
                }
            }

        } catch (error) {

            console.error(
                '[KURO SWF] Error leyendo carpeta:',
                error
            );
        }
    }

    // ========================================================
    // CREAR HTTPS
    // ========================================================

    createServer() {

        return new Promise(
            (
                resolve
            ) => {

                try {

                    const options = {

                        pfx:
                            fs.readFileSync(
                                this.certPath
                            ),

                        passphrase:
                            this.certPassword
                    };

                    this.server =
                        https.createServer(
                            options,
                            (
                                req,
                                res
                            ) => {

                                this.handleRequest(
                                    req,
                                    res
                                );
                            }
                        );

                    this.server.on(
                        'error',
                        (
                            error
                        ) => {

                            console.error('');
                            console.error(
                                '[KURO SWF] ERROR HTTPS'
                            );

                            console.error(
                                error
                            );

                            console.error('');

                            resolve(
                                false
                            );
                        }
                    );

                    this.server.listen(
                        this.port,
                        this.localIp,
                        () => {

                            console.log(
                                `[KURO SWF] HTTPS escuchando en ${this.localIp}:${this.port}`
                            );

                            resolve(
                                true
                            );
                        }
                    );

                } catch (error) {

                    console.error(
                        '[KURO SWF] Error creando HTTPS:',
                        error
                    );

                    resolve(
                        false
                    );
                }
            }
        );
    }

    // ========================================================
    // REQUEST
    // ========================================================

    handleRequest(
        req,
        res
    ) {

        const requestUrl =
            req.url || '/';

        const host =
            req.headers.host || '';

        // ====================================================
        // DIAGNÓSTICO DE TODO EL TRÁFICO
        // ====================================================

        console.log('');
        console.log(
            '----------------------------------------'
        );

        console.log(
            '[KURO HTTP] REQUEST'
        );

        console.log(
            `Method: ${req.method}`
        );

        console.log(
            `Host: ${host}`
        );

        console.log(
            `URL: ${requestUrl}`
        );

        console.log(
            `X-Requested-With: ${
                req.headers['x-requested-with'] ||
                '(none)'
            }`
        );

        console.log(
            '----------------------------------------'
        );

        // ====================================================
        // ¿ES SWF?
        // ====================================================

        const filename =
            this.getSwfFilename(
                requestUrl
            );

        if (
            filename
        ) {

            console.log(
                `[KURO HTTP] SWF detectado: ${filename}`
            );

            // -----------------------------------------------
            // Buscar override local
            // -----------------------------------------------

            const localSwf =
                this.findLocalSwf(
                    filename
                );

            if (
                localSwf
            ) {

                console.log(
                    `[KURO HTTP] OVERRIDE ENCONTRADO: ${filename}`
                );

                this.serveLocalSwf(
                    req,
                    res,
                    localSwf
                );

                return;
            }

            console.log(
                `[KURO HTTP] SIN OVERRIDE LOCAL: ${filename}`
            );

            console.log(
                '[KURO HTTP] → OAS ORIGINAL'
            );
        }

        // ====================================================
        // TODO LO DEMÁS
        // ====================================================

        this.proxyRequest(
            req,
            res
        );
    }

    // ========================================================
    // OBTENER NOMBRE DEL SWF
    // ========================================================

    getSwfFilename(
        requestUrl
    ) {

        try {

            const parsed =
                new URL(
                    `https://${this.host}${requestUrl}`
                );

            const filename =
                path.basename(
                    parsed.pathname
                );

            if (
                !filename
            ) {

                return null;
            }

            if (
                path.extname(
                    filename
                ).toLowerCase() !==
                '.swf'
            ) {

                return null;
            }

            return filename;

        } catch (
            error
        ) {

            return null;
        }
    }

    // ========================================================
    // BUSCAR OVERRIDE LOCAL
    // ========================================================

    findLocalSwf(
        filename
    ) {

        if (
            !filename
        ) {

            return null;
        }

        const cacheRoot =
            path.resolve(
                this.swfCacheDir
            );

        const localPath =
            path.resolve(
                this.swfCacheDir,
                filename
            );

        // ----------------------------------------------------
        // Seguridad
        // ----------------------------------------------------

        if (
            !localPath.startsWith(
                cacheRoot +
                path.sep
            )
        ) {

            console.warn(
                `[KURO SWF] Ruta rechazada: ${filename}`
            );

            return null;
        }

        // ----------------------------------------------------
        // No existe
        // ----------------------------------------------------

        if (
            !fs.existsSync(
                localPath
            )
        ) {

            return null;
        }

        // ----------------------------------------------------
        // Comprobar archivo
        // ----------------------------------------------------

        try {

            const stats =
                fs.statSync(
                    localPath
                );

            if (
                !stats.isFile()
            ) {

                return null;
            }

        } catch (
            error
        ) {

            return null;
        }

        return {

            filename:
                filename,

            path:
                localPath
        };
    }

    // ========================================================
    // VALIDAR SWF
    // ========================================================

    isValidSwf(
        buffer
    ) {

        if (
            !buffer ||
            buffer.length < 8
        ) {

            return false;
        }

        const signature =
            buffer
                .slice(
                    0,
                    3
                )
                .toString(
                    'ascii'
                );

        return (
            signature === 'FWS' ||
            signature === 'CWS' ||
            signature === 'ZWS'
        );
    }

    // ========================================================
    // SERVIR SWF LOCAL
    // ========================================================

    serveLocalSwf(
        req,
        res,
        localSwf
    ) {

        console.log('');
        console.log(
            '****************************************'
        );

        console.log(
            '[KURO SWF] OVERRIDE LOCAL'
        );

        console.log(
            `Archivo: ${localSwf.filename}`
        );

        console.log(
            'URL original:'
        );

        console.log(
            `https://${this.host}${req.url}`
        );

        console.log(
            'Archivo local:'
        );

        console.log(
            localSwf.path
        );

        console.log(
            '****************************************'
        );

        console.log('');

        let buffer;

        try {

            buffer =
                fs.readFileSync(
                    localSwf.path
                );

        } catch (error) {

            console.error(
                '[KURO SWF] Error leyendo archivo:',
                error
            );

            res.writeHead(
                500,
                {
                    'Content-Type':
                        'text/plain; charset=utf-8'
                }
            );

            res.end(
                'KURO SWF READ ERROR'
            );

            return;
        }

        // ----------------------------------------------------
        // Validar header
        // ----------------------------------------------------

        if (
            !this.isValidSwf(
                buffer
            )
        ) {

            console.error(
                `[KURO SWF] SWF inválido: ${localSwf.filename}`
            );

            res.writeHead(
                500,
                {
                    'Content-Type':
                        'text/plain'
                }
            );

            res.end(
                'INVALID SWF'
            );

            return;
        }

        const signature =
            buffer
                .slice(
                    0,
                    3
                )
                .toString(
                    'ascii'
                );

        console.log(
            `[KURO SWF] Firma: ${signature}`
        );

        console.log(
            `[KURO SWF] Bytes: ${buffer.length}`
        );

        // ----------------------------------------------------
        // Entregar con URL original
        // ----------------------------------------------------

        res.writeHead(
            200,
            {
                'Content-Type':
                    'application/x-shockwave-flash',

                'Content-Length':
                    String(
                        buffer.length
                    ),

                'Cache-Control':
                    'no-cache',

                'Accept-Ranges':
                    'bytes'
            }
        );

        res.end(
            buffer
        );

        console.log('');
        console.log(
            '========================================'
        );

        console.log(
            '[KURO SWF] SWF LOCAL ENTREGADO'
        );

        console.log(
            `Archivo: ${localSwf.filename}`
        );

        console.log(
            `Bytes: ${buffer.length}`
        );

        console.log(
            'Status: 200'
        );

        console.log(
            'URL original conservada.'
        );

        console.log(
            '========================================'
        );

        console.log('');
    }

    // ========================================================
    // PROXY REAL
    // ========================================================

    proxyRequest(
        req,
        res
    ) {

        const headers = {
            ...req.headers
        };

        headers.host =
            this.host;

        delete headers.connection;
        delete headers['proxy-connection'];
        delete headers['content-length'];

        const options = {

            hostname:
                this.host,

            port:
                443,

            method:
                req.method,

            path:
                req.url,

            headers:
                headers,

            servername:
                this.host,

            family:
                4
        };

        console.log(
            `[KURO HTTP] → OAS REAL: ${req.method} ${req.url}`
        );

        const upstream =
            https.request(
                options,
                (
                    upstreamResponse
                ) => {

                    console.log(
                        `[KURO HTTP] ← OAS REAL: ${upstreamResponse.statusCode} ${req.url}`
                    );

                    const responseHeaders = {
                        ...upstreamResponse.headers
                    };

                    delete responseHeaders.connection;

                    res.writeHead(
                        upstreamResponse.statusCode || 502,
                        responseHeaders
                    );

                    upstreamResponse.pipe(
                        res
                    );
                }
            );

        upstream.on(
            'error',
            (
                error
            ) => {

                console.error('');
                console.error(
                    '[KURO HTTP] ERROR PROXY'
                );

                console.error(
                    error
                );

                if (
                    !res.headersSent
                ) {

                    res.writeHead(
                        502,
                        {
                            'Content-Type':
                                'text/plain; charset=utf-8'
                        }
                    );

                    res.end(
                        'KURO PROXY ERROR'
                    );

                } else {

                    res.destroy();
                }
            }
        );

        req.pipe(
            upstream
        );
    }

    // ========================================================
    // STOP
    // ========================================================

    stop() {

        if (
            !this.server
        ) {

            return;
        }

        try {

            this.server.close();

        } catch (
            error
        ) {

            console.error(
                '[KURO SWF] Error cerrando proxy:',
                error
            );
        }

        this.server =
            null;

        this.started =
            false;

        console.log(
            '[KURO SWF] Proxy detenido.'
        );
    }
}

module.exports =
    SwfInterceptor;