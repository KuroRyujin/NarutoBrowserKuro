const {
    BrowserWindow,
    dialog,
    session,
    app
} = require('electron');

const path =
    require('path');

const fs =
    require('fs');

const SwfInterceptor =
    require('./SwfInterceptor');

// ============================================================
// KURO SWF GLOBAL
// ============================================================

const KURO_SWF_HOST =
    'cdnnarutoxi-lm.oasgames.com';

const KURO_SWF_LOCAL_IP =
    '127.0.0.1';

app.commandLine.appendSwitch(
    'host-resolver-rules',
    `MAP ${KURO_SWF_HOST} ${KURO_SWF_LOCAL_IP}`
);

// ============================================================
// BROWSER MANAGER
// ============================================================

class BrowserManager {

    constructor(
        accountManager
    ) {

        this.windows = [];

        this.accountManager =
            accountManager;

        if (
            !this.accountManager
        ) {

            throw new Error(
                'BrowserManager necesita un AccountManager'
            );
        }

        this.kuroSwfInterceptor =
            null;

        this.kuroSwfProxyReady =
            null;

        this.initializeKuroSwfInterceptor();
    }

    // ========================================================
    // RUTA CARPETA SWF
    // ========================================================

    getLocalSwfDirectory() {

        return path.join(
            __dirname,
            '..',
            '..',
            'cache',
            'swf'
        );
    }

    // ========================================================
    // BUSCAR SWF LOCAL
    // ========================================================

    getLocalSwfPath(
        url
    ) {

        try {

            const parsed =
                new URL(
                    url
                );

            const filename =
                path.basename(
                    parsed.pathname
                );

            if (
                !filename ||
                !filename
                    .toLowerCase()
                    .endsWith('.swf')
            ) {

                return null;
            }

            const swfDirectory =
                path.resolve(
                    this.getLocalSwfDirectory()
                );

            const localPath =
                path.resolve(
                    swfDirectory,
                    filename
                );

            if (
                !localPath.startsWith(
                    swfDirectory +
                    path.sep
                )
            ) {

                return null;
            }

            if (
                !fs.existsSync(
                    localPath
                )
            ) {

                return null;
            }

            const stats =
                fs.statSync(
                    localPath
                );

            if (
                !stats.isFile()
            ) {

                return null;
            }

            return localPath;

        } catch (
            error
        ) {

            return null;
        }
    }

    // ========================================================
    // CACHE SELECTIVO PARA SWF LOCALES
    // ========================================================

    installLocalSwfCacheBypass(
        accountSession,
        accountId
    ) {

        if (
            accountSession.__kuroLocalSwfCacheBypassInstalled
        ) {

            return;
        }

        accountSession.webRequest.onBeforeSendHeaders(
            {
                urls: [
                    `https://${KURO_SWF_HOST}/*.swf*`
                ]
            },
            (
                details,
                callback
            ) => {

                const localPath =
                    this.getLocalSwfPath(
                        details.url
                    );

                if (
                    !localPath
                ) {

                    callback({
                        requestHeaders:
                            details.requestHeaders
                    });

                    return;
                }

                console.log('');
                console.log(
                    '========================================'
                );

                console.log(
                    '[KURO CACHE] SWF LOCAL'
                );

                console.log(
                    `Cuenta: ${accountId}`
                );

                console.log(
                    `URL: ${details.url}`
                );

                console.log(
                    `Local: ${localPath}`
                );

                console.log(
                    'Bypass solamente para este SWF.'
                );

                console.log(
                    '========================================'
                );

                console.log('');

                const headers =
                    {
                        ...details.requestHeaders
                    };

                headers[
                    'Cache-Control'
                ] =
                    'no-cache, no-store';

                headers[
                    'Pragma'
                ] =
                    'no-cache';

                callback({
                    requestHeaders:
                        headers
                });
            }
        );

        accountSession.webRequest.onResponseStarted(
            {
                urls: [
                    `https://${KURO_SWF_HOST}/*.swf*`
                ]
            },
            (
                details
            ) => {

                const localPath =
                    this.getLocalSwfPath(
                        details.url
                    );

                if (
                    !localPath
                ) {

                    return;
                }

                console.log(
                    `[KURO CACHE] SWF respuesta - Cuenta ${accountId}`
                );

                console.log(
                    `URL: ${details.url}`
                );

                console.log(
                    `fromCache: ${
                        details.fromCache
                            ? 'SÍ'
                            : 'NO'
                    }`
                );
            }
        );

        accountSession.__kuroLocalSwfCacheBypassInstalled =
            true;
    }

    // ========================================================
    // SWF INTERCEPTOR
    // ========================================================

    initializeKuroSwfInterceptor() {

        try {

            const entryPath =
                path.join(
                    __dirname,
                    '..',
                    '..',
                    'cache',
                    'swf',
                    'entry.swf'
                );

            console.log('');
            console.log(
                '========================================'
            );

            console.log(
                '[KURO SWF] Inicializando interceptor'
            );

            console.log(
                `Host: ${KURO_SWF_HOST}`
            );

            console.log(
                `Entry: ${entryPath}`
            );

            console.log(
                '========================================'
            );

            console.log('');

            this.kuroSwfInterceptor =
                new SwfInterceptor({

                    accountId:
                        'GLOBAL',

                    entryPath:
                        entryPath
                });

            app.on(
                'certificate-error',
                (
                    event,
                    webContents,
                    url,
                    error,
                    certificate,
                    callback
                ) => {

                    if (
                        url.startsWith(
                            `https://${KURO_SWF_HOST}/`
                        )
                    ) {

                        event.preventDefault();

                        callback(
                            true
                        );

                        return;
                    }

                    callback(
                        false
                    );
                }
            );

            this.kuroSwfProxyReady =
                this.kuroSwfInterceptor
                    .start(
                        null
                    )
                    .then(
                        (
                            result
                        ) => {

                            console.log(
                                `[KURO SWF] Proxy: ${
                                    result
                                        ? 'OK'
                                        : 'FALLÓ'
                                }`
                            );

                            return result;
                        }
                    )
                    .catch(
                        (
                            error
                        ) => {

                            console.error(
                                '[KURO SWF] Error:',
                                error
                            );

                            return false;
                        }
                    );

        } catch (
            error
        ) {

            console.error(
                '[KURO SWF] Error creando interceptor:',
                error
            );

            this.kuroSwfProxyReady =
                Promise.resolve(
                    false
                );
        }
    }

    // ========================================================
    // REGIÓN
    // ========================================================

