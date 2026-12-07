import { cert, deleteApp, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import Pusher from "pusher";
import { Message } from "./Message.js";
import { startMessageStream } from "./changeStream.js";

export async function startChatServices(env = process.env) {
  const {
    FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY,
    PUSHER_APP_ID, PUSHER_KEY, PUSHER_SECRET, PUSHER_CLUSTER
  } = env;

  if (![FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY,
    PUSHER_APP_ID, PUSHER_KEY, PUSHER_SECRET, PUSHER_CLUSTER].every((value) => value?.trim())) {
    return undefined;
  }

  if (env.FIREBASE_AUTH_EMULATOR_HOST || process.env.FIREBASE_AUTH_EMULATOR_HOST) {
    throw new Error("Unset FIREBASE_AUTH_EMULATOR_HOST for live Chat token verification.");
  }

  const topology = await Message.db.db.command({ hello: 1 });
  if (!topology.setName && topology.msg !== "isdbgrid") {
    throw new Error("Live chat requires a MongoDB replica set or sharded cluster.");
  }

  await Message.init();
  const { operationTime } = await Message.db.db.command({ ping: 1 });
  let app;
  try {
    app = initializeApp({ credential: cert({
      projectId: FIREBASE_PROJECT_ID,
      clientEmail: FIREBASE_CLIENT_EMAIL,
      privateKey: FIREBASE_PRIVATE_KEY.replaceAll("\\n", "\n")
    }) }, "lab5-chat");
    const auth = getAuth(app);
    const pusher = new Pusher({
      appId: PUSHER_APP_ID, key: PUSHER_KEY, secret: PUSHER_SECRET,
      cluster: PUSHER_CLUSTER, useTLS: true, timeout: 5000
    });
    const stream = startMessageStream((channel, event, payload) => pusher.trigger(channel, event, payload), {
      startAtOperationTime: operationTime
    });

    return {
      verifyToken: (token, checkRevoked) => auth.verifyIdToken(token, checkRevoked),
      async stop() {
        try {
          await stream.stop();
        } finally {
          await deleteApp(app);
        }
      }
    };
  } catch (error) {
    if (app) await deleteApp(app);
    throw new Error("Could not initialize live Chat credentials.", { cause: error });
  }
}
