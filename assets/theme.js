/* His Glory Forever — theme scripts (no dependencies) */
(() => {
  'use strict';

  const theme = window.theme || {};
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  /* ---------- Money ---------- */

  const formatMoney = (cents, format = theme.moneyFormat || '${{amount}}') => {
    const value = (Number(cents) || 0) / 100;
    const fmt = (n, decimals, thousands = ',', dec = '.') => {
      const fixed = n.toFixed(decimals).split('.');
      fixed[0] = fixed[0].replace(/\B(?=(\d{3})+(?!\d))/g, thousands);
      return fixed.join(dec);
    };
    return format.replace(/\{\{\s*(\w+)\s*\}\}/, (_, key) => {
      switch (key) {
        case 'amount': return fmt(value, 2);
        case 'amount_no_decimals': return fmt(value, 0);
        case 'amount_with_comma_separator': return fmt(value, 2, '.', ',');
        case 'amount_no_decimals_with_comma_separator': return fmt(value, 0, '.', ',');
        default: return fmt(value, 2);
      }
    });
  };

  const formatMoneyShort = (cents) => formatMoney(cents).replace(/[.,]00(?=\D*$)/, '');

  // Store-wide sale shown in prices (set on <html> by layout/theme.liquid; off for gift cards and after the end time)
  const salePct = () => {
    const d = document.documentElement.dataset;
    const pct = Number(d.salePct || 0);
    return pct > 0 && Date.now() / 1000 < Number(d.saleEnd || 0) ? pct : 0;
  };
  const salePriceHtml = (price, compareAt, fmt, style) => {
    const c = style === 'card' ? 'card__compare' : 'product__compare';
    const p = style === 'card' ? 'card__price' : 'product__price-current';
    const pct = salePct();
    if (pct) {
      const original = compareAt > price ? compareAt : price;
      const sale = price - Math.round((price * pct) / 100);
      return `<s class="${c}">${fmt(original)}</s> <span class="${p} ${p}--sale">${fmt(sale)}</span>`;
    }
    if (compareAt > price) return `<s class="${c}">${fmt(compareAt)}</s> <span class="${p} ${p}--sale">${fmt(price)}</span>`;
    return `<span class="${p}">${fmt(price)}</span>`;
  };

  /* ---------- Focus trap for drawers ---------- */

  const focusable = 'a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])';
  let lastFocused = null;
  let activeTrap = null;

  const trapFocus = (container) => {
    lastFocused = document.activeElement;
    activeTrap = (e) => {
      if (e.key !== 'Tab') return;
      const items = $$(focusable, container).filter((el) => el.offsetParent !== null);
      if (!items.length) return;
      const first = items[0];
      const last = items[items.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    document.addEventListener('keydown', activeTrap);
    container.focus();
  };

  const releaseFocus = () => {
    if (activeTrap) document.removeEventListener('keydown', activeTrap);
    activeTrap = null;
    if (lastFocused && lastFocused.focus) lastFocused.focus();
  };

  /* ---------- Generic drawer ---------- */

  const openDrawer = (drawer, overlay, trigger) => {
    if (!drawer) return;
    drawer.classList.add('is-open');
    overlay && overlay.classList.add('is-open');
    document.body.classList.add('is-locked');
    trigger && trigger.setAttribute('aria-expanded', 'true');
    trapFocus(drawer);
  };

  const closeDrawer = (drawer, overlay, trigger) => {
    if (!drawer || !drawer.classList.contains('is-open')) return;
    drawer.classList.remove('is-open');
    overlay && overlay.classList.remove('is-open');
    document.body.classList.remove('is-locked');
    trigger && trigger.setAttribute('aria-expanded', 'false');
    releaseFocus();
  };

  /* ---------- Header ---------- */

  const initHeader = () => {
    const section = $('.section-header');
    if (!section) return;

    // Shadow once the page scrolls
    const onScroll = () => section.classList.toggle('is-scrolled', window.scrollY > 4);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    // Mega menus: open on hover (desktop) and on click/keyboard
    const items = $$('[data-mega]', section);
    const closeAll = (except) => items.forEach((item) => {
      if (item === except) return;
      item.classList.remove('is-open');
      const btn = $('.nav__link', item);
      btn && btn.setAttribute('aria-expanded', 'false');
    });

    items.forEach((item) => {
      const btn = $('.nav__link', item);
      let timer;
      const open = () => { clearTimeout(timer); closeAll(item); item.classList.add('is-open'); btn.setAttribute('aria-expanded', 'true'); };
      const close = () => { timer = setTimeout(() => { item.classList.remove('is-open'); btn.setAttribute('aria-expanded', 'false'); }, 120); };
      item.addEventListener('mouseenter', open);
      item.addEventListener('mouseleave', close);
      btn.addEventListener('click', () => (item.classList.contains('is-open') ? (item.classList.remove('is-open'), btn.setAttribute('aria-expanded', 'false')) : open()));
      item.addEventListener('focusout', (e) => { if (!item.contains(e.relatedTarget)) close(); });
    });

    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeAll(); });
    document.addEventListener('click', (e) => { if (!e.target.closest('[data-mega]')) closeAll(); });

    // Search
    const searchToggle = $('[data-search-toggle]', section);
    const search = $('#HeaderSearch', section);
    if (searchToggle && search) {
      searchToggle.addEventListener('click', () => {
        const open = !search.classList.contains('is-open');
        search.classList.toggle('is-open', open);
        searchToggle.setAttribute('aria-expanded', String(open));
        if (open) $('input[type="search"]', search).focus();
      });
    }

    // Mobile menu
    const menu = $('#MenuDrawer');
    const menuOverlay = $('[data-menu-overlay]');
    const menuOpen = $('[data-menu-open]');
    menuOpen && menuOpen.addEventListener('click', () => openDrawer(menu, menuOverlay, menuOpen));
    $$('[data-menu-close]').forEach((b) => b.addEventListener('click', () => closeDrawer(menu, menuOverlay, menuOpen)));
    menuOverlay && menuOverlay.addEventListener('click', () => closeDrawer(menu, menuOverlay, menuOpen));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeDrawer(menu, menuOverlay, menuOpen); });
  };

  /* ---------- Announcement rotator ---------- */

  const initAnnouncements = (root = document) => {
    $$('[data-announcement]', root).forEach((wrap) => {
      const slides = $$('.announcement-bar__slide', wrap);
      if (!slides.length) return;
      if (!slides.some((s) => s.classList.contains('is-active'))) slides[0].classList.add('is-active');

      // "Details" fine print: opening it pauses the rotation until it is closed.
      let detailsOpen = false;
      const closeDetails = () => {
        $$('[data-announcement-details-toggle]', wrap).forEach((btn) => {
          btn.setAttribute('aria-expanded', 'false');
          const panel = document.getElementById(btn.getAttribute('aria-controls'));
          if (panel) panel.hidden = true;
        });
        detailsOpen = false;
      };
      $$('[data-announcement-details-toggle]', wrap).forEach((btn) => {
        btn.addEventListener('click', () => {
          const open = btn.getAttribute('aria-expanded') !== 'true';
          closeDetails();
          if (open) {
            btn.setAttribute('aria-expanded', 'true');
            const panel = document.getElementById(btn.getAttribute('aria-controls'));
            if (panel) panel.hidden = false;
            detailsOpen = true;
          }
        });
      });
      document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && detailsOpen) closeDetails(); });

      if (slides.length < 2) return;
      const interval = Number(wrap.dataset.interval) || 5000;
      let index = slides.findIndex((s) => s.classList.contains('is-active'));
      let hovered = false;
      let touchPauseUntil = 0;
      wrap.addEventListener('mouseenter', () => (hovered = true));
      wrap.addEventListener('mouseleave', () => (hovered = false));
      wrap.addEventListener('touchstart', () => (touchPauseUntil = Date.now() + 8000), { passive: true });
      wrap.addEventListener('focusin', () => (hovered = true));
      wrap.addEventListener('focusout', () => (hovered = false));
      setInterval(() => {
        if (hovered || detailsOpen || Date.now() < touchPauseUntil || document.hidden) return;
        slides[index].classList.remove('is-active');
        index = (index + 1) % slides.length;
        slides[index].classList.add('is-active');
      }, interval);
    });
  };

  /* ---------- Free-shipping progress ---------- */

  const updateFreeShipping = (cart) => {
    const threshold = Number(theme.freeShippingThreshold) || 0;
    if (!theme.freeShippingEnabled || threshold <= 0 || !cart) return;
    const total = cart.total_price;
    const remaining = threshold - total;
    const percent = Math.min(100, Math.round((total / threshold) * 100));
    const s = theme.strings || {};
    let text;
    if (cart.item_count === 0) text = (s.freeShippingIntro || '').replace('[amount]', formatMoneyShort(threshold));
    else if (remaining > 0) text = (s.freeShippingAway || '').replace('[amount]', formatMoneyShort(remaining));
    else text = s.freeShippingUnlocked || '';
    const giftOnly = cart.item_count > 0 && cart.requires_shipping === false;
    $$('[data-free-shipping], [data-shipping-note]').forEach((el) => (el.hidden = giftOnly));
    $$('[data-free-shipping-text]').forEach((el) => (el.textContent = text));
    $$('[data-free-shipping-fill]').forEach((el) => {
      el.style.width = `${percent}%`;
      el.parentElement && el.parentElement.setAttribute('aria-valuenow', String(percent));
    });
  };

  /* ---------- Cart ---------- */

  const Cart = {
    drawer: null,
    overlay: null,

    init() {
      this.drawer = $('[data-cart-drawer]');
      this.overlay = $('[data-cart-overlay]');

      document.addEventListener('click', (e) => {
        const openBtn = e.target.closest('[data-cart-open]');
        if (openBtn && this.drawer && theme.cartType === 'drawer' && !document.body.classList.contains('template-cart')) {
          e.preventDefault();
          this.open(openBtn);
        }
        if (e.target.closest('[data-cart-close]') || e.target.closest('[data-cart-overlay]')) this.close();
      });

      document.addEventListener('keydown', (e) => { if (e.key === 'Escape') this.close(); });

      this.bindDrawer();

      // Save the order note as it's typed
      document.addEventListener('input', (e) => {
        if (!e.target.matches('[data-cart-note]')) return;
        clearTimeout(this.noteTimer);
        this.noteTimer = setTimeout(() => this.request(`${theme.routes.cart}/update.js`, { note: e.target.value }).catch(() => {}), 500);
      });

      // Any add-to-cart form on the site
      document.addEventListener('submit', (e) => {
        const form = e.target;
        if (!(form instanceof HTMLFormElement)) return;
        const action = form.getAttribute('action') || '';
        if (!action.includes('/cart/add') || theme.cartType !== 'drawer' || !this.drawer) return;
        e.preventDefault();
        this.add(form);
      });
    },

    open(trigger) { openDrawer(this.drawer, this.overlay, trigger); },
    close() { closeDrawer(this.drawer, this.overlay); },

    bindDrawer() {
      if (this.drawer) this.bindItems(this.drawer);
      this.page = $('[data-cart-page]');
      if (this.page) this.bindItems(this.page);
    },

    bindItems(container) {
      container.addEventListener('click', (e) => {
        const item = e.target.closest('.cart-item');
        if (!item) return;
        const line = Number(item.dataset.line);
        const input = $('[data-qty-input]', item);
        if (e.target.closest('[data-qty-change]')) {
          const delta = Number(e.target.closest('[data-qty-change]').dataset.qtyChange);
          this.change(line, Math.max(0, Number(input.value) + delta), item, container);
        }
        if (e.target.closest('[data-remove]')) this.change(line, 0, item, container);
      });
      container.addEventListener('change', (e) => {
        if (!e.target.matches('[data-qty-input]')) return;
        const item = e.target.closest('.cart-item');
        this.change(Number(item.dataset.line), Math.max(0, Number(e.target.value) || 0), item, container);
      });
    },

    sectionIds() {
      const ids = ['cart-drawer'];
      if (this.page && this.page.dataset.sectionId) ids.push(this.page.dataset.sectionId);
      return ids;
    },

    async request(url, body) {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(body)
      });
      const data = await res.json();
      if (!res.ok) throw data;
      return data;
    },

    async change(line, quantity, item, container = this.drawer) {
      container && container.classList.add('is-updating');
      const error = item && $('[data-line-error]', item);
      try {
        const cart = await this.request(`${theme.routes.cartChange}.js`, { line, quantity, sections: this.sectionIds() });
        this.render(cart);
      } catch (err) {
        if (error) { error.textContent = err.description || err.message || 'Something went wrong. Please try again.'; error.hidden = false; }
      } finally {
        container && container.classList.remove('is-updating');
      }
    },

    async add(form) {
      const button = form.querySelector('[type="submit"]');
      const errorEl = form.querySelector('[data-form-error]');
      button && button.classList.add('is-loading');
      if (errorEl) errorEl.hidden = true;
      try {
        const formData = new FormData(form);
        formData.append('sections', this.sectionIds().join(','));
        const res = await fetch(`${theme.routes.cartAdd}.js`, { method: 'POST', headers: { Accept: 'application/json' }, body: formData });
        const data = await res.json();
        if (!res.ok) throw data;
        const cart = await (await fetch(`${theme.routes.cart}.js`)).json();
        cart.sections = data.sections;
        this.render(cart);
        this.open(button);
        document.dispatchEvent(new CustomEvent('cart:added', { detail: { item: data } }));
      } catch (err) {
        if (errorEl) { errorEl.textContent = err.description || err.message || 'Could not add to cart.'; errorEl.hidden = false; }
        else window.location.href = theme.routes.cart;
      } finally {
        button && button.classList.remove('is-loading');
      }
    },

    render(cart) {
      if (cart.sections && cart.sections['cart-drawer'] && this.drawer) {
        const doc = new DOMParser().parseFromString(cart.sections['cart-drawer'], 'text/html');
        const fresh = doc.querySelector('[data-cart-drawer]');
        if (fresh) this.drawer.innerHTML = fresh.innerHTML;
      }
      if (this.page && cart.sections && cart.sections[this.page.dataset.sectionId]) {
        const doc = new DOMParser().parseFromString(cart.sections[this.page.dataset.sectionId], 'text/html');
        const fresh = doc.querySelector('[data-cart-page]');
        if (fresh) this.page.innerHTML = fresh.innerHTML;
      }
      $$('[data-cart-count]').forEach((el) => {
        el.textContent = cart.item_count;
        el.hidden = cart.item_count === 0;
      });
      updateFreeShipping(cart);
      document.dispatchEvent(new CustomEvent('cart:updated', { detail: { cart } }));
    }
  };

  window.HGFCart = Cart;

  /* ---------- Category tiles: Women's / Men's toggle ---------- */

  const initCategoryTiles = (root = document) => {
    $$('[data-category-tiles]', root).forEach((section) => {
      const tabs = $$('[data-audience-tab]', section);
      if (!tabs.length) return;
      const show = (audience) => {
        tabs.forEach((t) => t.setAttribute('aria-selected', String(t.dataset.audienceTab === audience)));
        $$('[data-audience]', section).forEach((tile) => {
          const a = tile.dataset.audience;
          tile.hidden = !(a === 'all' || a === audience);
        });
      };
      tabs.forEach((tab) => tab.addEventListener('click', () => show(tab.dataset.audienceTab)));
    });
  };

  /* ---------- Hero slideshow ---------- */

  const initSlideshows = (root = document) => {
    $$('[data-slideshow]', root).forEach((show) => {
      if (show.dataset.ready) return;
      show.dataset.ready = 'true';
      const slides = $$('[data-slide]', show);
      const dots = $$('[data-slide-dot]', show);
      if (slides.length < 2) return;
      const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      let autoplay = show.dataset.autoplay === 'true' && !reduce;
      const interval = Number(show.dataset.interval) || 7000;
      let index = 0;
      let timer = null;
      let hovering = false;

      const go = (n) => {
        index = (n + slides.length) % slides.length;
        slides.forEach((sl, i) => {
          const on = i === index;
          sl.classList.toggle('is-active', on);
          sl.setAttribute('aria-hidden', String(!on));
          $$('a, button', sl).forEach((el) => (on ? el.removeAttribute('tabindex') : el.setAttribute('tabindex', '-1')));
        });
        dots.forEach((d, i) => {
          d.classList.toggle('is-active', i === index);
          if (i === index) d.setAttribute('aria-current', 'true'); else d.removeAttribute('aria-current');
        });
      };

      const stop = () => { clearInterval(timer); timer = null; };
      const start = () => { stop(); if (autoplay) timer = setInterval(() => { if (!hovering && !document.hidden) go(index + 1); }, interval); };

      const prev = $('[data-slide-prev]', show);
      const next = $('[data-slide-next]', show);
      prev && prev.addEventListener('click', () => { go(index - 1); start(); });
      next && next.addEventListener('click', () => { go(index + 1); start(); });
      dots.forEach((d) => d.addEventListener('click', () => { go(Number(d.dataset.slideDot)); start(); }));

      const pause = $('[data-slide-pause]', show);
      if (pause) {
        if (!autoplay) show.classList.add('is-paused');
        pause.addEventListener('click', () => {
          autoplay = !autoplay;
          show.classList.toggle('is-paused', !autoplay);
          pause.setAttribute('aria-label', autoplay ? pause.dataset.labelPause : pause.dataset.labelPlay);
          start();
        });
      }

      show.addEventListener('mouseenter', () => (hovering = true));
      show.addEventListener('mouseleave', () => (hovering = false));
      show.addEventListener('focusin', () => (hovering = true));
      show.addEventListener('focusout', () => (hovering = false));

      // Swipe on touch screens
      let x0 = null;
      show.addEventListener('touchstart', (e) => (x0 = e.touches[0].clientX), { passive: true });
      show.addEventListener('touchend', (e) => {
        if (x0 === null) return;
        const dx = e.changedTouches[0].clientX - x0;
        if (Math.abs(dx) > 40) { go(index + (dx < 0 ? 1 : -1)); start(); }
        x0 = null;
      });

      // Theme editor: show the slide being edited
      show.addEventListener('shopify:block:select', (e) => { const i = slides.indexOf(e.target); if (i > -1) { go(i); stop(); } });
      show.addEventListener('shopify:block:deselect', start);

      go(0);
      start();
    });
  };

  /* ---------- Product page ---------- */

  const initProducts = (root = document) => {
    $$('[data-product]', root).forEach((section) => {
      if (section.dataset.ready) return;
      section.dataset.ready = 'true';
      const dataEl = $('[data-product-json]', section);
      if (!dataEl) return;
      const data = JSON.parse(dataEl.textContent);
      const idInput = $('[data-variant-id]', section);
      const fieldsets = $$('[data-option-index]', section);

      const selectedOptions = () => fieldsets.map((fs) => {
        const checked = $('input[data-option-input]:checked', fs);
        return checked ? checked.value : null;
      });

      const findVariant = (opts) => data.variants.find((v) => v.options.every((o, i) => o === opts[i]));

      const update = () => {
        const opts = selectedOptions();
        fieldsets.forEach((fs, i) => { const out = $('[data-selected-value]', fs); if (out) out.textContent = opts[i] || ''; });
        const variant = findVariant(opts);
        const buttons = $$('[data-add-button]', section);
        const labels = $$('[data-add-label]', section);

        if (!variant) {
          buttons.forEach((b) => (b.disabled = true));
          labels.forEach((l) => (l.textContent = data.strings.unavailable));
          return;
        }

        idInput.value = variant.id;
        idInput.dispatchEvent(new Event('change', { bubbles: true }));
        buttons.forEach((b) => (b.disabled = !variant.available));
        labels.forEach((l) => (l.textContent = variant.available ? data.strings.add : data.strings.soldOut));

        const fmt = (c) => formatMoney(c, data.moneyFormat).replace(/[.,]00(?=\D*$)/, '');
        const priceEl = $('[data-price]', section);
        if (priceEl) {
          const badge = $('.product__badge', priceEl);
          priceEl.innerHTML = salePriceHtml(variant.price, variant.compare_at_price, fmt, 'product');
          if (badge) priceEl.appendChild(badge);
        }
        const sticky = $('[data-sticky-price]', section);
        if (sticky) sticky.innerHTML = salePriceHtml(variant.price, variant.compare_at_price, fmt, 'product');

        // Show the variant's photo first
        if (variant.featured_media) {
          const item = $(`[data-media-id="${variant.featured_media.id}"]`, section);
          const list = $('[data-media-list]', section);
          if (item && list) {
            if (window.matchMedia('(min-width: 990px)').matches) {
              list.prepend(item);
              $$('.product__media-item', list).forEach((li, i) => {
                li.classList.toggle('is-first', i === 0);
                // Lead photo is shown large, so load a large copy of it
                const img = li.querySelector('img');
                if (img) img.sizes = i === 0 ? '(min-width: 990px) 45vw, 100vw' : '(min-width: 990px) 25vw, 100vw';
              });
            } else {
              list.scrollTo({ left: item.offsetLeft, behavior: 'smooth' });
            }
          }
        }

        // Keep the URL shareable for the chosen variant
        const url = new URL(window.location.href);
        url.searchParams.set('variant', variant.id);
        window.history.replaceState({}, '', url.toString());
      };

      section.addEventListener('change', (e) => { if (e.target.matches('[data-option-input]')) update(); });

      // Gallery dots on phones
      const list = $('[data-media-list]', section);
      const dots = $$('.product__media-dot', section);
      if (list && dots.length) {
        list.addEventListener('scroll', () => {
          const i = Math.round(list.scrollLeft / list.clientWidth);
          dots.forEach((d, n) => d.classList.toggle('is-active', n === i));
        }, { passive: true });
      }

      // Sticky add to cart appears once the main button scrolls away
      const sticky = $('[data-sticky-atc]', section);
      const mainBtn = $('.product__add', section);
      if (sticky && mainBtn && 'IntersectionObserver' in window) {
        new IntersectionObserver(([entry]) => {
          const show = !entry.isIntersecting && entry.boundingClientRect.top < 0;
          sticky.classList.toggle('is-visible', show);
          sticky.setAttribute('aria-hidden', String(!show));
          $$('button', sticky).forEach((b) => (show ? b.removeAttribute('tabindex') : b.setAttribute('tabindex', '-1')));
        }).observe(mainBtn);
      }
    });
  };

  /* ---------- Modals (size guide) ---------- */

  const initModals = () => {
    document.addEventListener('click', (e) => {
      const opener = e.target.closest('[data-modal-open]');
      if (opener) {
        const modal = document.getElementById(opener.dataset.modalOpen);
        if (modal) { modal.hidden = false; document.body.classList.add('is-locked'); trapFocus(modal); }
      }
      if (e.target.closest('[data-modal-close]')) {
        const modal = e.target.closest('[data-modal]');
        if (modal) { modal.hidden = true; document.body.classList.remove('is-locked'); releaseFocus(); }
      }
    });
    document.addEventListener('keydown', (e) => {
      if (e.key !== 'Escape') return;
      $$('[data-modal]:not([hidden])').forEach((m) => { m.hidden = true; document.body.classList.remove('is-locked'); releaseFocus(); });
    });
  };

  /* ---------- Wishlist (saved in this browser) ---------- */

  const Wishlist = {
    key: 'hgf-wishlist',
    get() { try { return JSON.parse(localStorage.getItem(this.key)) || []; } catch (e) { return []; } },
    set(list) { try { localStorage.setItem(this.key, JSON.stringify(list)); } catch (e) { /* storage unavailable */ } },
    has(handle) { return this.get().includes(handle); },
    toggle(handle) {
      const list = this.get();
      const i = list.indexOf(handle);
      if (i > -1) list.splice(i, 1); else list.push(handle);
      this.set(list);
      return i === -1;
    },
    init() {
      $$('[data-wishlist-toggle]').forEach((btn) => btn.setAttribute('aria-pressed', String(this.has(btn.dataset.handle))));
      document.addEventListener('click', (e) => {
        const btn = e.target.closest('[data-wishlist-toggle]');
        if (!btn) return;
        btn.setAttribute('aria-pressed', String(this.toggle(btn.dataset.handle)));
      });
    }
  };

  window.HGFWishlist = Wishlist;

  /* ---------- Product recommendations ---------- */

  const initRecommendations = (root = document) => {
    $$('[data-recommendations]', root).forEach(async (el) => {
      if (el.dataset.loaded || !el.dataset.url || el.dataset.url.includes('product_id=&')) return;
      el.dataset.loaded = 'true';
      try {
        const html = await (await fetch(el.dataset.url)).text();
        const fresh = new DOMParser().parseFromString(html, 'text/html').querySelector('[data-recommendations]');
        if (fresh && fresh.innerHTML.trim()) el.innerHTML = fresh.innerHTML;
      } catch (e) { /* leave section empty */ }
    });
  };

  /* ---------- Collection & search filters ---------- */

  const initFacets = (root = document) => {
    $$('[data-facets-section]', root).forEach((section) => {
      if (section.dataset.ready) return;
      section.dataset.ready = 'true';
      const sectionId = section.dataset.sectionId;
      let controller = null;
      let timer = null;

      const drawer = () => $('[data-facets-drawer]', section);
      const overlay = () => $('[data-facets-overlay]', section);
      const opener = () => $('[data-facets-open]', section);

      const render = async (url, push = true) => {
        const results = $('[data-facets-results]', section);
        results && results.classList.add('is-loading');
        drawer() && drawer().classList.add('is-loading');
        controller && controller.abort();
        controller = new AbortController();
        try {
          const u = new URL(url, window.location.origin);
          u.searchParams.set('section_id', sectionId);
          const html = await (await fetch(u.toString(), { signal: controller.signal })).text();
          const doc = new DOMParser().parseFromString(html, 'text/html');
          const fresh = doc.querySelector('[data-facets-section]');
          if (!fresh) { window.location.href = url; return; }

          // Results, toolbar and chips
          $('[data-facets-results]', section).innerHTML = $('[data-facets-results]', fresh).innerHTML;
          const oldToolbar = $('[data-facets-toolbar]', section);
          const newToolbar = $('[data-facets-toolbar]', fresh);
          if (oldToolbar && newToolbar) oldToolbar.innerHTML = newToolbar.innerHTML;
          const oldChips = $('.active-facets', section);
          const newChips = $('.active-facets', fresh);
          if (oldChips) oldChips.remove();
          if (newChips && oldToolbar) oldToolbar.after(newChips);

          // Filter drawer content, keeping open groups open
          const d = drawer();
          if (d) {
            const openGroups = $$('.facet', d).map((f) => f.open);
            const body = $('.facets-drawer__body', d);
            const newBody = $('.facets-drawer__body', fresh);
            if (body && newBody) {
              body.innerHTML = newBody.innerHTML;
              $$('.facet', body).forEach((f, i) => { if (openGroups[i] !== undefined) f.open = openGroups[i]; });
            }
            const footer = $('.facets-drawer__footer', d);
            const newFooter = $('.facets-drawer__footer', fresh);
            if (footer && newFooter) footer.innerHTML = newFooter.innerHTML;
          }

          if (push) {
            const clean = new URL(url, window.location.origin);
            clean.searchParams.delete('section_id');
            window.history.pushState({ facets: true }, '', clean.pathname + clean.search);
          }
        } catch (e) {
          if (e.name !== 'AbortError') window.location.href = url;
        } finally {
          const r = $('[data-facets-results]', section);
          r && r.classList.remove('is-loading');
          drawer() && drawer().classList.remove('is-loading');
        }
      };

      const urlFromForm = () => {
        const form = $('[data-facets-form]', section);
        const params = new URLSearchParams();
        new FormData(form).forEach((value, key) => { if (value !== '') params.append(key, value); });
        const sort = $('[data-sort]', section);
        if (sort && !params.has('sort_by')) params.set('sort_by', sort.value);
        return `${window.location.pathname}?${params.toString()}`;
      };

      section.addEventListener('change', (e) => {
        if (!e.target.closest('[data-facets-form]') && !e.target.matches('[data-sort]')) return;
        const delay = e.target.type === 'number' ? 600 : 0;
        clearTimeout(timer);
        timer = setTimeout(() => render(urlFromForm()), delay);
      });

      section.addEventListener('submit', (e) => {
        if (!e.target.matches('[data-facets-form]')) return;
        e.preventDefault();
        render(urlFromForm());
      });

      section.addEventListener('click', (e) => {
        const link = e.target.closest('[data-facet-link]');
        if (link) {
          e.preventDefault();
          render(link.href);
          if (link.closest('.pagination')) section.scrollIntoView({ behavior: 'smooth' });
          return;
        }
        if (e.target.closest('[data-facets-open]')) openDrawer(drawer(), overlay(), opener());
        if (e.target.closest('[data-facets-close]') || e.target.closest('[data-facets-overlay]')) closeDrawer(drawer(), overlay(), opener());
      });

      document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeDrawer(drawer(), overlay(), opener()); });
      window.addEventListener('popstate', () => render(window.location.href, false));
    });
  };

  /* ---------- Wishlist page ---------- */

  const initWishlistPage = () => {
    const page = $('[data-wishlist-page]');
    if (!page) return;
    const grid = $('[data-wishlist-grid]', page);
    const empty = $('[data-wishlist-empty]', page);
    const handles = Wishlist.get();
    if (!handles.length) { empty.hidden = false; return; }
    const esc = (str) => String(str).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const fmt = (c) => formatMoney(c).replace(/[.,]00(?=\D*$)/, '');
    Promise.all(handles.map((h) => fetch(`${theme.routes.root.replace(/\/$/, '')}/products/${encodeURIComponent(h)}.js`).then((r) => (r.ok ? r.json() : null)).catch(() => null)))
      .then((products) => {
        const found = products.filter(Boolean);
        if (!found.length) { empty.hidden = false; return; }
        grid.innerHTML = found.map((p) => {
          const img = p.featured_image ? `<img src="${p.featured_image}${p.featured_image.includes('?') ? '&' : '?'}width=720" alt="${esc(p.title)}" loading="lazy">` : '';
          return `<li class="product-grid__item"><div class="card">
            <a href="${p.url}" class="card__media media">${img}</a>
            <div class="card__info">
              <h3 class="card__title"><a href="${p.url}">${esc(p.title)}</a></h3>
              <p class="card__meta">${p.handle === 'gift-card' ? `<span class="card__price">${fmt(p.price)}</span>` : salePriceHtml(p.price, p.compare_at_price, fmt, 'card')}</p>
              <button type="button" class="link-inline" data-wishlist-remove="${esc(p.handle)}">Remove</button>
            </div></div></li>`;
        }).join('');
      });
    page.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-wishlist-remove]');
      if (!btn) return;
      Wishlist.toggle(btn.dataset.wishlistRemove);
      btn.closest('li').remove();
      if (!grid.children.length) empty.hidden = false;
    });
  };

  /* ---------- Account pages ---------- */

  const initAccount = () => {
    const login = $('[data-login]');
    if (login) {
      const loginPanel = $('[data-login-panel]', login);
      const recoverPanel = $('[data-recover-panel]', login);
      const show = (recover) => { loginPanel.hidden = recover; recoverPanel.hidden = !recover; };
      login.addEventListener('click', (e) => {
        if (e.target.closest('[data-show-recover]')) show(true);
        if (e.target.closest('[data-show-login]')) show(false);
      });
      if (window.location.hash === '#recover' || $('[data-recover-success]', login) || $('[role="alert"]', recoverPanel)) show(true);
    }

    document.addEventListener('click', (e) => {
      const toggle = e.target.closest('[data-address-toggle]');
      if (!toggle) return;
      const form = document.getElementById(toggle.dataset.addressToggle);
      if (form) form.hidden = !form.hidden;
    });

    document.addEventListener('submit', (e) => {
      const form = e.target.closest('[data-confirm]');
      if (form && !window.confirm(form.dataset.confirm)) e.preventDefault();
    });

    $$('select[data-default]').forEach((sel) => { if (sel.dataset.default) sel.value = sel.dataset.default; });
  };

  /* ---------- Boot ---------- */

  const boot = () => {
    initHeader();
    initAnnouncements();
    Cart.init();
    initCategoryTiles();
    initSlideshows();
    initProducts();
    initModals();
    Wishlist.init();
    initRecommendations();
    initFacets();
    initWishlistPage();
    initAccount();
  };

  // Re-run section scripts when edited in the theme editor
  document.addEventListener('shopify:section:load', (e) => {
    initCategoryTiles(e.target);
    initAnnouncements(e.target);
    initSlideshows(e.target);
    initProducts(e.target);
    initRecommendations(e.target);
    initFacets(e.target);
  });

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();