    getAccountRegion(
        accountId
    ) {

        const account =
            this.accountManager.getAccount(
                accountId
            );

        if (
            !account
        ) {

            return 'es';
        }

        const validRegions = [
            'es',
            'en',
            'pt',
            'fr'
        ];

        const region =
            String(
                account.region || 'es'
            )
            .trim()
            .toLowerCase();

        return validRegions.includes(
            region
        )
            ? region
            : 'es';
    }

    // ========================================================
    // URL SERVIDOR
    // ========================================================

    buildServerUrl(
        server,
        region = 'es'
    ) {

        const validRegions = [
            'es',
            'en',
            'pt',
            'fr'
        ];

        let normalizedRegion =
            String(
                region || 'es'
            )
            .trim()
            .toLowerCase();

        if (
            !validRegions.includes(
                normalizedRegion
            )
        ) {

            normalizedRegion =
                'es';
        }

        let normalizedServer =
            String(
                server || ''
            )
            .trim()
            .toLowerCase();

        if (
            /^\d+$/.test(
                normalizedServer
            )
        ) {

            normalizedServer =
                `s${normalizedServer}`;
        }

        return (
            `https://naruto.narutowebgame.com/${normalizedRegion}/serverlist/${normalizedServer}` +
            '?leftbar_collapse=yes&logintype=4'
        );
    }

    // ========================================================
    // URL BASE
    // ========================================================

    buildBaseUrl(
        region = 'es'
    ) {

        const validRegions = [
            'es',
            'en',
            'pt',
            'fr'
        ];

        let normalizedRegion =
            String(
                region || 'es'
            )
            .trim()
            .toLowerCase();

        if (
            !validRegions.includes(
                normalizedRegion
            )
        ) {

            normalizedRegion =
                'es';
        }

        return (
            `https://naruto.narutowebgame.com/${normalizedRegion}/serverlist`
        );
    }

    // ========================================================
    // LIMPIAR CACHE DE UNA CUENTA
    // ========================================================

    async clearAccountCache(
        win,
        accountId
    ) {

        if (
            !win ||
            win.isDestroyed()
        ) {

            return false;
        }

        console.log('');
        console.log(
            '========================================'
        );

        console.log(
            `[KURO CACHE] LIMPIAR CACHE - Cuenta ${accountId}`
        );

        console.log(
            `BrowserWindow: ${win.id}`
        );

        console.log(
            'Se conservarán cookies y sesión.'
        );

        console.log(
            '========================================'
        );

        console.log('');

        try {

            const accountSession =
                win.webContents.session;

            if (
                !accountSession
            ) {

                console.error(
                    '[KURO CACHE] No se encontró la sesión.'
                );

                return false;
            }

            await accountSession.clearCache();

            console.log(
                `[KURO CACHE] Cache eliminada - Cuenta ${accountId}`
            );

            console.log(
                '[KURO CACHE] Cookies conservadas.'
            );

            console.log(
                '[KURO CACHE] Sesión conservada.'
            );

            // ==================================================
            // DESPUÉS DE LIMPIAR CACHE:
            // RESET DEL JUEGO
            // ==================================================

            setTimeout(
                () => {

                    if (
                        !win.isDestroyed()
                    ) {

                        this.resetWindow(
                            win,
                            accountId
                        );
                    }

                },
                250
            );

            return true;

        } catch (
            error
        ) {

            console.error(
                `[KURO CACHE] Error limpiando cache - Cuenta ${accountId}:`,
                error
            );

            return false;
        }
    }

    // ========================================================
    // MUTE
    // ========================================================

    toggleWindowMute(
        win,
        accountId
    ) {

        if (
            !win ||
            win.isDestroyed()
        ) {

            return;
        }

        try {

            const muted =
                win.webContents.isAudioMuted();

            const newMuted =
                !muted;

            win.webContents.setAudioMuted(
                newMuted
            );

            console.log(
                `[KURO AUDIO] Cuenta ${accountId}: ${
                    newMuted
                        ? 'MUTE'
                        : 'sonido ACTIVADO'
                }`
            );

            // ==================================================
            // ACTUALIZAR ICONO
            // ==================================================

            const icon =
                newMuted
                    ? '🔇'
                    : '🔊';

            win.webContents.executeJavaScript(
                `
                    (() => {

                        const button =
                            document.getElementById(
                                'kuro-volume-button'
                            );

                        if (
                            button
                        ) {

                            button.textContent =
                                '${icon}';

                        }

                    })();
                `,
                true
            )
            .catch(
                () => {}
            );

        } catch (
            error
        ) {

            console.error(
                `[KURO AUDIO] Error mute cuenta ${accountId}:`,
                error
            );
        }
    }

    // ========================================================
    // TOOLBAR
    // ========================================================

