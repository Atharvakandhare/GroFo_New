import admin from "firebase-admin";
import fs from "fs";

const serviceAccount = JSON.parse(
    fs.readFileSync(new URL("../../../gofro-ec850-firebase-adminsdk-fbsvc-4ff4a7c08a.json", import.meta.url))
);

admin.initializeApp({
    credential: admin.credential.cert(serviceAccount),
});

export default admin;