/* Winter theme: gentle snowfall on any canvas marked [data-winter-snow]. Decorative only. */
(function () {
  var canvases = [].slice.call(document.querySelectorAll('canvas[data-winter-snow]'));
  if (!canvases.length) return;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  canvases.forEach(function (c) {
    var host = c.parentElement;
    var x = c.getContext('2d');
    var dpr = Math.min(window.devicePixelRatio || 1, 2), w = 0, h = 0, flakes = [], raf = 0, visible = true;
    function mk(any) { var r = Math.random(); return { x: Math.random() * w, y: any ? Math.random() * h : -6, r: 0.6 + r * r * 1.6, v: 0.18 + r * 0.4, a: 0.2 + Math.random() * 0.45, p: Math.random() * 6.28, s: 0.004 + Math.random() * 0.008 }; }
    function size() {
      w = host.clientWidth; h = host.clientHeight;
      c.width = w * dpr; c.height = h * dpr; x.setTransform(dpr, 0, 0, dpr, 0, 0);
      var n = Math.round(Math.min(70, w / 24)); flakes = [];
      for (var i = 0; i < n; i++) flakes.push(mk(true));
    }
    function draw() {
      x.clearRect(0, 0, w, h);
      for (var i = 0; i < flakes.length; i++) {
        var f = flakes[i]; f.y += f.v; f.p += f.s; f.x += Math.sin(f.p) * 0.25;
        if (f.y > h + 6) flakes[i] = mk(false);
        x.globalAlpha = f.a; x.beginPath(); x.arc(f.x, f.y, f.r, 0, 6.283); x.fillStyle = '#F4EEE2'; x.fill();
      }
      x.globalAlpha = 1;
    }
    function loop() { if (visible && !document.hidden) draw(); raf = requestAnimationFrame(loop); }
    size();
    var rt; window.addEventListener('resize', function () { clearTimeout(rt); rt = setTimeout(size, 150); });
    if (reduce) { draw(); return; }
    if ('IntersectionObserver' in window) { new IntersectionObserver(function (e) { visible = e[0].isIntersecting; }).observe(host); }
    loop();
  });
})();