    installKuroToolbar(
        win,
        accountId
    ) {

        if (
            !win ||
            win.isDestroyed()
        ) {

            return;
        }

        try {

            const zoom =
                typeof win.__kuroZoomFactor ===
                    'number'
                    ? win.__kuroZoomFactor
                    : 1;

            const percent =
                Math.round(
                    zoom * 100
                );

            const muted =
                win.webContents.isAudioMuted();

            const volumeIcon =
                muted
                    ? '🔇'
                    : '🔊';

            const toolbarScript = `
                (() => {

                    try {

                        // ====================================
                        // ELIMINAR TOOLBAR ANTERIOR
                        // ====================================

                        const oldToolbar =
                            document.getElementById(
                                'kuro-browser-toolbar'
                            );

                        if (
                            oldToolbar
                        ) {

                            oldToolbar.remove();
                        }

                        const oldStyle =
                            document.getElementById(
                                'kuro-browser-toolbar-style'
                            );

                        if (
                            oldStyle
                        ) {

                            oldStyle.remove();
                        }

                        // ====================================
                        // CREAR TOOLBAR
                        // ====================================

                        const toolbar =
                            document.createElement(
                                'div'
                            );

                        toolbar.id =
                            'kuro-browser-toolbar';

                        toolbar.innerHTML = \`
                            <div
                                id="kuro-toolbar-content"
                            >

                                <button
                                    id="kuro-reset"
                                    title="Actualizar juego"
                                >
                                    ↻
                                </button>

                                <button
                                    id="kuro-zoom-out"
                                    title="Disminuir zoom"
                                >
                                    −
                                </button>

                                <span
                                    id="kuro-zoom-value"
                                >
                                    ${percent}%
                                </span>

                                <button
                                    id="kuro-zoom-in"
                                    title="Aumentar zoom"
                                >
                                    +
                                </button>

                                <button
                                    id="kuro-clear-cache"
                                    title="Limpiar caché de esta cuenta"
                                >
                                    🧹
                                </button>

                                <button
                                    id="kuro-volume-button"
                                    title="Silenciar / activar sonido"
                                >
                                    ${volumeIcon}
                                </button>

                            </div>
                        \`;

                        // ====================================
                        // ESTILOS
                        // ====================================

                        const style =
                            document.createElement(
                                'style'
                            );

                        style.id =
                            'kuro-browser-toolbar-style';

                        style.textContent = \`

                            #kuro-browser-toolbar {

                                position:
                                    fixed;

                                top:
                                    0;

                                left:
                                    50%;

                                transform:
                                    translateX(-50%);

                                width:
                                    auto;

                                min-width:
                                    250px;

                                height:
                                    29px;

                                box-sizing:
                                    border-box;

                                display:
                                    flex;

                                align-items:
                                    center;

                                justify-content:
                                    center;

                                padding:
                                    0 7px;

                                background:
                                    linear-gradient(
                                        to bottom,
                                        #292929,
                                        #1b1b1b
                                    );

                                border:
                                    1px solid #111;

                                border-top:
                                    none;

                                border-radius:
                                    0 0 5px 5px;

                                color:
                                    #eeeeee;

                                font-family:
                                    Arial,
                                    Helvetica,
                                    sans-serif;

                                font-size:
                                    12px;

                                z-index:
                                    2147483647;

                                user-select:
                                    none;

                                -webkit-user-select:
                                    none;

                                box-shadow:
                                    0 2px 5px
                                    rgba(
                                        0,
                                        0,
                                        0,
                                        0.45
                                    );
                            }

                            #kuro-toolbar-content {

                                display:
                                    flex;

                                align-items:
                                    center;

                                justify-content:
                                    center;

                                height:
                                    100%;

                                gap:
                                    3px;
                            }

                            #kuro-browser-toolbar button {

                                width:
                                    27px;

                                height:
                                    23px;

                                margin:
                                    0;

                                padding:
                                    0;

                                border:
                                    1px solid #555;

                                border-radius:
                                    3px;

                                background:
                                    #303030;

                                color:
                                    #eeeeee;

                                font-size:
                                    16px;

                                line-height:
                                    20px;

                                cursor:
                                    pointer;

                                outline:
                                    none;
                            }

                            #kuro-browser-toolbar button:hover {

                                background:
                                    #414141;

                                border-color:
                                    #777;
                            }

                            #kuro-browser-toolbar button:active {

                                background:
                                    #171717;
                            }

                            #kuro-zoom-value {

                                min-width:
                                    42px;

                                text-align:
                                    center;

                                color:
                                    #dddddd;

                                font-size:
                                    11px;

                                font-weight:
                                    bold;
                            }

                            #kuro-volume-button {

                                margin-left:
                                    5px;

                                border-left:
                                    1px solid #555 !important;
                            }

                        \`;

                        document.documentElement
                            .appendChild(
                                style
                            );

                        document.documentElement
                            .appendChild(
                                toolbar
                            );

                        // ====================================
                        // RESET
                        // ====================================

                        const resetButton =
                            document.getElementById(
                                'kuro-reset'
                            );

                        if (
                            resetButton
                        ) {

                            resetButton.addEventListener(
                                'click',
                                () => {

                                    console.log(
                                        '[KURO UI] Botón RESET pulsado'
                                    );

                                    if (
                                        window.kuroAPI &&
                                        typeof window.kuroAPI.reload ===
                                            'function'
                                    ) {

                                        console.log(
                                            '[KURO UI] Enviando kuro-reload'
                                        );

                                        window.kuroAPI.reload();

                                    } else {

                                        console.error(
                                            '[KURO UI] kuroAPI.reload NO disponible'
                                        );
                                    }
                                }
                            );
                        }

                        // ====================================
                        // ZOOM OUT
                        // ====================================

                        const zoomOut =
                            document.getElementById(
                                'kuro-zoom-out'
                            );

                        if (
                            zoomOut
                        ) {

                            zoomOut.addEventListener(
                                'click',
                                () => {

                                    window.postMessage(
                                        {
                                            type:
                                                'KURO_ZOOM_OUT'
                                        },
                                        '*'
                                    );
                                }
                            );
                        }

                        // ====================================
                        // ZOOM IN
                        // ====================================

                        const zoomIn =
                            document.getElementById(
                                'kuro-zoom-in'
                            );

                        if (
                            zoomIn
                        ) {

                            zoomIn.addEventListener(
                                'click',
                                () => {

                                    window.postMessage(
                                        {
                                            type:
                                                'KURO_ZOOM_IN'
                                        },
                                        '*'
                                    );
                                }
                            );
                        }

                        // ====================================
                        // CACHE
                        // ====================================

                        const clearCache =
                            document.getElementById(
                                'kuro-clear-cache'
                            );

                        if (
                            clearCache
                        ) {

                            clearCache.addEventListener(
                                'click',
                                () => {

                                    console.log(
                                        '[KURO UI] Limpiar caché pulsado'
                                    );

                                    if (
                                        window.kuroAPI &&
                                        typeof window.kuroAPI.clearCache ===
                                            'function'
                                    ) {

                                        window.kuroAPI.clearCache();

                                    } else {

                                        console.error(
                                            '[KURO UI] kuroAPI.clearCache NO disponible'
                                        );
                                    }
                                }
                            );
                        }

                        // ====================================
                        // MUTE
                        // ====================================

                        const volumeButton =
                            document.getElementById(
                                'kuro-volume-button'
                            );

                        if (
                            volumeButton
                        ) {

                            volumeButton.addEventListener(
                                'click',
                                () => {

                                    console.log(
                                        '[KURO UI] Mute pulsado'
                                    );

                                    if (
                                        window.kuroAPI &&
                                        typeof window.kuroAPI.toggleMute ===
                                            'function'
                                    ) {

                                        window.kuroAPI.toggleMute();

                                    } else {

                                        console.error(
                                            '[KURO UI] kuroAPI.toggleMute NO disponible'
                                        );
                                    }
                                }
                            );
                        }

                        console.log(
                            '[KURO UI] Toolbar instalada'
                        );

                    } catch (
                        error
                    ) {

                        console.error(
                            '[KURO UI] Error:',
                            error
                        );
                    }

                })();
            `;

            // ==================================================
            // BRIDGE
            // ==================================================

            win.webContents.executeJavaScript(
                `
                    (() => {

                        if (
                            window.__kuroToolbarBridgeInstalled
                        ) {

                            return;
                        }

                        window.__kuroToolbarBridgeInstalled =
                            true;

                        window.addEventListener(
                            'message',
                            (
                                event
                            ) => {

                                if (
                                    !event.data
                                ) {

                                    return;
                                }

                                if (
                                    event.data.type ===
                                    'KURO_ZOOM_OUT'
                                ) {

                                    console.log(
                                        'KURO_UI_ZOOM_OUT'
                                    );
                                }

                                if (
                                    event.data.type ===
                                    'KURO_ZOOM_IN'
                                ) {

                                    console.log(
                                        'KURO_UI_ZOOM_IN'
                                    );
                                }

                            }
                        );

                    })();
                `,
                true
            )
            .catch(
                () => {}
            );

            // ==================================================
            // ACCIONES
            // ==================================================

            if (
                !win.__kuroToolbarActionsInstalled
            ) {

                win.webContents.on(
                    'console-message',
                    (
                        event,
                        level,
                        message
                    ) => {

                        if (
                            message ===
                            'KURO_UI_ZOOM_OUT'
                        ) {

                            this.changeZoom(
                                win,
                                -0.1
                            );

                            return;
                        }

                        if (
                            message ===
                            'KURO_UI_ZOOM_IN'
                        ) {

                            this.changeZoom(
                                win,
                                0.1
                            );
                        }

                    }
                );

                win.__kuroToolbarActionsInstalled =
                    true;
            }

            win.webContents.executeJavaScript(
                toolbarScript,
                true
            )
            .catch(
                (
                    error
                ) => {

                    console.error(
                        `[KURO UI] Error toolbar cuenta ${accountId}:`,
                        error
                    );
                }
            );

        } catch (
            error
        ) {

            console.error(
                `[KURO UI] Error toolbar cuenta ${accountId}:`,
                error
            );
        }
    }

