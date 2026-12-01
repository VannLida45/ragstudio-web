// Account API calls.
// MOCK: these only wait a moment and succeed. Replace with calls through the lib/ client
// (or Keycloak account actions) when the Gateway API is ready.

function wait(ms = 600) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** Demo mode only: pretends to upload the cropped photo. Returns it as the new photo URL. */
export async function uploadPhoto(dataUrl: string): Promise<string> {
  await wait();
  return dataUrl;
}

/** Demo mode only: pretends to remove the photo. */
export async function removePhoto() {
  await wait();
}

/** Sends a new link for the email change that is waiting. */
export async function resendEmailChange(_newEmail: string) {
  await wait();
}

export async function changePassword(_input: {
  currentPassword: string;
  newPassword: string;
}) {
  await wait();
}

export async function removeMfa() {
  await wait();
}

export async function logOutSession(_sessionId: string) {
  await wait(400);
}

export async function logOutOtherSessions() {
  await wait();
}

export async function connectProvider(_provider: string) {
  await wait();
}

export async function disconnectProvider(_provider: string) {
  await wait();
}

