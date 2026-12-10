(() => {
 const status=document.getElementById("startupStatus");
 const button=document.getElementById("openBible");
 const dataUrl=new URL("./assets/kjv.json",document.baseURI).toString();
 status.textContent="Loading the complete KJV Bible…";
 fetch(dataUrl,{cache:"no-cache"}).then(response=>{
   if(!response.ok)throw new Error("Bible file request failed: "+response.status);
   return response.json();
 }).then(data=>{
   if(!data||Object.keys(data).length!==66)throw new Error("Bible data is incomplete.");
   window.CFMI_KJV=data;
   const script=document.createElement("script");
   script.src=new URL("./app-core.js?v=19",document.baseURI).toString();
   script.onload=()=>{
     button.disabled=false;button.textContent="OPEN THE BIBLE";const welcomePlanButton=document.getElementById("openWelcomePlan");if(welcomePlanButton)welcomePlanButton.disabled=false;const fullPlanButton=document.getElementById("viewWelcomeFullPlan");if(fullPlanButton)fullPlanButton.disabled=false;
     status.textContent="Bible loaded. Offline access is prepared after the first successful online visit.";
     document.dispatchEvent(new CustomEvent("cfmi:bible-ready"));
   };
   script.onerror=()=>{status.textContent="Bible data loaded, but the reader could not start. Reload this page.";};
   document.body.appendChild(script);
 }).catch(error=>{
   console.error("CFMI Bible loading error:",error);
   status.textContent="Bible could not load. Connect to the internet once, reload, and wait for offline setup to finish.";
   button.disabled=true;
 });
})();