    // ========================================================
    // ZOOM
    // ========================================================

    changeZoom(
        win,
        amount
    ) {

        if (
            !win ||
            win.isDestroyed()
        ) {

            return;
        }

        let zoom =
            typeof win.__kuroZoomFactor ===
                'number'
                ? win.__kuroZoomFactor
                : 1;

        zoom +=
            amount;

        if (
            zoom < 0.5
        ) {

            zoom =
                0.5;
        }

        if (
            zoom > 1.5
        ) {

            zoom =
                1.5;
        }

        zoom =
            Math.round(
                zoom * 10
            ) / 10;

        win.__kuroZoomFactor =
            zoom;

        try {

            win.webContents.setZoomFactor(
                zoom
            );

            const percent =
                Math.round(
                    zoom * 100
                );

            win.webContents.executeJavaScript(
                `
                    (() => {

                        const value =
                            document.getElementById(
                                'kuro-zoom-value'
                            );

                        if (
                            value
                        ) {

                            value.textContent =
                                '${percent}%';
                        }

                    })();
                `,
                true
            )
            .catch(
                () => {}
            );

            console.log(
                `[KURO UI] Zoom: ${percent}%`
            );

        } catch (
            error
        ) {

            console.error(
                '[KURO UI] Error zoom:',
                error
            );
        }
    }

    // ========================================================
    // RESET DEL JUEGO
    // ========================================================

    resetWindow(
        win,
        accountId
    ) {

        if (
            !win ||
            win.isDestroyed()
        ) {

            return;
        }

        console.log('');
        console.log(
            '========================================'
        );

        console.log(
            `[KURO UI] RESET - Cuenta ${accountId}`
        );

        console.log(
            `BrowserWindow: ${win.id}`
        );

        console.log(
            `WebContents: ${win.webContents.id}`
        );

        console.log(
            `URL actual: ${win.webContents.getURL()}`
        );

        console.log(
            '[KURO RESET] Buscando #home_playFrame...'
        );

        console.log(
            '========================================'
        );

        console.log('');

        try {

            // ==================================================
            // RESTAURAR ZOOM
            // ==================================================

            win.__kuroZoomFactor =
                1;

            win.webContents.setZoomFactor(
                1
            );

            // ==================================================
            // SCRIPT RESET
            // ==================================================

            const resetScript = `
                (() => {

                    try {

                        console.log(
                            '[KURO RESET] Buscando home_playFrame...'
                        );

                        const frame =
                            document.getElementById(
                                'home_playFrame'
                            );

                        if (
                            !frame
                        ) {

                            console.log(
                                '[KURO RESET] home_playFrame NO existe.'
                            );

                            return {
                                success:
                                    false,

                                reason:
                                    'frame-not-found'
                            };
                        }

                        const currentSrc =
                            frame.src;

                        console.log(
                            '[KURO RESET] home_playFrame encontrado.'
                        );

                        console.log(
                            '[KURO RESET] URL:',
                            currentSrc
                        );

                        console.log(
                            '[KURO RESET] Recargando iframe del juego...'
                        );

                        frame.src =
                            frame.src;

                        console.log(
                            '[KURO RESET] iframe recargado.'
                        );

                        return {
                            success:
                                true,

                            reason:
                                'game-frame-reloaded',

                            url:
                                currentSrc
                        };

                    } catch (
                        error
                    ) {

                        console.error(
                            '[KURO RESET] Error:',
                            error
                        );

                        return {
                            success:
                                false,

                            reason:
                                'javascript-error',

                            error:
                                String(
                                    error
                                )
                        };
                    }

                })();
            `;

            win.webContents
                .executeJavaScript(
                    resetScript,
                    true
                )
                .then(
                    (
                        result
                    ) => {

                        console.log('');
                        console.log(
                            '========================================'
                        );

                        console.log(
                            `[KURO RESET] Resultado - Cuenta ${accountId}`
                        );

                        console.log(
                            result
                        );

                        console.log(
                            '========================================'
                        );

                        console.log('');

                        if (
                            !result ||
                            !result.success
                        ) {

                            console.log(
                                '[KURO RESET] No se encontró el frame del juego.'
                            );

                            console.log(
                                '[KURO RESET] Ejecutando reload() como fallback.'
                            );

                            if (
                                !win.isDestroyed()
                            ) {

                                win.webContents.reload();
                            }

                            return;
                        }

                        console.log(
                            '[KURO RESET] RESET DEL JUEGO COMPLETADO.'
                        );

                    }
                )
                .catch(
                    (
                        error
                    ) => {

                        console.error('');
                        console.error(
                            '========================================'
                        );

                        console.error(
                            `[KURO RESET] Error ejecutando reset - Cuenta ${accountId}`
                        );

                        console.error(
                            error
                        );

                        console.error(
                            '[KURO RESET] Ejecutando fallback reload().'
                        );

                        console.error(
                            '========================================'
                        );

                        console.error('');

                        if (
                            !win.isDestroyed()
                        ) {

                            try {

                                win.webContents.reload();

                            } catch (
                                reloadError
                            ) {

                                console.error(
                                    '[KURO RESET] Error en fallback:',
                                    reloadError
                                );
                            }
                        }
                    }
                );

        } catch (
            error
        ) {

            console.error('');
            console.error(
                '========================================'
            );

            console.error(
                `[KURO RESET] Error general - Cuenta ${accountId}`
            );

            console.error(
                error
            );

            console.error(
                '[KURO RESET] Ejecutando fallback final.'
            );

            console.error(
                '========================================'
            );

            console.error('');

            try {

                if (
                    !win.isDestroyed()
                ) {

                    win.webContents.reload();
                }

            } catch (
                reloadError
            ) {

                console.error(
                    '[KURO RESET] Fallback también falló:',
                    reloadError
                );
            }
        }
    }

