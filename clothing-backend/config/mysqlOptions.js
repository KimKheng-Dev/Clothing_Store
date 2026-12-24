const LOCAL_HOSTS = ["localhost", "127.0.0.1", "::1"];

/**
 * MySQL 8 password logins may need the server's public key. Fetching it without TLS is only safe
 * when the server is on this computer; a remote database should use TLS instead.
 */
export const getMysqlOptions = (host) => ({
  allowPublicKeyRetrieval: LOCAL_HOSTS.includes(host),
});
