// A retained PNG is not proof this case captured pixels. Only a fulfilled
// current screenshot call may contribute a capture reference; failures remain
// optional screenshot omissions and never change the probe verdict.
async function captureCurrentCaseScreenshot({ requested, file, capture }) {
  if (requested !== true) return null;
  try {
    await capture();
    return file;
  } catch {
    return null;
  }
}

module.exports = { captureCurrentCaseScreenshot };
