// main.js
const canvas = document.getElementById('hero-canvas');
const ctx = canvas.getContext('2d');
const heroScrollContainer = document.getElementById('hero');

// Directories (order matters): start with 'Frames 1', then continue with 'frames', then 'frames3'
const frameDirs = ['Frames 1', 'frames', 'frames3'];

// Filename variant suffixes to try for each frame number
const variants = ['_delay-0.05s.webp', '_delay-0.041s.webp', '.webp', '.png', '.jpg', '.jpeg'];

// Preloaded images array
const images = [];

let imagesLoaded = 0;
let totalFrames = 0;
const expectedFrames = 512; // 160 + 160 + 192


const loaderDynamicText = document.getElementById('loader-dynamic-text');
const loaderBar = document.getElementById('loader-bar');
const loaderPercentage = document.getElementById('loader-percentage');
const globalLoader = document.getElementById('global-loader');

function updateLoader(loaded) {
  if (!loaderBar) return;
  const percentage = Math.min(Math.round((loaded / expectedFrames) * 100), 100);
  loaderBar.style.width = percentage + '%';
  if (loaderPercentage) {
    loaderPercentage.textContent = percentage + '%';
  }
  // Keep a static loading message
  if (loaderDynamicText) {
    loaderDynamicText.textContent = "Preparing your royal experience...";
  }
}

// Canvas sizing
function resizeCanvas() {
  canvas.width = window.innerWidth;
  canvas.height = window.innerHeight;
}

window.addEventListener('resize', () => {
  resizeCanvas();
});

// Helper to load a single image URL, returns Promise
function loadImage(url) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('not-found'));
    img.src = url;
  });
}

// Loads all frames from a single directory in numeric order.
async function preloadDirectory(dir) {
  const dirImages = [];
  const encodedDir = encodeURIComponent(dir);
  const consecutiveMissThreshold = 12;
  let consecutiveMisses = 0;
  let index = 0;

  while (consecutiveMisses < consecutiveMissThreshold && index < 2000) {
    let found = false;
    const padded = index.toString().padStart(3, '0');

    for (const variant of variants) {
      const filename = `frame_${padded}${variant}`;
      const url = `/${encodedDir}/${encodeURIComponent(filename)}`;

      try {
        const img = await loadImage(url);
        dirImages.push(img);
        imagesLoaded++;
        updateLoader(imagesLoaded);
        found = true;
        consecutiveMisses = 0;
        break;
      } catch (e) {
        // try next variant
      }
    }

    if (!found) {
      consecutiveMisses++;
    }

    index++;
  }

  return dirImages;
}

async function preloadFrames() {
  const dirStats = {};

  for (const dir of frameDirs) {
    const dirImages = await preloadDirectory(dir);
    if (dirImages.length > 0) {
      images.push(...dirImages);
    }
  }

  totalFrames = images.length;

  // Ensure canvas is sized and render first frame
  resizeCanvas();
  if (totalFrames > 0) {
    renderFrame(0);
  }

  // Hide the global loader when done
  if (globalLoader) {
    globalLoader.classList.add('hidden');
    // Allow scrolling again
    document.body.style.overflow = '';
  }
}

// Draw image to canvas with 'cover' scaling behavior
function renderFrame(index) {
  if (!images[index]) return;
  const img = images[index];
  const scale = Math.max(canvas.width / img.width, canvas.height / img.height);
  const x = (canvas.width / 2) - (img.width / 2) * scale;
  const y = (canvas.height / 2) - (img.height / 2) * scale;

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, x, y, img.width * scale, img.height * scale);
}

// Smooth frame interpolation variables
let targetFrame = 0;
let currentFrame = 0;

function animationLoop() {
  // simple lerp for smooth transition
  currentFrame += (targetFrame - currentFrame) * 0.12;
  const rounded = Math.round(currentFrame);
  if (rounded >= 0 && rounded < totalFrames) {
    renderFrame(rounded);
  }
  requestAnimationFrame(animationLoop);
}

// Scroll handling: update targetFrame based on scroll within hero section
window.addEventListener('scroll', () => {
  const scrollTop = window.scrollY;
  const maxScroll = heroScrollContainer.scrollHeight - window.innerHeight;

  if (maxScroll > 0 && scrollTop <= maxScroll && totalFrames > 0) {
    const scrollFraction = scrollTop / maxScroll;
    targetFrame = Math.min(totalFrames - 1, scrollFraction * (totalFrames - 1));

    // Overlay text transitions
    const text1 = document.getElementById('hero-text-1');
    const text2 = document.getElementById('hero-text-2');

    if (scrollFraction > 0.3) {
      text1.classList.add('hidden');
    } else {
      text1.classList.remove('hidden');
    }

    if (scrollFraction > 0.4 && scrollFraction < 0.9) {
      text2.classList.remove('hidden');
    } else {
      text2.classList.add('hidden');
    }
  }

  // Navbar blur
  const navbar = document.querySelector('.navbar');
  if (scrollTop > 50) {
    navbar.classList.add('scrolled');
  } else {
    navbar.classList.remove('scrolled');
  }
});

// Intersection Observer for fade-in-up elements
const observerOptions = { root: null, rootMargin: '0px', threshold: 0.15 };
const observer = new IntersectionObserver((entries, observer) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('visible');
      observer.unobserve(entry.target);
    }
  });
}, observerOptions);

preloadFrames();
animationLoop();

const animatableElements = document.querySelectorAll('.fade-in-up');
animatableElements.forEach(el => observer.observe(el));

// Booking Modal Logic
const bookBtns = document.querySelectorAll('.book-btn, .reserve-link');
const bookingModal = document.getElementById('booking-modal');
const bookingClose = document.getElementById('booking-close');
const bookingForm = document.getElementById('booking-form');
const bookingSuccess = document.getElementById('booking-success');

if (bookingModal) {
  // Open modal
  bookBtns.forEach(btn => {
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      bookingModal.classList.remove('hidden');
      document.body.style.overflow = 'hidden'; // Prevent scrolling
      
      // Reset to form view when opening
      if (bookingForm && bookingSuccess) {
        bookingForm.style.display = 'block';
        bookingSuccess.style.display = 'none';
        bookingForm.reset();
      }
    });
  });

  // Close modal on button click
  if (bookingClose) {
    bookingClose.addEventListener('click', () => {
      bookingModal.classList.add('hidden');
      document.body.style.overflow = '';
    });
  }

  // Close modal on clicking outside the content
  bookingModal.addEventListener('click', (e) => {
    if (e.target === bookingModal) {
      bookingModal.classList.add('hidden');
      document.body.style.overflow = '';
    }
  });

  // Handle form submission
  if (bookingForm && bookingSuccess) {
    bookingForm.addEventListener('submit', (e) => {
      e.preventDefault(); // Prevent actual form submission
      bookingForm.style.display = 'none';
      bookingSuccess.style.display = 'block';
    });
  }
}
