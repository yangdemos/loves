/* ============================================
   Love & Peace Travel - Main JavaScript
   ============================================ */

document.addEventListener('DOMContentLoaded', function() {

  // --- Navbar scroll effect ---
  const navbar = document.querySelector('#navbar');
  let lastScroll = 0;

  window.addEventListener('scroll', function() {
    const currentScroll = window.pageYOffset;
    if (currentScroll > 80) {
      navbar.classList.add('scrolled');
    } else {
      navbar.classList.remove('scrolled');
    }
    lastScroll = currentScroll;
  });

  // --- Mobile Hamburger ---
  const hamburger = document.querySelector('.nav-toggle');
  const navLinks = document.querySelector('.nav-links');

  if (hamburger && navLinks) {
    hamburger.addEventListener('click', function() {
      hamburger.classList.toggle('open');
      navLinks.classList.toggle('open');
    });

    // Close on link click
    navLinks.querySelectorAll('a').forEach(link => {
      link.addEventListener('click', function() {
        hamburger.classList.remove('open');
        navLinks.classList.remove('open');
      });
    });
  }

  // (Hero uses fullscreen video background — no slider needed)

  // --- Counter Animation (stats) ---
  function animateCounter(element, target) {
    let current = 0;
    const increment = Math.ceil(target / 60);
    const timer = setInterval(function() {
      current += increment;
      if (current >= target) {
        current = target;
        clearInterval(timer);
      }
      element.textContent = element.hasAttribute('data-plain') ? current : current + '+';
    }, 25);
  }

  // Intersection Observer for stats
  const statNumbers = document.querySelectorAll('.counter-value');
  if (statNumbers.length > 0) {
    // Anniversary stats: compute days & months since LOVE_DATA.startDate (auto +1 daily)
    const dayEl = document.querySelector('[data-anniversary="days"]');
    const monthEl = document.querySelector('[data-anniversary="months"]');
    let statsAnimated = false;

    function getAnniversaryStats() {
      if (typeof window.calculateTimeTogether === 'function') {
        return window.calculateTimeTogether();
      }
      return null;
    }

    function renderAnniversaryStats() {
      if (!dayEl || !monthEl || !LOVE_DATA || !LOVE_DATA.startDate) return;
      const stats = getAnniversaryStats();
      if (!stats) return;

      dayEl.setAttribute('data-target', stats.days);
      monthEl.setAttribute('data-target', stats.months);

      if (statsAnimated) {
        dayEl.textContent = stats.days + '+';
        monthEl.textContent = stats.months + '+';
      }
    }

    function scheduleAnniversaryRefresh() {
      const now = new Date();
      const nextTick = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 1, 0);
      const delay = Math.max(1000, nextTick.getTime() - now.getTime());

      window.setTimeout(function() {
        renderAnniversaryStats();
        scheduleAnniversaryRefresh();
      }, delay);
    }

    renderAnniversaryStats();
    scheduleAnniversaryRefresh();

    const observer = new IntersectionObserver(function(entries) {
      entries.forEach(entry => {
        if (entry.isIntersecting && !statsAnimated) {
          renderAnniversaryStats();
          statsAnimated = true;
          statNumbers.forEach(el => {
            const target = parseInt(el.getAttribute('data-target'));
            if (target) animateCounter(el, target);
          });
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.5 });

    observer.observe(document.querySelector('.counters-grid'));
  }

  // (Newsletter form removed — not present on this page)

  // --- Smooth scroll for anchor links ---
  document.querySelectorAll('a[href^="#"]').forEach(anchor => {
    anchor.addEventListener('click', function(e) {
      const target = document.querySelector(this.getAttribute('href'));
      if (target) {
        e.preventDefault();
        target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  });

  // --- Lazy load images with Intersection Observer ---
  if ('IntersectionObserver' in window) {
    const lazyImages = document.querySelectorAll('img[loading="lazy"]');
    const imageObserver = new IntersectionObserver(function(entries) {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          const img = entry.target;
          if (img.dataset.src) {
            img.src = img.dataset.src;
            img.removeAttribute('data-src');
          }
          imageObserver.unobserve(img);
        }
      });
    });

    lazyImages.forEach(img => imageObserver.observe(img));
  }

  // --- Letter: envelope opens into a full letter view ---
  // 情书内容仍来自 LOVE_DATA.letter（一字不改）；信封封面 -> 点击 -> 全屏信纸，
  // 信纸内按章节/段落依次浮现，保证长文可读性。
  const letterBody = document.getElementById('letter-body');
  const letterDate = document.getElementById('letter-date');
  const envelopeOpen = document.getElementById('envelope-open');
  const letterPage = document.getElementById('letter-page');
  const letterBackdrop = document.getElementById('letter-page-backdrop');
  const letterClose = document.getElementById('letter-sheet-close');
  const letterCloseBottom = document.getElementById('letter-sheet-close-bottom');

  if (letterBody && letterPage && LOVE_DATA.letter) {
    // Parse each letter line into tokens: {tag: 'heading'|'chapter'|'signoff'|'para', segs:[{text,bold}]}
    // Numbered full-width chapter prefixes mark titles; **text** marks bold emphasis.
    function escapeLetterHtml(value) {
      return String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;')
        .replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
    }
    const tokens = [];
    LOVE_DATA.letter.forEach(function(line, idx) {
      let tag = 'para';
      let text = line;
      if (idx === 0) {
        tag = 'heading';
      } else if (/^\d{2}｜/.test(line.trim())) {
        tag = 'chapter';
      } else if (/^——\s*/.test(line.trim())) {
        tag = 'signoff';
      }
      const segs = [];
      text.split('**').forEach(function(part, i) {
        if (!part) return;
        segs.push({ text: escapeLetterHtml(part), bold: (i % 2 === 1) });
      });
      if (segs.length) tokens.push({ tag: tag, segs: segs });
    });

    // Render the full letter once; paragraphs fade in one by one for readability.
    function renderLetter() {
      let html = '';
      tokens.forEach(function(tok) {
        let inner = '';
        tok.segs.forEach(function(seg) {
          inner += seg.bold ? '<strong>' + seg.text + '</strong>' : seg.text;
        });
        const cls = tok.tag === 'heading' ? 'letter-heading'
                  : tok.tag === 'chapter' ? 'letter-chapter'
                  : tok.tag === 'signoff' ? 'letter-signoff' : '';
        html += cls ? '<div class="' + cls + '">' + inner + '</div>'
                    : '<p>' + inner + '</p>';
      });
      letterBody.innerHTML = html;

      // Staggered reveal: each block fades up in sequence.
      const blocks = letterBody.children;
      Array.prototype.forEach.call(blocks, function(block, i) {
        block.classList.add('letter-reveal');
        block.style.transitionDelay = (i * 0.09) + 's';
      });
      // Force reflow so the transition delay takes effect.
      void letterBody.offsetWidth;
      Array.prototype.forEach.call(blocks, function(block) {
        block.classList.add('is-visible');
      });
    }

    function openLetter() {
      if (envelopeOpen) envelopeOpen.classList.add('is-opening');
      // Wait for the flap animation, then reveal the letter page.
      window.setTimeout(function() {
        letterPage.classList.add('is-open');
        letterPage.setAttribute('aria-hidden', 'false');
        document.body.style.overflow = 'hidden';
        if (letterBody.innerHTML === '') renderLetter();
      }, 550);
    }

    function closeLetter() {
      letterPage.classList.remove('is-open');
      letterPage.setAttribute('aria-hidden', 'true');
      document.body.style.overflow = '';
      if (envelopeOpen) {
        envelopeOpen.classList.remove('is-opening');
        // Small pause so the envelope "settles" back after the letter closes.
        window.setTimeout(function() {
          envelopeOpen.classList.add('is-settled');
          window.setTimeout(function() { envelopeOpen.classList.remove('is-settled'); }, 400);
        }, 180);
      }
    }

    if (letterDate) letterDate.textContent = LOVE_DATA.meetDate;
    if (envelopeOpen) envelopeOpen.addEventListener('click', openLetter);
    if (letterClose) letterClose.addEventListener('click', closeLetter);
    if (letterCloseBottom) letterCloseBottom.addEventListener('click', closeLetter);
    if (letterBackdrop) letterBackdrop.addEventListener('click', closeLetter);
    document.addEventListener('keydown', function(e) {
      if (e.key === 'Escape' && letterPage.classList.contains('is-open')) closeLetter();
    });
  }

  // --- 3D Round Carousel (always auto-rotating + drag momentum) ---
  const carouselContainer = document.getElementById("carouselContainer");
  const carouselPrev = document.getElementById("carouselPrev");
  const carouselNext = document.getElementById("carouselNext");
  const carouselDots = document.getElementById("carouselDots");

  if (carouselContainer && LOVE_DATA.gallery && LOVE_DATA.gallery.length > 0) {
    const items = LOVE_DATA.gallery;
    const slideCount = items.length;

    // ---- Config ----
    const BASE_SPEED = 0.3;           // baseline auto-rotation (deg/frame)
    const DRAG_SENSITIVITY = 0.04;    // degrees per pixel dragged
    const FRICTION = 0.92;            // extra velocity decay (0-1)
    const MIN_EXTRA = 0.01;           // threshold to zero out extraVelocity
    const BASE_RADIUS = 380;
    const TILT_DEG = 0;

    // ---- State ----
    let rotY = 0;                     // cumulative rotation angle of the ring
    let extraVelocity = 0;            // extra speed from drag/flick (decays to 0)
    let isDragging = false;
    let prevX = 0;
    let dragHistory = [];             // for flick detection (last 5 positions)
    let animationId = null;
    let isVisible = false;

    // Create a ring wrapper inside the container
    const ring = document.createElement("div");
    ring.className = "carousel-ring";
    carouselContainer.appendChild(ring);

    // Render slides
    items.forEach(function(item, i) {
      const slide = document.createElement("div");
      slide.className = "carousel-slide";
      slide.dataset.index = i;

      const img = document.createElement("img");
      img.src = thumbUrl(item.src);
      img.alt = '相册照片 ' + (i + 1);

      slide.appendChild(img);

      // Click to open lightbox
      slide.addEventListener('click', function(e) {
        // Don't trigger if user was dragging
        if (isDragging) return;
        openGalleryLightbox(i);
      });

      ring.appendChild(slide);
    });

    // Build dots
    for (let i = 0; i < slideCount; i++) {
      const dot = document.createElement("button");
      dot.className = "carousel-dot";
      dot.setAttribute("aria-label", "转到第 " + (i + 1) + " 张");
      if (i === 0) dot.classList.add("active");
      dot.addEventListener("click", function() { snapToIndex(i); });
      carouselDots.appendChild(dot);
    }

    // ---- Positioning ----
    function positionSlides(rotation) {
      const slides = ring.querySelectorAll(".carousel-slide");
      const total = slides.length;
      const angleStep = 360 / total;
      const containerWidth = carouselContainer.clientWidth;
      const radius = Math.max(250, Math.min(500, (containerWidth || 800) * 0.55));

      slides.forEach(function(slide, i) {
        const angle = angleStep * i + (rotation || 0);
        const rad = (angle * Math.PI) / 180;
        const x = radius * Math.sin(rad);
        const z = radius * Math.cos(rad);
        // No rotateY — every slide always faces the camera (billboard-style)
        slide.style.transform =
          "translateX(" + x + "px) translateZ(" + z + "px)";
        slide.dataset.angle = angle;
      });

      return radius;
    }

    let radius = positionSlides(0);

    function updateVisibleSlides(currentRotY) {
      const slides = ring.querySelectorAll(".carousel-slide");
      const dots = carouselDots.querySelectorAll(".carousel-dot");
      const total = slides.length;
      const angleStep = 360 / total;

      // Find the closest slide to the front (0 deg mod 360)
      let minDist = Infinity;
      let closestIdx = 0;

      slides.forEach(function(slide, i) {
        let worldAngle = ((currentRotY + i * angleStep) % 360 + 360) % 360;
        let dist = Math.min(worldAngle, 360 - worldAngle);
        slide.dataset.worldAngle = worldAngle;

        // Opacity based on angular distance from front
        const opacity = Math.max(0.08, 1 - (dist / 170) * 0.7);
        slide.style.opacity = opacity;
        slide.style.pointerEvents = dist < 50 ? "auto" : "none";

        if (dist < minDist) {
          minDist = dist;
          closestIdx = i;
        }
      });

      // Update active class
      slides.forEach(function(slide, i) {
        slide.classList.toggle("active", i === closestIdx);
      });

      // Update dots
      dots.forEach(function(d, i) {
        d.classList.toggle("active", i === closestIdx);
      });
    }

    // ---- Animation loop ----
    function animate() {
      if (!isVisible) {
        animationId = null;
        return;
      }

      // Apply baseline auto-rotation (paused while dragging)
      if (!isDragging) {
        rotY += BASE_SPEED;
      }

      // Apply extra velocity (from drag/flick) and decay it
      if (isDragging || Math.abs(extraVelocity) > MIN_EXTRA) {
        rotY += extraVelocity;
        if (!isDragging) {
          extraVelocity *= FRICTION;
          if (Math.abs(extraVelocity) < MIN_EXTRA) {
            extraVelocity = 0;
          }
        }
      }

      // Reposition slides on the circle (always facing camera)
      positionSlides(rotY);
      updateVisibleSlides(rotY);

      animationId = requestAnimationFrame(animate);
    }

    // ---- Start / stop based on visibility ----
    function startAnimation() {
      if (animationId) return;
      isVisible = true;
      animate();
    }

    function stopAnimation() {
      isVisible = false;
      if (animationId) {
        cancelAnimationFrame(animationId);
        animationId = null;
      }
    }

    // ---- Snap to a specific slide ----
    function snapToIndex(index) {
      const total = ring.querySelectorAll(".carousel-slide").length;
      const angleStep = 360 / total;
      // Target rotY so that slide index faces front (0 deg)
      const targetRotY = -index * angleStep;
      // Animate smoothly
      const startRot = rotY;
      const delta = ((targetRotY - startRot) % 360 + 540) % 360 - 180;
      const duration = 400;
      const startTime = performance.now();

      function snapAnim(now) {
        const t = Math.min((now - startTime) / duration, 1);
        const ease = 1 - Math.pow(1 - t, 3);
        rotY = startRot + delta * ease;
        if (t < 1) {
          requestAnimationFrame(snapAnim);
        } else {
          updateVisibleSlides(rotY);
        }
      }
      requestAnimationFrame(snapAnim);
    }

    // ---- Drag handlers ----
    function onDragStart(clientX) {
      isDragging = true;
      prevX = clientX;
      extraVelocity = 0;  // reset residual momentum so drag starts clean
      dragHistory = [{ x: clientX, t: performance.now() }];
      carouselContainer.style.cursor = "grabbing";
    }

    function onDragMove(clientX) {
      if (!isDragging) return;
      const dx = clientX - prevX;
      prevX = clientX;
      extraVelocity = dx * DRAG_SENSITIVITY;

      dragHistory.push({ x: clientX, t: performance.now() });
      if (dragHistory.length > 5) dragHistory.shift();
    }

    function onDragEnd() {
      if (!isDragging) return;
      isDragging = false;
      carouselContainer.style.cursor = "grab";

      // Momentum from flick
      if (dragHistory.length >= 2) {
        const first = dragHistory[0];
        const last = dragHistory[dragHistory.length - 1];
        const dt = last.t - first.t;
        if (dt > 0 && dt < 300) {
          const flickVelocity = (last.x - first.x) / dt * 15;
          extraVelocity += flickVelocity * DRAG_SENSITIVITY;
        }
      }

      // No setTimeout - baseline auto-rotation continues immediately
    }

    // ---- Mouse events ----
    carouselContainer.addEventListener("mousedown", function(e) {
      onDragStart(e.clientX);
      e.preventDefault();
    });

    window.addEventListener("mousemove", function(e) {
      if (!isDragging) return;
      onDragMove(e.clientX);
    });

    window.addEventListener("mouseup", function() {
      onDragEnd();
    });

    // ---- Touch events ----
    carouselContainer.addEventListener("touchstart", function(e) {
      onDragStart(e.touches[0].clientX);
    }, { passive: true });

    carouselContainer.addEventListener("touchmove", function(e) {
      if (!isDragging) return;
      onDragMove(e.touches[0].clientX);
    }, { passive: true });

    carouselContainer.addEventListener("touchend", function() {
      onDragEnd();
    }, { passive: true });

    // ---- Keyboard ----
    document.addEventListener("keydown", function(e) {
      if (!isVisible) return;
      if (e.key === "ArrowLeft") {
        const total = ring.querySelectorAll(".carousel-slide").length;
        const dots = carouselDots.querySelectorAll(".carousel-dot");
        let activeIdx = 0;
        dots.forEach(function(d, i) { if (d.classList.contains("active")) activeIdx = i; });
        snapToIndex((activeIdx - 1 + total) % total);
      } else if (e.key === "ArrowRight") {
        const total = ring.querySelectorAll(".carousel-slide").length;
        const dots = carouselDots.querySelectorAll(".carousel-dot");
        let activeIdx = 0;
        dots.forEach(function(d, i) { if (d.classList.contains("active")) activeIdx = i; });
        snapToIndex((activeIdx + 1) % total);
      }
    });

    // ---- Button controls ----
    if (carouselNext) {
      carouselNext.addEventListener("click", function() {
        const dots = carouselDots.querySelectorAll(".carousel-dot");
        let activeIdx = 0;
        dots.forEach(function(d, i) { if (d.classList.contains("active")) activeIdx = i; });
        snapToIndex((activeIdx + 1) % slideCount);
      });
    }
    if (carouselPrev) {
      carouselPrev.addEventListener("click", function() {
        const dots = carouselDots.querySelectorAll(".carousel-dot");
        let activeIdx = 0;
        dots.forEach(function(d, i) { if (d.classList.contains("active")) activeIdx = i; });
        snapToIndex((activeIdx - 1 + slideCount) % slideCount);
      });
    }

    // ---- Window resize ----
    let resizeTimer;
    window.addEventListener("resize", function() {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function() {
        radius = positionSlides(rotY);
      }, 150);
    });

    // ---- IntersectionObserver for visibility ----
    if ("IntersectionObserver" in window) {
      const observer = new IntersectionObserver(function(entries) {
        entries.forEach(function(entry) {
          if (entry.isIntersecting) {
            startAnimation();
          } else {
            stopAnimation();
          }
        });
      }, { threshold: 0.1 });
      observer.observe(carouselContainer);
    } else {
      startAnimation();
    }
  }


  // --- Gallery Lightbox (full-screen image viewer for carousel) ---
  function openGalleryLightbox(index) {
    const items = LOVE_DATA.gallery;
    if (!items || !items[index]) return;
    const lb = document.getElementById('image-lightbox');
    const img = document.getElementById('lightbox-img');
    const caption = document.getElementById('lightbox-caption');
    if (!lb || !img) return;
    img.src = items[index].src;
    img.alt = '相册照片 ' + (index + 1);
    caption.textContent = '  ' + (index + 1) + '/' + items.length;

    // Prev / Next nav inside lightbox
    let lbNav = lb.querySelector('.image-lightbox-nav');
    if (!lbNav) {
      lbNav = document.createElement('div');
      lbNav.className = 'image-lightbox-nav';
      lbNav.innerHTML =
        '<button class="lb-nav-btn lb-prev" aria-label="上一张">&#10094;</button>' +
        '<button class="lb-nav-btn lb-next" aria-label="下一张">&#10095;</button>';
      lb.appendChild(lbNav);
    }
    lbNav.style.display = 'flex';

    const prevBtn = lbNav.querySelector('.lb-prev');
    const nextBtn = lbNav.querySelector('.lb-next');

    function updateNav() {
      prevBtn.style.display = index > 0 ? '' : 'none';
      nextBtn.style.display = index < items.length - 1 ? '' : 'none';
    }

    function unbindNav() {
      prevBtn.removeEventListener('click', onPrev);
      nextBtn.removeEventListener('click', onNext);
    }

    function onPrev() {
      unbindNav();
      index = (index - 1 + items.length) % items.length;
      img.src = items[index].src;
      img.alt = '相册照片 ' + (index + 1);
      caption.textContent = '  ' + (index + 1) + '/' + items.length;
      updateNav();
      bindNav();
    }

    function onNext() {
      unbindNav();
      index = (index + 1) % items.length;
      img.src = items[index].src;
      img.alt = '相册照片 ' + (index + 1);
      caption.textContent = '  ' + (index + 1) + '/' + items.length;
      updateNav();
      bindNav();
    }

    function bindNav() {
      prevBtn.addEventListener('click', onPrev);
      nextBtn.addEventListener('click', onNext);
    }

    // Keyboard nav within lightbox
    function onKey(e) {
      if (!lb.classList.contains('open')) {
        document.removeEventListener('keydown', onKey);
        return;
      }
      if (e.key === 'ArrowLeft') { unbindNav(); onPrev(); bindNav(); }
      else if (e.key === 'ArrowRight') { unbindNav(); onNext(); bindNav(); }
      else if (e.key === 'Escape') { onClose(); }
    }

    // Close handler — clean up
    function onClose() {
      lb.classList.remove('open');
      document.body.style.overflow = '';
      unbindNav();
      document.removeEventListener('keydown', onKey);
      lb.querySelector('.image-lightbox-close').removeEventListener('click', onClose);
      lb.querySelector('.image-lightbox-overlay').removeEventListener('click', onClose);
    }

    updateNav();
    bindNav();
    document.addEventListener('keydown', onKey);

    // Bind close
    lb.querySelector('.image-lightbox-close').addEventListener('click', onClose);
    lb.querySelector('.image-lightbox-overlay').addEventListener('click', onClose);

    // Show
    lb.classList.add('open');
    document.body.style.overflow = 'hidden';
  }

  // --- Modal Photo Lightbox (opens from location modal photos) ---
  function openModalPhotoLightbox(loc, photoUrl) {
    const lb = document.getElementById('image-lightbox');
    const img = document.getElementById('lightbox-img');
    const caption = document.getElementById('lightbox-caption');
    if (!lb || !img) return;

    // Build a gallery array from the hero image + location photos
    const items = [{ src: loc.heroImage }].concat(
      loc.photos.map(function(url) { return { src: url }; })
    );
    const startIndex = items.findIndex(function(item) { return item.src === photoUrl; });
    if (startIndex < 0) return;

    img.src = items[startIndex].src;
    img.alt = loc.name + ' 照片';
    caption.textContent = '  ' + (startIndex + 1) + '/' + items.length;

    let lbNav = lb.querySelector('.image-lightbox-nav');
    if (!lbNav) {
      lbNav = document.createElement('div');
      lbNav.className = 'image-lightbox-nav';
      lbNav.innerHTML =
        '<button class="lb-nav-btn lb-prev" aria-label="上一张">&#10094;</button>' +
        '<button class="lb-nav-btn lb-next" aria-label="下一张">&#10095;</button>';
      lb.appendChild(lbNav);
    }
    lbNav.style.display = 'flex';

    const prevBtn = lbNav.querySelector('.lb-prev');
    const nextBtn = lbNav.querySelector('.lb-next');

    let currentIdx = startIndex;

    function updateNav() {
      prevBtn.style.display = currentIdx > 0 ? '' : 'none';
      nextBtn.style.display = currentIdx < items.length - 1 ? '' : 'none';
    }

    function unbindNav() {
      prevBtn.removeEventListener('click', onPrev);
      nextBtn.removeEventListener('click', onNext);
    }

    function onPrev() {
      unbindNav();
      if (currentIdx > 0) currentIdx--;
      img.src = items[currentIdx].src;
      img.alt = '相册照片 ' + (currentIdx + 1);
      caption.textContent = '  ' + (currentIdx + 1) + '/' + items.length;
      updateNav();
      bindNav();
    }

    function onNext() {
      unbindNav();
      if (currentIdx < items.length - 1) currentIdx++;
      img.src = items[currentIdx].src;
      img.alt = '相册照片 ' + (currentIdx + 1);
      caption.textContent = '  ' + (currentIdx + 1) + '/' + items.length;
      updateNav();
      bindNav();
    }

    function bindNav() {
      prevBtn.addEventListener('click', onPrev);
      nextBtn.addEventListener('click', onNext);
    }

    function onKey(e) {
      if (!lb.classList.contains('open')) {
        document.removeEventListener('keydown', onKey);
        return;
      }
      if (e.key === 'ArrowLeft') { unbindNav(); onPrev(); bindNav(); }
      else if (e.key === 'ArrowRight') { unbindNav(); onNext(); bindNav(); }
      else if (e.key === 'Escape') { onClose(); }
    }

    function onClose() {
      lb.classList.remove('open');
      document.body.style.overflow = '';
      unbindNav();
      document.removeEventListener('keydown', onKey);
      lb.querySelector('.image-lightbox-close').removeEventListener('click', onClose);
      lb.querySelector('.image-lightbox-overlay').removeEventListener('click', onClose);
    }

    updateNav();
    bindNav();
    document.addEventListener('keydown', onKey);
    lb.querySelector('.image-lightbox-close').addEventListener('click', onClose);
    lb.querySelector('.image-lightbox-overlay').addEventListener('click', onClose);

    lb.classList.add('open');
    document.body.style.overflow = 'hidden';
  }

  // --- Globe Locations List (Chips) ---
  const locationsList = document.getElementById('globe-locations');
  if (locationsList && LOVE_DATA.locations && LOVE_DATA.locations.length > 0) {
    LOVE_DATA.locations.forEach(function(loc) {
      const chip = document.createElement('button');
      chip.className = 'globe-location-chip';
      chip.dataset.locationId = loc.id;

      const dot = document.createElement('span');
      dot.className = 'chip-dot';
      dot.style.backgroundColor = loc.color;

      const name = document.createElement('span');
      name.className = 'chip-name';
      name.textContent = loc.name;

      chip.appendChild(dot);
      chip.appendChild(name);

      chip.addEventListener('click', function() {
        if (window.openLocationModal) {
          window.openLocationModal(loc.id);
        }
        if (window.rotateGlobeToLocation) {
          window.rotateGlobeToLocation(loc.lat, loc.lng);
        }
      });

      locationsList.appendChild(chip);
    });
  }

  // --- Location Modal ---
  const modal = document.getElementById('location-modal');
  const modalOverlay = modal.querySelector('.modal-overlay');
  const modalClose = modal.querySelector('.modal-close');
  const modalHero = document.getElementById('modal-hero');
  const modalDesc = document.getElementById('modal-description');
  const modalLocationTitle = document.getElementById('modal-location-title');
  const modalPhotosGrid = document.getElementById('modal-photos-grid');

  // Map a full-size photo path to its generated thumbnail (thumbs/ are ~1000px JPEGs)
  function thumbUrl(src) {
    if (src.indexOf('assets/photos/') !== 0) return src; // remote hero images stay as-is
    if (src.indexOf('/heroes/') !== -1) return src;      // hero banners keep original
    return src
      .replace('assets/photos/', 'assets/photos/thumbs/')
      .replace(/\.(png|jpe?g)$/i, '.jpg');
  }

  function openLocationModal(locationId) {
    const loc = LOVE_DATA.locations.find(function(l) { return l.id === locationId; });
    if (!loc) return;

    // Set hero image
    modalHero.style.backgroundImage = 'url(' + loc.heroImage + ')';

    // Set location title
    modalLocationTitle.textContent = loc.name + (loc.country ? ' · ' + loc.country : '');

    // Set description
    modalDesc.textContent = loc.description;

    // Render photos
    modalPhotosGrid.innerHTML = '';
    if (loc.photos && loc.photos.length > 0) {
      loc.photos.forEach(function(photoUrl) {
        const photoItem = document.createElement('div');
        photoItem.className = 'modal-photo-item';

        const photoImg = document.createElement('img');
        photoImg.className = 'modal-photo-img';
        photoImg.src = thumbUrl(photoUrl);
        photoImg.loading = 'lazy';
        photoImg.alt = loc.name;

        // Click to open lightbox
        photoItem.addEventListener('click', function() {
          openModalPhotoLightbox(loc, photoUrl);
        });

        photoItem.appendChild(photoImg);
        modalPhotosGrid.appendChild(photoItem);
      });
    }

    // Show modal with GSAP animation
    modal.classList.add('open');
    document.body.style.overflow = 'hidden';

    if (window.gsap) {
      gsap.fromTo(modal.querySelector('.modal-container'),
        { opacity: 0, y: 40, scale: 0.95 },
        { opacity: 1, y: 0, scale: 1, duration: 0.5, ease: 'power3.out' }
      );
      gsap.fromTo(modalOverlay,
        { opacity: 0 },
        { opacity: 1, duration: 0.4, ease: 'power2.out' }
      );
    }
  }

  function closeLocationModal() {
    if (window.gsap) {
      gsap.to(modal.querySelector('.modal-container'), {
        opacity: 0, y: 20, scale: 0.95,
        duration: 0.3, ease: 'power2.in',
        onComplete: function() {
          modal.classList.remove('open');
          document.body.style.overflow = '';
        }
      });
      gsap.to(modalOverlay, {
        opacity: 0, duration: 0.25
      });
    } else {
      modal.classList.remove('open');
      document.body.style.overflow = '';
    }
  }

  // Expose globally for globe.js to call
  window.openLocationModal = openLocationModal;

  // Modal close events
  if (modalClose) {
    modalClose.addEventListener('click', closeLocationModal);
  }
  if (modalOverlay) {
    modalOverlay.addEventListener('click', closeLocationModal);
  }
  document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape' && modal.classList.contains('open')) {
      closeLocationModal();
    }
  });

  // --- Hide loading spinner ---
  document.getElementById('loader')?.classList.add('hidden');

  // ============================================
  // Auto-Scroll Floating Control
  // ============================================
  (function initAutoScroll() {
    const sections = [
      document.getElementById('timeline'),
      document.getElementById('letter'),
      document.getElementById('globe'),
      document.getElementById('gallery'),
      document.getElementById('video-maker')
    ].filter(Boolean);

    if (sections.length === 0) return;

    const btn = document.createElement('button');
    btn.className = 'auto-scroll-btn';
    btn.setAttribute('aria-label', '自动滚动');
    btn.innerHTML = '▶';
    document.body.appendChild(btn);

    const tooltip = document.createElement('div');
    tooltip.className = 'auto-scroll-tooltip';
    tooltip.textContent = '点击开启自动浏览';
    document.body.appendChild(tooltip);

    let isActive = false;
    let currentSectionIndex = 0;
    let scrollTimer = null;
    let idleTimer = null;
    let isWaiting = false;
    const SPEED = 2;
    const speeds = { 1: 1800, 2: 1200, 3: 600 };
    const holdMs = speeds[SPEED] || 1200;

    function scrollToElement(el) {
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const top = rect.top + window.pageYOffset - 60;
      window.scrollTo({ top: top, behavior: 'smooth' });
    }

    function goToNext() {
      if (isWaiting) return;
      if (currentSectionIndex >= sections.length) {
        stopAutoScroll();
        return;
      }
      isWaiting = true;
      const target = sections[currentSectionIndex];
      scrollToElement(target);
      currentSectionIndex++;

      clearTimeout(scrollTimer);
      scrollTimer = setTimeout(function() {
        isWaiting = false;
        if (isActive) {
          goToNext();
        }
      }, holdMs);
    }

    function startAutoScroll() {
      if (isActive) return;
      isActive = true;
      btn.classList.add('active');
      btn.innerHTML = '⏸';
      tooltip.textContent = '点击暂停自动浏览';
      currentSectionIndex = 0;
      isWaiting = false;

      let closestIdx = -1;
      let closestDist = Infinity;
      sections.forEach(function(s, i) {
        const rect = s.getBoundingClientRect();
        const dist = Math.abs(rect.top);
        if (dist < closestDist) {
          closestDist = dist;
          closestIdx = i;
        }
      });
      if (closestIdx >= 0) {
        const curRect = sections[closestIdx].getBoundingClientRect();
        if (curRect.top < window.innerHeight * 0.3) {
          currentSectionIndex = closestIdx + 1;
        } else {
          currentSectionIndex = closestIdx;
        }
      }

      setTimeout(goToNext, 400);
    }

    function stopAutoScroll() {
      isActive = false;
      btn.classList.remove('active');
      btn.innerHTML = '▶';
      tooltip.textContent = '点击开启自动浏览';
      clearTimeout(scrollTimer);
      clearTimeout(idleTimer);
      isWaiting = false;
    }

    function toggleAutoScroll() {
      if (isActive) {
        stopAutoScroll();
      } else {
        startAutoScroll();
      }
    }

    function onScrollVisibility() {
      const hero = document.getElementById('hero');
      if (!hero) {
        btn.classList.add('visible');
        return;
      }
      const heroBottom = hero.offsetTop + hero.offsetHeight;
      if (window.pageYOffset > heroBottom - 100) {
        btn.classList.add('visible');
      } else {
        stopAutoScroll();
        btn.classList.remove('visible');
      }
    }

    btn.addEventListener('click', toggleAutoScroll);

    btn.addEventListener('mouseenter', function() {
      tooltip.classList.add('show');
      setTimeout(function() { tooltip.classList.remove('show'); }, 2500);
    });
    btn.addEventListener('mouseleave', function() {
      tooltip.classList.remove('show');
    });

    window.addEventListener('scroll', function() {
      onScrollVisibility();
      if (isActive) {
        clearTimeout(idleTimer);
      }
    });

    setTimeout(onScrollVisibility, 300);

    document.querySelectorAll('.nav-links a, .footer-links a').forEach(function(link) {
      link.addEventListener('click', stopAutoScroll);
    });

    window.autoScroll = {
      start: startAutoScroll,
      stop: stopAutoScroll,
      toggle: toggleAutoScroll,
      getState: function() { return isActive; }
    };
  })();
});