    // ========================================================
// AUTO LOGIN
// ========================================================

async autoLogin(
    win,
    accountId
) {

    const account =
        this.accountManager.getAccount(
            accountId
        );

    if (
        !account
    ) {

        console.error(
            `AutoLogin: no existe la cuenta ${accountId}`
        );

        return;
    }

    const password =
        this.accountManager.getPassword(
            accountId
        );

    if (
        !account.username
    ) {

        console.log(
            `Cuenta ${accountId}: no tiene correo guardado.`
        );

        return;
    }

    if (
        !password
    ) {

        console.log(
            `Cuenta ${accountId}: no tiene contraseña guardada.`
        );

        return;
    }

    console.log('');
    console.log(
        '========================================'
    );

    console.log(
        `AUTO LOGIN - Cuenta ${accountId}`
    );

    console.log(
        `Correo: ${account.username}`
    );

    console.log(
        `Región: ${this.getAccountRegion(accountId)}`
    );

    console.log(
        'Contraseña: [guardada]'
    );

    console.log(
        '========================================'
    );

    try {

        const result =
            await win.webContents.executeJavaScript(

                `(async () => {

                    const wait =
                        (ms) =>
                            new Promise(
                                resolve =>
                                    setTimeout(
                                        resolve,
                                        ms
                                    )
                            );

                    let emailInput =
                        null;

                    let passwordInput =
                        null;

                    let loginButton =
                        null;

                    let loginContainer =
                        null;

                    // ========================================
                    // BUSCAR FORMULARIO
                    // ========================================

                    for (
                        let i = 0;
                        i < 40;
                        i++
                    ) {

                        emailInput =
                            document.getElementById(
                                'user_email'
                            );

                        passwordInput =
                            document.getElementById(
                                'user_password'
                            );

                        loginButton =
                            document.querySelector(
                                '.login_btn'
                            );

                        if (
                            emailInput &&
                            passwordInput &&
                            loginButton
                        ) {

                            break;
                        }

                        await wait(
                            250
                        );
                    }

                    if (
                        !emailInput ||
                        !passwordInput ||
                        !loginButton
                    ) {

                        return {
                            success:
                                false,

                            reason:
                                'login-form-not-found'
                        };
                    }

                    if (
                        emailInput.value &&
                        passwordInput.value
                    ) {

                        return {
                            success:
                                false,

                            reason:
                                'already-filled'
                        };
                    }

                    // ========================================
                    // OCULTAR FORMULARIO
                    // ANTES DE ESCRIBIR CREDENCIALES
                    // ========================================

                    loginContainer =
                        loginButton.closest(
                            'form'
                        ) ||
                        loginButton.parentElement;

                    if (
                        loginContainer
                    ) {

                        loginContainer.style.visibility =
                            'hidden';

                        loginContainer.style.pointerEvents =
                            'none';

                    } else {

                        emailInput.style.visibility =
                            'hidden';

                        passwordInput.style.visibility =
                            'hidden';

                        loginButton.style.visibility =
                            'hidden';
                    }

                    // ========================================
                    // ESCRIBIR CORREO
                    // ========================================

                    emailInput.focus();

                    emailInput.value =
                        ${JSON.stringify(
                            account.username
                        )};

                    emailInput.dispatchEvent(
                        new Event(
                            'input',
                            {
                                bubbles:
                                    true
                            }
                        )
                    );

                    emailInput.dispatchEvent(
                        new Event(
                            'change',
                            {
                                bubbles:
                                    true
                            }
                        )
                    );

                    // ========================================
                    // ESCRIBIR CONTRASEÑA
                    // ========================================

                    passwordInput.focus();

                    passwordInput.value =
                        ${JSON.stringify(
                            password
                        )};

                    passwordInput.dispatchEvent(
                        new Event(
                            'input',
                            {
                                bubbles:
                                    true
                            }
                        )
                    );

                    passwordInput.dispatchEvent(
                        new Event(
                            'change',
                            {
                                bubbles:
                                    true
                            }
                        )
                    );

                    await wait(
                        300
                    );

                    console.log(
                        '[KURO LOGIN] CLICK LOGIN'
                    );

                    // ========================================
                    // HACER CLICK EN ENTRAR
                    // ========================================

                    loginButton.click();

                    // ========================================
                    // FALLBACK
                    // ========================================
                    // Si por alguna razón el login no navega,
                    // mostramos nuevamente el formulario.

                    setTimeout(
                        () => {

                            try {

                                if (
                                    loginContainer
                                ) {

                                    loginContainer.style.visibility =
                                        '';

                                    loginContainer.style.pointerEvents =
                                        '';

                                } else {

                                    emailInput.style.visibility =
                                        '';

                                    passwordInput.style.visibility =
                                        '';

                                    loginButton.style.visibility =
                                        '';
                                }

                            } catch (
                                error
                            ) {

                                console.log(
                                    '[KURO LOGIN] No se pudo restaurar formulario:',
                                    error
                                );
                            }

                        },
                        5000
                    );

                    return {
                        success:
                            true,

                        reason:
                            'login-clicked'
                    };

                })()`,

                true
            );

        console.log(
            `Cuenta ${accountId} - AutoLogin:`,
            result
        );

    } catch (
        error
    ) {

        console.error(
            `Cuenta ${accountId} - Error AutoLogin:`,
            error
        );
    }
}

