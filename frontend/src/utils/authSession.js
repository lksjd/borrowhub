let sessionVersion = 0;


export function getSessionVersion() {
    return sessionVersion;
}


export function invalidateSession() {
    sessionVersion += 1;
}


export function isCurrentSession(version) {
    return version === sessionVersion;
}