const path = require('path');

class ProfileManager {

    constructor() {
        this.profiles = new Map();
        this.profilesPath = path.join(
            __dirname,
            '..',
            '..',
            'data',
            'profiles'
        );
    }

    // ========================================================
    // CREAR PERFIL
    // ========================================================

    createProfile(accountId) {

        const profileId = `account-${accountId}`;

        const profile = {
            accountId: accountId,
            profileId: profileId,
            path: path.join(
                this.profilesPath,
                profileId
            )
        };

        this.profiles.set(
            accountId,
            profile
        );

        return profile;
    }

    // ========================================================
    // OBTENER PERFIL
    // ========================================================

    getProfile(accountId) {

        return this.profiles.get(accountId);
    }

    // ========================================================
    // OBTENER O CREAR PERFIL
    // ========================================================

    getOrCreateProfile(accountId) {

        let profile = this.getProfile(accountId);

        if (!profile) {
            profile = this.createProfile(accountId);
        }

        return profile;
    }

    // ========================================================
    // ELIMINAR PERFIL DE MEMORIA
    // ========================================================

    removeProfile(accountId) {

        this.profiles.delete(accountId);
    }

    // ========================================================
    // OBTENER TODOS LOS PERFILES
    // ========================================================

    getProfiles() {

        return Array.from(
            this.profiles.values()
        );
    }
}

module.exports = ProfileManager;