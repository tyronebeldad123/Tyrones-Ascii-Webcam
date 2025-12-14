const video = document.getElementById("video");
const canvas = document.getElementById("canvas");
const ctx = canvas.getContext("2d");
const ascii = document.getElementById("ascii");
const screenshotAscii = document.getElementById("screenshot-ascii");
const modal = document.getElementById("screenshot-modal");
const toggleCameraBtn = document.getElementById("toggle-camera");
const mainElement = document.querySelector('main');
const asciiContainer = document.getElementById('ascii-container');

// Character sets
const CHAR_SETS = {
  default: "@%#*+=-:. ",
  detailed: "$@B%8&WM#*oahkbdpqwmZO0QLCJUYXzcvunxrjft/\\|()1{}[]?-_+~<>i!lI;:,\"^`'. ",
  blocks: "█▓▒░ ",
  simple: " .:-=+*#%@"
};

// Resolution presets
const RESOLUTIONS = {
  1: { width: 100, height: 56, label: "Low" },    // 16:9
  2: { width: 160, height: 90, label: "Medium" }, // 16:9
  3: { width: 200, height: 113, label: "High" }   // ~16:9
};

// State
let currentFilter = "normal";
let currentCharset = "default";
let currentResolution = 2;
let contrast = 1.0;
let brightness = 1.0;
let isPaused = false;
let frameCount = 0;
let lastTime = performance.now();
let fps = 0;
let aspectRatio = 16/9;
let cameraVisible = true; // Track if camera is visible

// DOM Elements
const resolutionSlider = document.getElementById("resolution-slider");
const resolutionValue = document.getElementById("resolution-value");
const contrastSlider = document.getElementById("contrast-slider");
const contrastValue = document.getElementById("contrast-value");
const brightnessSlider = document.getElementById("brightness-slider");
const brightnessValue = document.getElementById("brightness-value");
const resolutionDisplay = document.getElementById("resolution");
const fpsDisplay = document.getElementById("fps");
const statusDisplay = document.getElementById("status");
const fullscreenBtn = document.getElementById("fullscreen-btn");
const pauseBtn = document.getElementById("pause-btn");
const screenshotBtn = document.getElementById("screenshot-btn");
const copyBtn = document.getElementById("copy-btn");
const downloadBtn = document.getElementById("download-btn");
const closeModal = document.querySelector(".close-modal");

// Initialize
init();

function init() {
  setupCamera();
  setupEventListeners();
  setupSliders();
  updateResolution();
  requestAnimationFrame(renderLoop);
}

function setupCamera() {
  navigator.mediaDevices.getUserMedia({ 
    video: { 
      facingMode: "user",
      width: { ideal: 1280 },
      height: { ideal: 720 }
    } 
  })
  .then(stream => {
    video.srcObject = stream;
    
    // Get actual video dimensions for aspect ratio
    video.onloadedmetadata = () => {
      aspectRatio = video.videoWidth / video.videoHeight;
      updateCanvasSize();
      statusDisplay.innerHTML = '<i class="fas fa-circle text-success"></i> Camera Active';
    };
  })
  .catch(err => {
    console.error("Camera error:", err);
    statusDisplay.innerHTML = '<i class="fas fa-circle text-danger"></i> Camera Error';
    ascii.textContent = "Camera access denied.\nPlease allow camera access and refresh.";
  });
}

function setupEventListeners() {
  // Filter buttons
  document.querySelectorAll("[data-filter]").forEach(btn => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("[data-filter]").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      currentFilter = btn.dataset.filter;
      ascii.className = currentFilter;
    });
  });

  // Character set buttons
  document.querySelectorAll("[data-charset]").forEach(btn => {
    btn.addEventListener("click", () => {
      document.querySelectorAll("[data-charset]").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      currentCharset = btn.dataset.charset;
    });
  });

  // Control buttons
  pauseBtn.addEventListener("click", togglePause);
  fullscreenBtn.addEventListener("click", toggleFullscreen);
  screenshotBtn.addEventListener("click", takeScreenshot);
  copyBtn.addEventListener("click", copyScreenshot);
  downloadBtn.addEventListener("click", downloadScreenshot);
  closeModal.addEventListener("click", () => modal.style.display = "none");
  
  // Toggle camera button
  toggleCameraBtn.addEventListener("click", toggleCameraVisibility);

  // Keyboard shortcuts
  document.addEventListener("keydown", (e) => {
    if (e.code === "Space") {
      e.preventDefault();
      togglePause();
    }
    if (e.code === "KeyF") {
      toggleFullscreen();
    }
    if (e.code === "KeyS") {
      takeScreenshot();
    }
    if (e.code === "KeyC") {
      e.preventDefault();
      toggleCameraVisibility();
    }
  });

  // Close modal on outside click
  modal.addEventListener("click", (e) => {
    if (e.target === modal) {
      modal.style.display = "none";
    }
  });
}

