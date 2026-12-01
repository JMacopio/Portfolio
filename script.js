(function(){
  "use strict";

  /* ----------------------------------------------------------
     CENTRALIZED CONTENT CONFIG
     Edit values here to update the site — most components read
     structural data from these objects rather than hard-coding
     repeated markup logic (filters, theme, validation rules).
     ---------------------------------------------------------- */
  const CONFIG = {
    name: "Jorge",
    theme: { default: "dark" } // no localStorage in this preview; persists in-memory for the session only
  };

  /* ---------------- Theme toggle (in-memory, no storage APIs) --------------- */
  const root = document.documentElement;
  const themeToggle = document.getElementById('themeToggle');
  root.setAttribute('data-theme', CONFIG.theme.default);

  function applyTheme(t){
    root.setAttribute('data-theme', t);
    themeToggle.setAttribute('aria-label', t === 'dark' ? 'Switch to light mode' : 'Switch to dark mode');
  }
  applyTheme(CONFIG.theme.default);

  themeToggle.addEventListener('click', function(){
    const current = root.getAttribute('data-theme');
    applyTheme(current === 'dark' ? 'light' : 'dark');
  });

  /* ---------------- Sticky nav shadow on scroll --------------- */
  const navbar = document.getElementById('navbar');
  function onScroll(){
    navbar.classList.toggle('scrolled', window.scrollY > 8);
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  onScroll();

  /* ---------------- Mobile menu --------------- */
  const hamburger = document.getElementById('hamburger');
  const mobileMenu = document.getElementById('mobileMenu');
  hamburger.addEventListener('click', function(){
    const open = mobileMenu.classList.toggle('open');
    hamburger.classList.toggle('open', open);
    hamburger.setAttribute('aria-expanded', open ? 'true' : 'false');
  });
  mobileMenu.querySelectorAll('a').forEach(function(a){
    a.addEventListener('click', function(){
      mobileMenu.classList.remove('open');
      hamburger.classList.remove('open');
      hamburger.setAttribute('aria-expanded', 'false');
    });
  });

  /* ---------------- Scroll reveal --------------- */
  const revealEls = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window){
    const io = new IntersectionObserver(function(entries){
      entries.forEach(function(entry){
        if (entry.isIntersecting){
          entry.target.classList.add('in');
          io.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    revealEls.forEach(function(el){ io.observe(el); });
  } else {
    revealEls.forEach(function(el){ el.classList.add('in'); });
  }

  /* ---------------- Project filtering + "See More" (All tab only) --------------- */
  const filterBtns = document.querySelectorAll('.filter-btn');
  const projectCards = Array.prototype.slice.call(document.querySelectorAll('#projectGrid .project-card'));
  const seeMoreBtn = document.getElementById('projectSeeMoreBtn');
  const seeMoreText = document.getElementById('projectSeeMoreText');
  const ALL_LIMIT = 4;
  let currentFilter = 'all';
  let allExpanded = false;

  function showCard(card){
    const wasHidden = card.style.display === 'none';
    card.style.display = '';
    if (wasHidden && !card.classList.contains('in')){
      // card was programmatically hidden (never scrolled past the observer) —
      // fade it in now instead of leaving it stuck at opacity:0
      requestAnimationFrame(function(){
        requestAnimationFrame(function(){ card.classList.add('in'); });
      });
    }
  }
  function hideCard(card){
    card.style.display = 'none';
  }

  function renderProjects(){
    const matching = projectCards.filter(function(card){
      const cats = card.getAttribute('data-cat').split(' ');
      return currentFilter === 'all' || cats.indexOf(currentFilter) !== -1;
    });

    projectCards.forEach(function(card){
      if (matching.indexOf(card) === -1){ hideCard(card); }
    });

    const limitApplies = currentFilter === 'all' && !allExpanded && matching.length > ALL_LIMIT;
    matching.forEach(function(card, i){
      if (limitApplies && i >= ALL_LIMIT){ hideCard(card); } else { showCard(card); }
    });

    if (currentFilter === 'all' && matching.length > ALL_LIMIT){
      seeMoreBtn.style.display = '';
      seeMoreBtn.classList.toggle('expanded', allExpanded);
      seeMoreText.textContent = allExpanded ? 'Show Less' : 'See More';
    } else {
      seeMoreBtn.style.display = 'none';
    }
  }

  filterBtns.forEach(function(btn){
    btn.addEventListener('click', function(){
      filterBtns.forEach(function(b){ b.classList.remove('active'); });
      btn.classList.add('active');
      currentFilter = btn.getAttribute('data-filter');
      allExpanded = false;
      renderProjects();
    });
  });

  seeMoreBtn.addEventListener('click', function(){
    allExpanded = !allExpanded;
    renderProjects();
    
  });

  renderProjects();

  /* ---------------- Contact form validation + submission (Web3Forms) --------------- */
  const form = document.getElementById('contactForm');
  const success = document.getElementById('formSuccess');
  const formError = document.getElementById('formError');
  const submitBtn = document.getElementById('cf-submit-btn');

  function setError(id, msg){
    const el = document.getElementById('err-' + id);
    if (el) el.textContent = msg || '';
  }

  function validate(){
    let ok = true;
    const name = document.getElementById('cf-name').value.trim();
    const email = document.getElementById('cf-email').value.trim();
    const subject = document.getElementById('cf-subject').value.trim();
    const message = document.getElementById('cf-message').value.trim();

    if (!name){ setError('name', 'Please enter your name.'); ok = false; } else setError('name');
    const emailRe = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!email || !emailRe.test(email)){ setError('email', 'Please enter a valid email.'); ok = false; } else setError('email');
    if (!subject){ setError('subject', 'Please add a subject.'); ok = false; } else setError('subject');
    if (!message || message.length < 10){ setError('message', 'Message should be at least 10 characters.'); ok = false; } else setError('message');

    return ok;
  }

  form.addEventListener('submit', function(e){
    e.preventDefault();
    success.classList.remove('show');
    formError.classList.remove('show');
    if (!validate()) return;

    const accessKey = form.querySelector('input[name="access_key"]').value;
    if (!accessKey || accessKey === 'YOUR_ACCESS_KEY_HERE'){
      formError.querySelector('svg').nextSibling.textContent =
        ' Contact form isn\u2019t configured yet \u2014 add a Web3Forms access key in index.html.';
      formError.classList.add('show');
      return;
    }

    submitBtn.disabled = true;
    submitBtn.textContent = 'Sending\u2026';

    fetch('https://api.web3forms.com/submit', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
      body: JSON.stringify(Object.fromEntries(new FormData(form)))
    })
      .then(function(res){ return res.json().then(function(data){ return { ok: res.ok, data: data }; }); })
      .then(function(result){
        if (result.ok && result.data.success){
          success.classList.add('show');
          form.reset();
          setTimeout(function(){ success.classList.remove('show'); }, 6000);
        } else {
          formError.classList.add('show');
        }
      })
      .catch(function(){
        formError.classList.add('show');
      })
      .finally(function(){
        submitBtn.disabled = false;
        submitBtn.textContent = 'Send Message';
      });
  });

  /* ---------------- Certificate modal --------------- */
  const certModal = document.getElementById('certModal');
  const certModalImg = document.getElementById('certModalImg');
  const certModalTitle = document.getElementById('certModalTitle');
  const certModalOpenTab = document.getElementById('certModalOpenTab');
  const certModalClose = document.getElementById('certModalClose');
  const certModalBackdrop = document.getElementById('certModalBackdrop');
  const certViewBtns = document.querySelectorAll('.cert-view-btn');
  let lastFocusedEl = null;

  function openCertModal(imgSrc, title){
    lastFocusedEl = document.activeElement;
    certModalImg.src = imgSrc;
    certModalImg.alt = title ? (title + ' — certificate image') : 'Certificate image';
    certModalTitle.textContent = title || 'Certificate';
    certModalOpenTab.href = imgSrc;
    certModal.hidden = false;
    document.body.style.overflow = 'hidden';
    // allow the browser to paint hidden->flex before animating in
    requestAnimationFrame(function(){
      requestAnimationFrame(function(){ certModal.classList.add('open'); });
    });
    certModalClose.focus();
  }

  function closeCertModal(){
    certModal.classList.remove('open');
    document.body.style.overflow = '';
    setTimeout(function(){
      certModal.hidden = true;
      certModalImg.src = '';
    }, 260);
    if (lastFocusedEl && typeof lastFocusedEl.focus === 'function'){
      lastFocusedEl.focus();
    }
  }

  certViewBtns.forEach(function(btn){
    btn.addEventListener('click', function(){
      openCertModal(btn.getAttribute('data-cert-img'), btn.getAttribute('data-cert-title'));
    });
  });

  certModalClose.addEventListener('click', closeCertModal);
  certModalBackdrop.addEventListener('click', closeCertModal);

  document.addEventListener('keydown', function(e){
    if (e.key === 'Escape' && !certModal.hidden){
      closeCertModal();
    }
  });

  /* ---------------- Generic "See More" for card grids (certificates, seminars) --------------- */
  function setupSeeMore(gridId, btnId, textId, limit){
    const grid = document.getElementById(gridId);
    const btn = document.getElementById(btnId);
    const label = document.getElementById(textId);
    if (!grid || !btn || !label) return;
    const cards = Array.prototype.slice.call(grid.children).filter(function(c){ return c.nodeType === 1; });
    if (cards.length <= limit){ btn.parentNode.style.display = 'none'; return; }
    let expanded = false;
    function render(){
      cards.forEach(function(card, i){
        if (!expanded && i >= limit){ card.style.display = 'none'; return; }
        const wasHidden = card.style.display === 'none';
        card.style.display = '';
        if (wasHidden && !card.classList.contains('in')){
          requestAnimationFrame(function(){ requestAnimationFrame(function(){ card.classList.add('in'); }); });
        }
      });
      btn.classList.toggle('expanded', expanded);
      label.textContent = expanded ? 'Show Less' : 'See More';
    }
    btn.addEventListener('click', function(){
      expanded = !expanded;
      render();
      //if (!expanded) grid.scrollIntoView({ behavior: 'smooth', block: 'start' }); -it will scroll to top when closing the see more section
    });
    render();
  }
  setupSeeMore('certGrid', 'certSeeMoreBtn', 'certSeeMoreText', 3);
  setupSeeMore('seminarGrid', 'seminarSeeMoreBtn', 'seminarSeeMoreText', 3);


})();