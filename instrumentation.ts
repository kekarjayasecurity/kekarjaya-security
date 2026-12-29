// Runs once every time the Next.js server starts — including right after every
// deploy. Restores uploaded files that the deploy wiped from public/uploads.
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    try {
      const { syncUploadedFiles } = await import("./lib/upload-config");
      const { restored, backedUp } = await syncUploadedFiles();
      if (restored > 0 || backedUp > 0) {
        console.log(
          `[uploads] restored ${restored} file(s) from backup, backed up ${backedUp} new file(s)`
        );
      }
    } catch (err) {
      // Never block app startup because of the backup sync.
      console.error("[uploads] backup sync failed:", err);
    }
  }
}
