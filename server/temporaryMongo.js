import { fileURLToPath } from "node:url";
import { MongoMemoryReplSet } from "mongodb-memory-server-core";

export function startTemporaryMongo() {
  return MongoMemoryReplSet.create({
    binary: {
      version: "8.0.38",
      downloadDir: fileURLToPath(new URL("../node_modules/.cache/lab5-mongodb/", import.meta.url))
    },
    replSet: { count: 1, ip: "127.0.0.1" }
  });
}
