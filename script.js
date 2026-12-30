// Gallery viewer (2d.html and 3d.html)
const viewer = document.getElementById('viewer');

if (viewer) {
  const full = viewer.querySelector('img');

  document.querySelectorAll('.piece button').forEach((button) => {
    button.addEventListener('click', () => {
      full.src = button.dataset.full;
      full.alt = button.dataset.title;
      viewer.showModal();
    });
  });

  // Close when the dark background is clicked
  viewer.addEventListener('click', (e) => {
    if (e.target === viewer) viewer.close();
  });
}

// Project filters (index.html)
const filterButtons = document.querySelectorAll('#filterBar button');
const workItems = document.querySelectorAll('.workItem');

document.querySelectorAll('[data-project-flip]').forEach((projectFlipButton) => {
  const frontFace = projectFlipButton.querySelector('.project-flip-front');
  const backFace = projectFlipButton.querySelector('.project-flip-back');

  projectFlipButton.addEventListener('click', () => {
    const isFlipped = projectFlipButton.classList.contains('is-flipped');
    const showBack = !isFlipped;

    projectFlipButton.classList.add('has-interacted');
    projectFlipButton.classList.toggle('is-flipped', showBack);
    projectFlipButton.setAttribute('aria-pressed', String(showBack));
    frontFace.setAttribute('aria-hidden', String(showBack));
    backFace.setAttribute('aria-hidden', String(!showBack));
  });
});

if ('IntersectionObserver' in window && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const projectObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1, rootMargin: '0px 0px -24px 0px' });

  workItems.forEach((item, index) => {
    item.classList.add('project-reveal');
    item.style.setProperty('--project-reveal-delay', `${(index % 3) * 90}ms`);
    projectObserver.observe(item);
  });

  document.querySelectorAll('#social .social-link').forEach((link, index) => {
    link.classList.add('social-reveal');
    link.style.setProperty('--social-reveal-delay', `${index * 120}ms`);
    projectObserver.observe(link);
  });
}

const mainNav = document.getElementById('mainNav');

if (mainNav) {
  mainNav.querySelectorAll('a[href]').forEach((link) => {
    link.addEventListener('click', () => {
      if (window.matchMedia('(max-width: 767.98px)').matches) {
        const collapse = window.bootstrap.Collapse.getOrCreateInstance(mainNav);

        if (mainNav.classList.contains('collapsing')) {
          mainNav.addEventListener('shown.bs.collapse', () => collapse.hide(), { once: true });
        } else {
          collapse.hide();
        }
      }
    });
  });
}

filterButtons.forEach((button) => {
  button.addEventListener('click', () => {
    filterButtons.forEach((btn) => btn.classList.remove('active'));
    button.classList.add('active');

    const selectedFilter = button.getAttribute('data-filter');

    workItems.forEach((item) => {
      const show = selectedFilter === 'all' || item.getAttribute('data-category') === selectedFilter;
      item.classList.toggle('d-none', !show);
    });
  });
});

// Hero 3D shape (index.html)
const canvas = document.getElementById('hero3dCanvas');
const wireBtn = document.getElementById('heroWireframeBtn');

