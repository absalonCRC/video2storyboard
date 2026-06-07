export function seekVideo(video, time) {
  return new Promise((resolve, reject) => {
    const target = Math.min(Math.max(time, 0), Math.max(0, video.duration - 0.02));

    if (Math.abs(video.currentTime - target) < 0.001 && video.readyState >= 2) {
      requestAnimationFrame(resolve);
      return;
    }

    const timeout = window.setTimeout(() => {
      cleanup();
      reject(new Error("The browser could not read that video position."));
    }, 4000);

    function cleanup() {
      window.clearTimeout(timeout);
      video.removeEventListener("seeked", onSeeked);
      video.removeEventListener("error", onError);
    }

    function onSeeked() {
      cleanup();
      resolve();
    }

    function onError() {
      cleanup();
      reject(new Error("This video is not readable by the browser."));
    }

    video.addEventListener("seeked", onSeeked);
    video.addEventListener("error", onError);
    video.currentTime = target;
  });
}

export function waitForEvent(target, eventName) {
  return new Promise((resolve, reject) => {
    const timeout = window.setTimeout(() => {
      cleanup();
      reject(new Error("Video loading took too long."));
    }, 6000);

    function cleanup() {
      window.clearTimeout(timeout);
      target.removeEventListener(eventName, onEvent);
      target.removeEventListener("error", onError);
    }

    function onEvent() {
      cleanup();
      resolve();
    }

    function onError() {
      cleanup();
      reject(new Error("This video is not readable by the browser."));
    }

    target.addEventListener(eventName, onEvent);
    target.addEventListener("error", onError);
  });
}

export function loadImage(src) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = reject;
    image.src = src;
  });
}

export function animationFrame() {
  return new Promise((resolve) => requestAnimationFrame(resolve));
}
