import { appendFileSync } from "node:fs";
import net from "node:net";
import { basename } from "node:path";

// Preloaded into the tested server with NODE_OPTIONS. Writes down where every
// outgoing connection of the process goes; it changes and blocks nothing.
const connect = net.Socket.prototype.connect;
net.Socket.prototype.connect = function (...args) {
  // Node passes its own calls as one array: [options, callback].
  const [first, second] = Array.isArray(args[0]) ? args[0] : args;
  const target =
    typeof first === "object"
      ? (first.path ?? `${first.host ?? "localhost"}:${first.port}`)
      : typeof first === "string" && Number.isNaN(Number(first))
        ? first
        : `${typeof second === "string" ? second : "localhost"}:${first}`;
  appendFileSync(
    process.env.STOCKMIND_CONNECTION_LOG,
    `${basename(process.argv[1] ?? "node")} ${target}\n`,
  );
  return connect.apply(this, args);
};
