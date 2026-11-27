(() => {
  "use strict";

  const overlay = document.getElementById("webar-overlay");
  const exitButton = overlay.querySelector("button");
  const instructions = overlay.querySelector("p");
  const guide = instructions.textContent;
  const pointers = new Map();
  let activeSession = null;

  window.practice7Input = {
    get hasOverlay() { return activeSession !== null; },
    getPointer(slot) {
      let index = 0;
      for (const pointer of pointers.values()) {
        if (index++ === slot) return pointer;
      }
      return null;
    }
  };

  function recordPointer(event) {
    const rect = overlay.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    pointers.set(event.pointerId, {
      id: event.pointerId,
      x: (event.clientX - rect.left) / rect.width,
      y: 1 - (event.clientY - rect.top) / rect.height
    });
  }

  overlay.addEventListener("pointerdown", event => {
    if (!activeSession || event.pointerType !== "touch" ||
        event.target.closest("button")) return;
    overlay.setPointerCapture(event.pointerId);
    recordPointer(event);
  });
  overlay.addEventListener("pointermove", event => {
    if (pointers.has(event.pointerId)) recordPointer(event);
  });
  for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) {
    overlay.addEventListener(type, event => pointers.delete(event.pointerId));
  }

  // Keep controller select events. Suppress the duplicate XR event for screen touches.
  overlay.addEventListener("beforexrselect", event => {
    const mode = event.inputSource && event.inputSource.targetRayMode;
    if (mode === "screen" || mode === "transient-pointer" || event.target.closest("button"))
      event.preventDefault();
  });

  document.addEventListener("practice7-ar-session", event => {
    const session = event.detail.session;
    if (!session.domOverlayState) return;

    activeSession = session;
    instructions.textContent = "Ожидание камеры AR…";
    overlay.hidden = false;
    const clearIfHidden = () => {
      if (session.visibilityState !== "visible") pointers.clear();
    };
    session.addEventListener("visibilitychange", clearIfHidden);
    session.addEventListener("end", () => {
      session.removeEventListener("visibilitychange", clearIfHidden);
      if (activeSession !== session) return;
      pointers.clear();
      activeSession = null;
      overlay.hidden = true;
    }, { once: true });
  });

  document.addEventListener("practice7-ar-ready", () => {
    if (activeSession) instructions.textContent = guide;
  });

  window.addEventListener("resize", () => pointers.clear());
  exitButton.addEventListener("click", () => {
    if (activeSession) activeSession.end().catch(console.warn);
  });
})();