function setupSliders() {
  resolutionSlider.addEventListener("input", () => {
    currentResolution = parseInt(resolutionSlider.value);
    const label = RESOLUTIONS[currentResolution].label;
    resolutionValue.textContent = label;
    updateResolution();
  });

  contrastSlider.addEventListener("input", () => {
    contrast = parseFloat(contrastSlider.value);
    contrastValue.textContent = contrast.toFixed(1);
  });

  brightnessSlider.addEventListener("input", () => {
    brightness = parseFloat(brightnessSlider.value);
    brightnessValue.textContent = brightness.toFixed(1);
  });
}

function updateResolution() {
  const res = RESOLUTIONS[currentResolution];
  // Adjust height based on aspect ratio
  const adjustedHeight = Math.floor(res.width / aspectRatio);
  
  canvas.width = res.width;
  canvas.height = adjustedHeight;
  
  // Update font size based on resolution
  const fontSize = cameraVisible ? 
    Math.max(5, Math.min(12, 400 / res.width)) : 
    Math.max(8, Math.min(16, 600 / res.width));
  ascii.style.fontSize = `${fontSize}px`;
  ascii.style.lineHeight = `${fontSize * 0.75}px`;
  
  resolutionDisplay.textContent = `${res.width}×${adjustedHeight}`;
}

function updateCanvasSize() {
  const res = RESOLUTIONS[currentResolution];
  const adjustedHeight = Math.floor(res.width / aspectRatio);
  canvas.width = res.width;
  canvas.height = adjustedHeight;
}

function togglePause() {
  isPaused = !isPaused;
  pauseBtn.innerHTML = isPaused ? 
    '<i class="fas fa-play"></i>' : 
    '<i class="fas fa-pause"></i>';
  pauseBtn.title = isPaused ? "Resume (Space)" : "Pause (Space)";
  
  if (!isPaused) {
    requestAnimationFrame(renderLoop);
  }
}

function toggleFullscreen() {
  if (!document.fullscreenElement) {
    document.documentElement.requestFullscreen().catch(console.log);
    fullscreenBtn.innerHTML = '<i class="fas fa-compress"></i>';
  } else {
    document.exitFullscreen();
    fullscreenBtn.innerHTML = '<i class="fas fa-expand"></i>';
  }
}

function toggleCameraVisibility() {
  cameraVisible = !cameraVisible;
  
  if (cameraVisible) {
    // Show camera
    mainElement.classList.remove('camera-hidden');
    toggleCameraBtn.innerHTML = '<i class="fas fa-eye-slash"></i>';
    toggleCameraBtn.title = "Hide camera";
    
    // Smaller ASCII when camera is visible
    const fontSize = Math.max(5, Math.min(12, 400 / canvas.width));
    ascii.style.fontSize = `${fontSize}px`;
    ascii.style.lineHeight = `${fontSize * 0.75}px`;
  } else {
    // Hide camera
    mainElement.classList.add('camera-hidden');
    toggleCameraBtn.innerHTML = '<i class="fas fa-eye"></i>';
    toggleCameraBtn.title = "Show camera";
    
    // Bigger ASCII when camera is hidden
    const fontSize = Math.max(8, Math.min(16, 600 / canvas.width));
    ascii.style.fontSize = `${fontSize}px`;
    ascii.style.lineHeight = `${fontSize * 0.7}px`;
  }
}

