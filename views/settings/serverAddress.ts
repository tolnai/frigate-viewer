import {ServerConnection} from '../../store/settings';

type Address = Pick<ServerConnection, 'protocol' | 'host' | 'port' | 'path'>;

// Ports of Frigate: without authentication and with TLS and login.
const defaultPorts = {http: 5000, https: 8971};

/** Port for the new protocol. A custom port is not changed. */
export const portForProtocol = (
  protocol: ServerConnection['protocol'],
  port: number | null,
) =>
  port === defaultPorts.http || port === defaultPorts.https
    ? defaultPorts[protocol]
    : port;

/** Splits an address copied from the browser. Undefined when the text is only a host name. */
export const parseAddress = (text: string): Address | undefined => {
  const match = text
    .trim()
    .match(/^(https?):\/\/([^/:?#]+)(?::(\d+))?(?:\/([^?#]*))?/i);
  if (!match) {
    return undefined;
  }
  const [, protocol, host, port, path] = match;
  return {
    protocol: protocol.toLowerCase() as Address['protocol'],
    host,
    port: port ? Number(port) : null,
    path: path ?? '',
  };
};

/** Address on the local network or in a VPN, where http is acceptable. */
export const isPrivateHost = (host: string) =>
  !host ||
  !/[.:]/.test(host) ||
  /^(10|127|192\.168|169\.254|172\.(1[6-9]|2\d|3[01])|100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7]))\./.test(
    host,
  ) ||
  /^\[?(f[cd]|fe80|::1)/i.test(host) ||
  /\.(local|lan|home|internal|home\.arpa|ts\.net)$/i.test(host);
