// LOCAL TEST ONLY (loaded by party-local-test-server.mjs): accepts any host session, no database.
const user = { id: 'local-host', name: 'Chủ phòng thử', email: 'local@example.invalid' }
export async function requireHostUser() { return user }
export async function signInGoogle() { return { token: 'local', user } }
export async function revokeHostSession() {}