    // ========================================================
    // CREAR VENTANA
    // ========================================================

    createWindow(
        options = {}
    ) {

        const {
            url =
                'https://naruto.narutowebgame.com/es/serverlist',

            isMain =
                false,

            accountId =
                1

        } = options;

        // ====================================================
        // SESIÓN
        // ====================================================

        const partition =
            `persist:account-${accountId}`;

        const accountSession =
            session.fromPartition(
                partition
            );

        // ====================================================
        // INTERCEPTOR FLV / GIF
        // ====================================================

        if (
            !accountSession.__kuroResourceInterceptorInstalled
        ) {

            accountSession.webRequest.onBeforeRequest(
                {
                    urls: [
                        '*://*/*.flv*',
                        '*://*/*.gif*'
                    ]
                },
                (
                    details,
                    callback
                ) => {

                    const requestUrl =
                        String(
                            details.url || ''
                        )
                        .toLowerCase();

                    if (
                        requestUrl.includes(
                            '.flv'
                        )
                    ) {

                        console.log(
                            `[KURO] FLV BLOQUEADO: ${details.url}`
                        );

                        callback({
                            cancel:
                                true
                        });

                        return;
                    }

                    if (
                        requestUrl.includes(
                            '.gif'
                        )
                    ) {

                        console.log(
                            `[KURO] GIF BLOQUEADO: ${details.url}`
                        );

                        callback({
                            cancel:
                                true
                        });

                        return;
                    }

                    callback({
                        cancel:
                            false
                    });
                }
            );

            accountSession.__kuroResourceInterceptorInstalled =
                true;
        }

        // ====================================================
        // BYPASS SWF LOCAL
        // ====================================================

        this.installLocalSwfCacheBypass(
            accountSession,
            accountId
        );

        const region =
            this.getAccountRegion(
                accountId
            );

        console.log(
            `Creando ventana para cuenta ${accountId}`
        );

        console.log(
            `Sesión: ${partition}`
        );

        console.log(
            `Región: ${region}`
        );

        // ====================================================
        // BROWSER WINDOW
        // ====================================================

        const win =
            new BrowserWindow({

                width:
                    1400,

                height:
                    800,

                title:
                    `NarutoBrowserKuro - Cuenta ${accountId}`,

                closable:
                    true,

                webPreferences: {

                    devTools:
                        true,

                    nodeIntegration:
                        false,

                    contextIsolation:
                        true,

                    plugins:
                        true,

                    preload:
                        path.join(
                            __dirname,
                            '..',
                            'preload.js'
                        ),

                    session:
                        accountSession
                }
            });

        // ====================================================
        // ESTADO INICIAL
        // ====================================================

        win.__kuroZoomFactor =
            1;

        win.__kuroSwfInterceptor =
            this.kuroSwfInterceptor;

        // ====================================================
        // IDENTIFICACIÓN
        // ====================================================

        console.log('');
        console.log(
            '========================================'
        );

        console.log(
            '[KURO WINDOW CREATE]'
        );

        console.log(
            `Cuenta: ${accountId}`
        );

        console.log(
            `BrowserWindow: ${win.id}`
        );

        console.log(
            `WebContents: ${win.webContents.id}`
        );

        console.log(
            `URL: ${url}`
        );

        console.log(
            '========================================'
        );

        console.log('');

        // ====================================================
        // IPC
        // ====================================================

        win.webContents.on(
            'ipc-message',
            (
                event,
                channel,
                ...args
            ) => {

                // ============================================
                // RESET
                // ============================================

                if (
                    channel ===
                    'kuro-reload'
                ) {

                    console.log('');
                    console.log(
                        '[KURO IPC] RESET RECIBIDO'
                    );

                    this.resetWindow(
                        win,
                        accountId
                    );

                    return;
                }

                // ============================================
                // CLEAR CACHE
                // ============================================

                if (
                    channel ===
                    'kuro-clear-cache'
                ) {

                    console.log(
                        `[KURO IPC] CLEAR CACHE - Cuenta ${accountId}`
                    );

                    this.clearAccountCache(
                        win,
                        accountId
                    );

                    return;
                }

                // ============================================
                // MUTE
                // ============================================

                if (
                    channel ===
                    'kuro-toggle-mute'
                ) {

                    console.log(
                        `[KURO IPC] MUTE - Cuenta ${accountId}`
                    );

                    this.toggleWindowMute(
                        win,
                        accountId
                    );

                    return;
                }
            }
        );

        // ====================================================
        // DIAGNÓSTICO FRAMES
        // ====================================================

        win.webContents.on(
            'will-frame-navigate',
            (
                event,
                details
            ) => {

                console.log('');
                console.log(
                    '========================================'
                );

                console.log(
                    '[KURO FRAME WILL NAVIGATE]'
                );

                console.log(
                    `Cuenta: ${accountId}`
                );

                console.log(
                    `URL: ${details.url}`
                );

                console.log(
                    `MainFrame: ${details.isMainFrame}`
                );

                console.log(
                    `FrameName: ${details.frameName}`
                );

                console.log(
                    '========================================'
                );

                console.log('');
            }
        );

        win.webContents.on(
            'did-frame-navigate',
            (
                event,
                url,
                httpResponseCode,
                httpStatusText,
                isMainFrame,
                frameProcessId,
                frameRoutingId
            ) => {

                console.log('');
                console.log(
                    '[KURO FRAME NAVIGATION]'
                );

                console.log(
                    `Cuenta: ${accountId}`
                );

                console.log(
                    `URL: ${url}`
                );

                console.log(
                    `MainFrame: ${isMainFrame}`
                );

                console.log(
                    `HTTP: ${httpResponseCode}`
                );

                console.log('');
            }
        );

        // ====================================================
        // WATCHDOG
        // ====================================================

        win.on(
            'unresponsive',
            () => {

                console.log('');
                console.log(
                    '[KURO WATCH] RENDERER UNRESPONSIVE'
                );

                console.log(
                    `Cuenta: ${accountId}`
                );

                console.log(
                    `URL: ${win.webContents.getURL()}`
                );

                console.log('');
            }
        );

        win.on(
            'responsive',
            () => {

                console.log('');
                console.log(
                    '[KURO WATCH] RENDERER RESPONSIVE'
                );

                console.log(
                    `Cuenta: ${accountId}`
                );

                console.log('');
            }
        );

        win.webContents.on(
            'render-process-gone',
            (
                event,
                details
            ) => {

                console.log('');
                console.log(
                    '[KURO WATCH] RENDER PROCESS GONE'
                );

                console.log(
                    `Cuenta: ${accountId}`
                );

                console.log(
                    `Reason: ${details.reason}`
                );

                console.log(
                    `ExitCode: ${details.exitCode}`
                );

                console.log('');
            }
        );

        // ====================================================
        // NAVEGACIÓN
        // ====================================================

        const processServerNavigation =
            (newUrl) => {

                try {

                    const parsedUrl =
                        new URL(
                            newUrl
                        );

                    if (
                        parsedUrl.hostname !==
                        'naruto.narutowebgame.com'
                    ) {

                        return false;
                    }

                    const match =
                        parsedUrl.pathname.match(
                            /^\/(es|en|pt|fr)\/serverlist\/(s\d+)$/
                        );

                    if (
                        !match
                    ) {

                        return false;
                    }

                    const detectedRegion =
                        match[1];

                    const server =
                        match[2];

                    const accountRegion =
                        this.getAccountRegion(
                            accountId
                        );

                    if (
                        detectedRegion !==
                        accountRegion
                    ) {

                        const targetUrl =
                            this.buildServerUrl(
                                server,
                                accountRegion
                            );

                        this.accountManager
                            .setLastServer(
                                accountId,
                                server
                            );

                        win.loadURL(
                            targetUrl
                        );

                        return true;
                    }

                    this.accountManager
                        .setLastServer(
                            accountId,
                            server
                        );

                    const hasLeftbar =
                        parsedUrl.searchParams.get(
                            'leftbar_collapse'
                        ) === 'yes';

                    const hasLoginType =
                        parsedUrl.searchParams.get(
                            'logintype'
                        ) === '4';

                    if (
                        hasLeftbar &&
                        hasLoginType
                    ) {

                        return false;
                    }

                    const targetUrl =
                        this.buildServerUrl(
                            server,
                            accountRegion
                        );

                    win.loadURL(
                        targetUrl
                    );

                    return true;

                } catch (
                    error
                ) {

                    console.error(
                        '[KURO NAV] Error:',
                        error
                    );

                    return false;
                }
            };

        // ====================================================
        // DID START LOADING
        // ====================================================

        win.webContents.on(
            'did-start-loading',
            () => {

                console.log('');
                console.log(
                    '[KURO WINDOW] DID START LOADING'
                );

                console.log(
                    `Cuenta: ${accountId}`
                );

                console.log(
                    `BrowserWindow: ${win.id}`
                );

                console.log(
                    `WebContents: ${win.webContents.id}`
                );

                console.log(
                    `URL: ${win.webContents.getURL()}`
                );

                console.log('');
            }
        );

        // ====================================================
        // DID STOP LOADING
        // ====================================================

        win.webContents.on(
            'did-stop-loading',
            () => {

                console.log('');
                console.log(
                    '[KURO WINDOW] DID STOP LOADING'
                );

                console.log(
                    `Cuenta: ${accountId}`
                );

                console.log(
                    `URL: ${win.webContents.getURL()}`
                );

                console.log('');
            }
        );

        // ====================================================
        // WILL NAVIGATE
        // ====================================================

        win.webContents.on(
            'will-navigate',
            (
                event,
                newUrl
            ) => {

                try {

                    const parsedUrl =
                        new URL(
                            newUrl
                        );

                    if (
                        parsedUrl.hostname !==
                        'naruto.narutowebgame.com'
                    ) {

                        return;
                    }

                    const match =
                        parsedUrl.pathname.match(
                            /^\/(es|en|pt|fr)\/serverlist\/(s\d+)$/
                        );

                    if (
                        !match
                    ) {

                        return;
                    }

                    const server =
                        match[2];

                    const accountRegion =
                        this.getAccountRegion(
                            accountId
                        );

                    const detectedRegion =
                        match[1];

                    const hasLeftbar =
                        parsedUrl.searchParams.get(
                            'leftbar_collapse'
                        ) === 'yes';

                    const hasLoginType =
                        parsedUrl.searchParams.get(
                            'logintype'
                        ) === '4';

                    if (
                        detectedRegion ===
                            accountRegion &&
                        hasLeftbar &&
                        hasLoginType
                    ) {

                        this.accountManager
                            .setLastServer(
                                accountId,
                                server
                            );

                        return;
                    }

                    event.preventDefault();

                    const targetUrl =
                        this.buildServerUrl(
                            server,
                            accountRegion
                        );

                    this.accountManager
                        .setLastServer(
                            accountId,
                            server
                        );

                    win.loadURL(
                        targetUrl
                    );

                } catch (
                    error
                ) {

                    console.error(
                        '[KURO NAV] Error:',
                        error
                    );
                }
            }
        );

        // ====================================================
        // DID NAVIGATE
        // ====================================================

        win.webContents.on(
            'did-navigate',
            (
                event,
                newUrl
            ) => {

                console.log(
                    `[KURO NAV] DID NAVIGATE: ${newUrl}`
                );

                processServerNavigation(
                    newUrl
                );
            }
        );

        // ====================================================
        // DID NAVIGATE IN PAGE
        // ====================================================

        win.webContents.on(
            'did-navigate-in-page',
            (
                event,
                newUrl,
                isMainFrame
            ) => {

                console.log(
                    `[KURO NAV] IN PAGE: ${newUrl} | mainFrame=${isMainFrame}`
                );

                processServerNavigation(
                    newUrl
                );
            }
        );

        // ====================================================
        // DID FINISH LOAD
        // ====================================================

        win.webContents.on(
            'did-finish-load',
            () => {

                const currentUrl =
                    win.webContents.getURL();

                console.log('');
                console.log(
                    '========================================'
                );

                console.log(
                    '[KURO WINDOW] DID FINISH LOAD'
                );

                console.log(
                    `Cuenta: ${accountId}`
                );

                console.log(
                    `BrowserWindow: ${win.id}`
                );

                console.log(
                    `WebContents: ${win.webContents.id}`
                );

                console.log(
                    `URL: ${currentUrl}`
                );

                console.log(
                    '========================================'
                );

                console.log('');

                setTimeout(
                    () => {

                        if (
                            !win.isDestroyed()
                        ) {

                            this.installKuroToolbar(
                                win,
                                accountId
                            );

                        }

                    },
                    100
                );

                if (
                    currentUrl.includes(
                        '/login'
                    )
                ) {

                    setTimeout(
                        () => {

                            if (
                                !win.isDestroyed()
                            ) {

                                this.autoLogin(
                                    win,
                                    accountId
                                );
                            }

                        },
                        800
                    );

                } else {

                    console.log(
                        '[KURO LOGIN] No es login. AutoLogin omitido.'
                    );
                }
            }
        );

        // ====================================================
        // ERROR DE CARGA
        // ====================================================

        win.webContents.on(
            'did-fail-load',
            (
                event,
                errorCode,
                errorDescription,
                validatedURL,
                isMainFrame
            ) => {

                console.error('');
                console.error(
                    '[KURO NAV] DID FAIL LOAD'
                );

                console.error(
                    `Cuenta: ${accountId}`
                );

                console.error(
                    `Error: ${errorCode}`
                );

                console.error(
                    `Descripción: ${errorDescription}`
                );

                console.error(
                    `URL: ${validatedURL}`
                );

                console.error(
                    `MainFrame: ${isMainFrame}`
                );

                console.error('');
            }
        );

        // ====================================================
        // NEW WINDOW
        // ====================================================

        win.webContents.on(
            'new-window',
            (
                event,
                newUrl
            ) => {

                console.log('');
                console.log(
                    '****************************************'
                );

                console.log(
                    '[KURO NEW-WINDOW]'
                );

                console.log(
                    `Cuenta: ${accountId}`
                );

                console.log(
                    `URL solicitada: ${newUrl}`
                );

                console.log(
                    'Reutilizando ventana actual.'
                );

                console.log(
                    '****************************************'
                );

                console.log('');

                event.preventDefault();

                let targetUrl =
                    newUrl;

                try {

                    const parsedUrl =
                        new URL(
                            newUrl
                        );

                    const match =
                        parsedUrl.pathname.match(
                            /^\/(es|en|pt|fr)\/serverlist\/(s\d+)$/
                        );

                    if (
                        parsedUrl.hostname ===
                            'naruto.narutowebgame.com' &&
                        match
                    ) {

                        const server =
                            match[2];

                        const accountRegion =
                            this.getAccountRegion(
                                accountId
                            );

                        targetUrl =
                            this.buildServerUrl(
                                server,
                                accountRegion
                            );

                        this.accountManager
                            .setLastServer(
                                accountId,
                                server
                            );
                    }

                } catch (
                    error
                ) {

                    console.error(
                        '[KURO NEW-WINDOW] Error:',
                        error
                    );
                }

                win.loadURL(
                    targetUrl
                );
            }
        );

        // ====================================================
        // CIERRE
        // ====================================================

        win.on(
            'close',
            (
                event
            ) => {

                if (
                    isMain
                ) {

                    event.preventDefault();

                    dialog.showMessageBox(
                        win,
                        {

                            type:
                                'question',

                            buttons: [
                                'Cancelar',
                                'Salir'
                            ],

                            defaultId:
                                0,

                            cancelId:
                                0,

                            title:
                                'Cerrar NarutoBrowserKuro',

                            message:
                                '¿Quieres cerrar el navegador?',

                            detail:
                                'Se cerrarán todas las ventanas abiertas de Naruto Online.'
                        }
                    )
                    .then(
                        (
                            result
                        ) => {

                            if (
                                result.response ===
                                1
                            ) {

                                this.windows.forEach(
                                    (
                                        window
                                    ) => {

                                        if (
                                            window !== win &&
                                            !window.isDestroyed()
                                        ) {

                                            window.destroy();
                                        }
                                    }
                                );

                                this.windows = [];

                                win.removeAllListeners(
                                    'close'
                                );

                                win.close();
                            }
                        }
                    );

                } else {

                    this.removeWindow(
                        win
                    );

                    win.destroy();
                }
            }
        );

        // ====================================================
        // REGISTRAR VENTANA
        // ====================================================

        this.windows.push(
            win
        );

        // ====================================================
        // CARGAR URL
        // ====================================================

        const loadWindow =
            () => {

                if (
                    win.isDestroyed()
                ) {

                    return;
                }

                console.log(
                    `[KURO] Cargando URL cuenta ${accountId}: ${url}`
                );

                win.loadURL(
                    url
                );
            };

        if (
            this.kuroSwfProxyReady
        ) {

            this.kuroSwfProxyReady
                .then(
                    (
                        ready
                    ) => {

                        if (
                            ready
                        ) {

                            console.log(
                                `[KURO SWF] Proxy listo antes de cuenta ${accountId}`
                            );

                        } else {

                            console.warn(
                                '[KURO SWF] Proxy no confirmó estado listo'
                            );
                        }

                        loadWindow();
                    }
                )
                .catch(
                    (
                        error
                    ) => {

                        console.error(
                            '[KURO SWF] Error esperando proxy:',
                            error
                        );

                        loadWindow();
                    }
                );

        } else {

            loadWindow();
        }

        return win;
    }

