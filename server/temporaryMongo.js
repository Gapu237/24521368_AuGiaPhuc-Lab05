import { fileURLToPath } from "node:url";
import { MongoMemoryServer } from "mongodb-memory-server-core";

export function startTemporaryMongo() {
  return MongoMemoryServer.create({
    binary: {
      version: "8.0.38",
      downloadDir: fileURLToPath(new URL("../node_modules/.cache/lab5-mongodb/", import.meta.url))
    },
    instance: { ip: "127.0.0.1" }
  });
}
