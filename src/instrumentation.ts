export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { startBackgroundReminderScheduler } = await import("./lib/reminderScheduler");
    startBackgroundReminderScheduler();
  }
}
