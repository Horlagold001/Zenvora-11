
if ("serviceWorker" in navigator) {
  window.addEventListener("load", async () => {
    try {
      const registration = await navigator.serviceWorker.register(
        "/service-worker.js"
      );

      console.log("Zenvora PWA registered:", registration.scope);
    } catch (error) {
      console.error("Zenvora PWA registration failed:", error);
    }
  });
}