function adjustBrightnessContrast(value, brightness, contrast) {
  // Adjust brightness
  let adjusted = value * brightness;
  
  // Adjust contrast
  adjusted = (adjusted - 128) * contrast + 128;
  
  // Clamp to valid range
  return Math.max(0, Math.min(255, adjusted));
}

function pixelToChar(r, g, b) {
  // Apply brightness and contrast adjustments
  r = adjustBrightnessContrast(r, brightness, contrast);
  g = adjustBrightnessContrast(g, brightness, contrast);
  b = adjustBrightnessContrast(b, brightness, contrast);
  
  // Calculate brightness (luminance formula for perceived brightness)
  const luminance = 0.299 * r + 0.587 * g + 0.114 * b;
  const chars = CHAR_SETS[currentCharset];
  const index = Math.floor((luminance / 255) * (chars.length - 1));
  
  return chars[index];
}

function renderASCII() {
  if (!video.videoWidth) return "";
  
  // Draw video to canvas, maintaining aspect ratio
  const videoAspect = video.videoWidth / video.videoHeight;
  const canvasAspect = canvas.width / canvas.height;
  
  let sx, sy, sWidth, sHeight;
  
  if (videoAspect > canvasAspect) {
    // Video is wider than canvas
    sHeight = video.videoHeight;
    sWidth = video.videoHeight * canvasAspect;
    sx = (video.videoWidth - sWidth) / 2;
    sy = 0;
  } else {
    // Video is taller than canvas
    sWidth = video.videoWidth;
    sHeight = video.videoWidth / canvasAspect;
    sx = 0;
    sy = (video.videoHeight - sHeight) / 2;
  }
  
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(video, sx, sy, sWidth, sHeight, 0, 0, canvas.width, canvas.height);
  
  const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
  let output = "";
  
  for (let y = 0; y < canvas.height; y++) {
    for (let x = 0; x < canvas.width; x++) {
      const i = (y * canvas.width + x) * 4;
      const r = pixels[i];
      const g = pixels[i + 1];
      const b = pixels[i + 2];
      
      output += pixelToChar(r, g, b);
    }
    output += "\n";
  }
  
  return output;
}

function renderLoop(timestamp) {
  if (isPaused) return;
  
  // Calculate FPS
  frameCount++;
  if (timestamp - lastTime >= 1000) {
    fps = Math.round((frameCount * 1000) / (timestamp - lastTime));
    fpsDisplay.textContent = `${fps} FPS`;
    frameCount = 0;
    lastTime = timestamp;
  }
  
  // Render ASCII
  ascii.textContent = renderASCII();
  
  requestAnimationFrame(renderLoop);
}

function takeScreenshot() {
  const screenshot = ascii.textContent;
  screenshotAscii.textContent = screenshot;
  screenshotAscii.className = currentFilter;
  modal.style.display = "flex";
}

function copyScreenshot() {
  const text = screenshotAscii.textContent;
  navigator.clipboard.writeText(text).then(() => {
    const originalText = copyBtn.innerHTML;
    copyBtn.innerHTML = '<i class="fas fa-check"></i> Copied!';
    setTimeout(() => {
      copyBtn.innerHTML = originalText;
    }, 2000);
  }).catch(console.error);
}

function downloadScreenshot() {
  const text = screenshotAscii.textContent;
  const blob = new Blob([text], { type: 'text/plain' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `ascii-webcam-${new Date().toISOString().slice(0,19).replace(/:/g,'-')}.txt`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// Handle window resize
window.addEventListener('resize', () => {
  if (!isPaused) {
    updateCanvasSize();
    // Update font size based on camera visibility
    const fontSize = cameraVisible ? 
      Math.max(5, Math.min(12, 400 / canvas.width)) : 
      Math.max(8, Math.min(16, 600 / canvas.width));
    ascii.style.fontSize = `${fontSize}px`;
    ascii.style.lineHeight = `${fontSize * 0.75}px`;
  }
});

// Handle fullscreen change
document.addEventListener('fullscreenchange', () => {
  if (!document.fullscreenElement) {
    fullscreenBtn.innerHTML = '<i class="fas fa-expand"></i>';
  }
});