    // ========================================================
    // ABRIR CUENTA
    // ========================================================

    openAccount(
        accountId
    ) {

        const account =
            this.accountManager.getAccount(
                accountId
            );

        if (
            !account
        ) {

            console.error(
                `No se encontró la cuenta ${accountId}`
            );

            return null;
        }

        const region =
            this.getAccountRegion(
                accountId
            );

        const startUrl =
            this.accountManager.getStartUrl(
                accountId
            );

        if (
            !startUrl
        ) {

            console.error(
                `No se pudo obtener la URL de inicio de la cuenta ${accountId}`
            );

            return null;
        }

        console.log('');
        console.log(
            '========================================'
        );

        console.log(
            `Abriendo cuenta: ${account.name}`
        );

        console.log(
            `ID: ${account.id}`
        );

        console.log(
            `Región: ${region}`
        );

        console.log(
            `Servidor: ${account.lastServer || 'Ninguno'}`
        );

        console.log(
            `URL: ${startUrl}`
        );

        console.log(
            '========================================'
        );

        console.log('');

        return this.createWindow({

            url:
                startUrl,

            isMain:
                false,

            accountId:
                accountId
        });
    }

    // ========================================================
    // ELIMINAR VENTANA
    // ========================================================

    removeWindow(
        win
    ) {

        this.windows =
            this.windows.filter(
                window =>
                    window !== win
            );
    }

    // ========================================================
    // OBTENER VENTANAS
    // ========================================================

    getWindows() {

        return this.windows;
    }
}

module.exports =
    BrowserManager;