/* Phone product cards (grid pages only: collection, search):
   - swipe a card left/right to see its embroidery close-up (dots show which image)
   - zigzag: one card per row fades to its close-up, one at a time as rows come into view
     (row 1 left, row 2 right, ...), holds 2s, fades back. Once per page per visit.
   Desktop is untouched (hover). Zigzag is skipped for reduced motion. */
(function () {
  if (!window.matchMedia || !window.matchMedia('(hover: none)').matches) return;
  var reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var GRID = '.product-grid:not(.product-grid--scroll-mobile)';
  var FADE = 600, HOLD = 2000, DELAY = 800;

  function bindSwipe(card) {
    var media = card.querySelector('.card__media--hover');
    if (!media || card.hasAttribute('data-swipe')) return;
    card.setAttribute('data-swipe', '');
    var x0 = 0, y0 = 0, moved = false;
    media.addEventListener('touchstart', function (e) { var t = e.touches[0]; x0 = t.clientX; y0 = t.clientY; moved = false; }, { passive: true });
    media.addEventListener('touchend', function (e) {
      var t = e.changedTouches[0], dx = t.clientX - x0, dy = t.clientY - y0;
      if (Math.abs(dx) > 30 && Math.abs(dx) > Math.abs(dy) * 1.5) {
        moved = true;
        card.setAttribute('data-user', '');
        if (dx < 0) card.classList.add('is-swapped'); else card.classList.remove('is-swapped');
      }
    }, { passive: true });
    media.addEventListener('click', function (e) { if (moved) { e.preventDefault(); moved = false; } });
    var img = card.querySelector('.card__image--second');
    if (img) img.loading = 'eager';
  }

  function zigzag(grid) {
    if (reduce || !('IntersectionObserver' in window) || grid.hasAttribute('data-zig')) return;
    grid.setAttribute('data-zig', '');
    var key = 'hgf-zig:' + location.pathname;
    try { if (sessionStorage.getItem(key)) return; sessionStorage.setItem(key, '1'); } catch (err) {}
    var cards = Array.prototype.slice.call(grid.querySelectorAll('.card'));
    if (!cards.length) return;
    var cols = Math.max(1, Math.round(grid.clientWidth / cards[0].offsetWidth));
    var queue = [];
    cards.forEach(function (c, i) {
      var row = Math.floor(i / cols), col = i % cols;
      var pick = (row % 2 === 0) ? 0 : cols - 1;
      if (col === pick && c.querySelector('.card__image--second')) queue.push(c);
    });
    var busy = false, visible = new Set();
    function next() {
      if (busy || !queue.length) return;
      var c = queue[0];
      if (!visible.has(c)) return;
      queue.shift();
      if (c.hasAttribute('data-user')) { next(); return; }
      busy = true;
      setTimeout(function () {
        if (!c.hasAttribute('data-user')) c.classList.add('is-swapped');
        setTimeout(function () {
          if (!c.hasAttribute('data-user')) c.classList.remove('is-swapped');
          setTimeout(function () { busy = false; next(); }, FADE);
        }, FADE + HOLD);
      }, DELAY);
    }
    queue.forEach(function (c) {
      var o = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.intersectionRatio >= 0.9) visible.add(c); else visible.delete(c); });
        next();
      }, { threshold: [0, 0.9] });
      o.observe(c.querySelector('.card__media') || c);
    });
  }

  function init() {
    document.querySelectorAll(GRID + ' .card').forEach(bindSwipe);
    document.querySelectorAll(GRID).forEach(zigzag);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
  new MutationObserver(function () { document.querySelectorAll(GRID + ' .card').forEach(bindSwipe); }).observe(document.documentElement, { childList: true, subtree: true });
})();