if (canvas) {
  const ctx = canvas.getContext('2d');
  let width = 0;
  let height = 0;
  let isWireframe = false;

  // Rotation & drag state
  let rotX = 0.55;
  let rotY = 0.4;
  let isDragging = false;
  let lastX = 0;
  let lastY = 0;

  // Torus dimensions
  const majorSegments = 34;
  const minorSegments = 18;
  const majorRadius = 1.02;
  const minorRadius = 0.38;

  function resizeCanvas() {
    const rect = canvas.parentElement.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = rect.width;
    height = rect.height;
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  window.addEventListener('resize', resizeCanvas);
  resizeCanvas();

  // Drag to orbit
  canvas.addEventListener('pointerdown', (e) => {
    isDragging = true;
    lastX = e.clientX;
    lastY = e.clientY;
    canvas.setPointerCapture(e.pointerId);
  });

  canvas.addEventListener('pointermove', (e) => {
    if (!isDragging) return;
    rotY += (e.clientX - lastX) * 0.008;
    rotX += (e.clientY - lastY) * 0.008;
    lastX = e.clientX;
    lastY = e.clientY;
  });

  canvas.addEventListener('pointerup', (e) => {
    isDragging = false;
    canvas.releasePointerCapture(e.pointerId);
  });

  canvas.addEventListener('pointercancel', () => {
    isDragging = false;
  });

  // Wireframe / Shaded toggle
  if (wireBtn) {
    wireBtn.addEventListener('click', () => {
      isWireframe = !isWireframe;
      wireBtn.textContent = isWireframe ? 'Shaded' : 'Wireframe';
    });
  }

  // 3D rotation + perspective projection
  function projectPoint(x, y, z) {
    const cosX = Math.cos(rotX);
    const sinX = Math.sin(rotX);
    const y1 = y * cosX - z * sinX;
    const z1 = y * sinX + z * cosX;

    const cosY = Math.cos(rotY);
    const sinY = Math.sin(rotY);
    const x2 = x * cosY + z1 * sinY;
    const z2 = -x * sinY + z1 * cosY;

    const fov = 4.2;
    const scale = (Math.min(width, height) * 0.3) * (fov / (fov + z2));

    return {
      x: width / 2 + x2 * scale,
      y: height * 0.46 + y1 * scale,
      z: z2
    };
  }

  function render() {
    ctx.clearRect(0, 0, width, height);

    if (!isDragging) {
      rotY += 0.006;
      rotX += 0.002;
    }

    const grid = [];
    for (let i = 0; i <= majorSegments; i++) {
      const u = (i / majorSegments) * Math.PI * 2;
      const row = [];
      for (let j = 0; j <= minorSegments; j++) {
        const v = (j / minorSegments) * Math.PI * 2;
        const x = (majorRadius + minorRadius * Math.cos(v)) * Math.cos(u);
        const y = minorRadius * Math.sin(v);
        const z = (majorRadius + minorRadius * Math.cos(v)) * Math.sin(u);
        row.push(projectPoint(x, y, z));
      }
      grid.push(row);
    }

    const faces = [];
    for (let i = 0; i < majorSegments; i++) {
      for (let j = 0; j < minorSegments; j++) {
        const p1 = grid[i][j];
        const p2 = grid[i + 1][j];
        const p3 = grid[i + 1][j + 1];
        const p4 = grid[i][j + 1];
        const avgZ = (p1.z + p2.z + p3.z + p4.z) / 4;
        const crossZ = (p2.x - p1.x) * (p4.y - p1.y) - (p2.y - p1.y) * (p4.x - p1.x);
        faces.push({ p1, p2, p3, p4, avgZ, crossZ });
      }
    }

    faces.sort((a, b) => b.avgZ - a.avgZ);

    for (const f of faces) {
      ctx.beginPath();
      ctx.moveTo(f.p1.x, f.p1.y);
      ctx.lineTo(f.p2.x, f.p2.y);
      ctx.lineTo(f.p3.x, f.p3.y);
      ctx.lineTo(f.p4.x, f.p4.y);
      ctx.closePath();

      if (isWireframe) {
        ctx.strokeStyle = 'rgba(24, 24, 24, 0.35)';
        ctx.lineWidth = 0.85;
        ctx.stroke();
      } else if (f.crossZ < 0) {
        const light = Math.max(0.25, Math.min(1, (-f.avgZ + 1.5) / 2.8));
        const r = Math.round(145 + light * 68);
        const g = Math.round(92 + light * 52);
        const b = Math.round(74 + light * 42);

        ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
        ctx.fill();
        ctx.strokeStyle = 'rgba(24, 24, 24, 0.08)';
        ctx.lineWidth = 0.5;
        ctx.stroke();
      }
    }

    requestAnimationFrame(render);
  }

  render();
}

// Contact form to WhatsApp (index.html)
const contactForm = document.getElementById('contactForm');

contactForm?.addEventListener('submit', (e) => {
  e.preventDefault();

  const name = document.getElementById('name').value;
  const email = document.getElementById('email').value;
  const projectType = document.getElementById('projectType').value;
  const projectBrief = document.getElementById('projectBrief').value;

  const rawMessage = `Hello! I would like to book a session.

*Name:* ${name}
*Email:* ${email}
*Service Needed:* ${projectType}
*Project Details:* ${projectBrief}`;

  const whatsappNumber = '2348130989001';
  window.open(`https://wa.me/${whatsappNumber}?text=${encodeURIComponent(rawMessage)}`, '_blank');
});