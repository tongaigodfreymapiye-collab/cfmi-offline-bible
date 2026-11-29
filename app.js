// Register and verify the offline cache on HTTPS hosting (including GitHub Pages).
if ("serviceWorker" in navigator) {
  window.addEventListener("load", async () => {
    try {
      const registration = await navigator.serviceWorker.register("./service-worker.js", {scope:"./"});
      await navigator.serviceWorker.ready;
      if (navigator.serviceWorker.controller) {
        const status=document.getElementById("startupStatus");
        if(status) status.textContent="Offline Bible is ready on this device.";
      }
    } catch (error) {
      console.warn("CFMI offline setup could not register:", error);
      const status=document.getElementById("startupStatus");
      if(status) status.textContent="Bible loaded, but offline caching needs HTTPS hosting. GitHub Pages provides HTTPS.";
    }
  });
  navigator.serviceWorker.addEventListener("message", event => {
    if(event.data?.type==="CFMI_CACHE_RESULT"){
      const status=document.getElementById("startupStatus");
      if(!status)return;
      if(event.data.failed?.length){
        status.textContent="Bible opened. Some offline files did not cache; reconnect and reload to retry.";
        console.warn("CFMI files not cached:",event.data.failed);
      }else{
        status.textContent="Offline Bible files cached successfully on this device.";
      }
    }
  });
}