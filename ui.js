/**
 * js/ui.js — UI rendering and DOM utilities
 * Handles all card rendering, modal, toast, skeleton
 */

const UI = (() => {

  // ─── Toast ───────────────────────────────────────────────────
  let toastTimer;
  function toast(msg, duration = 3000) {
    const el = document.getElementById('toast');
    if (!el) return;
    clearTimeout(toastTimer);
    el.textContent = msg;
    el.classList.add('show');
    toastTimer = setTimeout(() => el.classList.remove('show'), duration);
  }

  // ─── Skeletons ───────────────────────────────────────────────
  function showSkeletons(container, count = 8) {
    container.innerHTML = Array(count).fill('<div class="skeleton-card"></div>').join('');
  }

  // ─── Movie Card ──────────────────────────────────────────────
  function createCard(movie, options = {}) {
    const { showWatchlistBtn = true, onDetail, onWatchlist, onWatched } = options;
    const inWatchlist = Watchlist.has(movie.imdbID);
    const isWatched = Watchlist.isWatched(movie.imdbID);
    const hasPoster = movie.Poster && movie.Poster !== 'N/A';

    const card = document.createElement('div');
    card.className = 'movie-card';
    card.dataset.imdbid = movie.imdbID;

    card.innerHTML = `
      <div class="card-poster">
        ${hasPoster
          ? `<img src="${movie.Poster}" alt="${movie.Title}" loading="lazy"/>`
          : `<div class="no-poster">🎬<span>No Image</span></div>`}

        ${movie.imdbRating && movie.imdbRating !== 'N/A'
          ? `<div class="rating-badge">★ ${movie.imdbRating}</div>`
          : ''}

        <div class="wl-indicator ${inWatchlist ? 'show' : ''}">★</div>

        <div class="watched-overlay ${isWatched ? 'show' : ''}">
          <div class="watched-check">✓</div>
        </div>

        <div class="card-overlay">
          <div class="card-overlay-actions">
            <button class="card-action-btn primary detail-btn">Details</button>
            ${showWatchlistBtn
              ? `<button class="card-action-btn secondary wl-btn">
                  ${inWatchlist ? '✓ Saved' : '+ List'}
                </button>`
              : `<button class="card-action-btn ${isWatched ? 'watched-btn' : 'secondary'} watched-toggle-btn">
                  ${isWatched ? '✓ Watched' : 'Mark Watched'}
                </button>`}
          </div>
        </div>
      </div>
      <div class="card-info">
        <div class="card-title">${movie.Title}</div>
        <div class="card-meta">
          <span>${movie.Year}</span>
          <span class="card-type">${movie.Type || 'movie'}</span>
        </div>
      </div>
    `;

    // Events
    card.querySelector('.detail-btn').addEventListener('click', e => {
      e.stopPropagation();
      if (onDetail) onDetail(movie.imdbID);
    });

    card.addEventListener('click', () => {
      if (onDetail) onDetail(movie.imdbID);
    });

    const wlBtn = card.querySelector('.wl-btn');
    if (wlBtn) {
      wlBtn.addEventListener('click', e => {
        e.stopPropagation();
        if (onWatchlist) onWatchlist(movie, card);
      });
    }

    const watchedBtn = card.querySelector('.watched-toggle-btn');
    if (watchedBtn) {
      watchedBtn.addEventListener('click', e => {
        e.stopPropagation();
        if (onWatched) onWatched(movie.imdbID, card);
      });
    }

    return card;
  }

  // Update a card's watchlist UI state
  function updateCardWatchlistState(card, inWatchlist) {
    const indicator = card.querySelector('.wl-indicator');
    const btn = card.querySelector('.wl-btn');
    if (indicator) indicator.classList.toggle('show', inWatchlist);
    if (btn) btn.textContent = inWatchlist ? '✓ Saved' : '+ List';
  }

  function updateCardWatchedState(card, isWatched) {
    const overlay = card.querySelector('.watched-overlay');
    const btn = card.querySelector('.watched-toggle-btn');
    if (overlay) overlay.classList.toggle('show', isWatched);
    if (btn) {
      btn.textContent = isWatched ? '✓ Watched' : 'Mark Watched';
      btn.className = `card-action-btn ${isWatched ? 'watched-btn' : 'secondary'} watched-toggle-btn`;
    }
  }

  // ─── Movie Modal ─────────────────────────────────────────────
  function openModal(movie) {
    const backdrop = document.getElementById('modalBackdrop');
    const content = document.getElementById('modalContent');

    const hasPoster = movie.Poster && movie.Poster !== 'N/A';
    const inWatchlist = Watchlist.has(movie.imdbID);
    const isWatched = Watchlist.isWatched(movie.imdbID);

    content.innerHTML = `
      ${hasPoster ? `<img class="modal-backdrop-img" src="${movie.Poster}" alt=""/>` : ''}
      <div class="modal-layout" style="position:relative;padding-top:${hasPoster ? '1rem' : '0'}">
        <div>
          ${hasPoster
            ? `<img class="modal-poster" src="${movie.Poster}" alt="${movie.Title}"/>`
            : `<div class="modal-poster" style="aspect-ratio:2/3;background:var(--surface2);border-radius:4px;display:flex;align-items:center;justify-content:center;font-size:3rem">🎬</div>`}
        </div>
        <div>
          ${movie.Genre ? `<div class="modal-genre">${movie.Genre}</div>` : ''}
          <h2 class="modal-title">${movie.Title}</h2>
          <div class="modal-meta">
            ${movie.imdbRating && movie.imdbRating !== 'N/A'
              ? `<span class="modal-rating">★ ${movie.imdbRating}/10</span>` : ''}
            ${movie.Year ? `<span>${movie.Year}</span>` : ''}
            ${movie.Runtime && movie.Runtime !== 'N/A' ? `<span>${movie.Runtime}</span>` : ''}
            ${movie.Rated && movie.Rated !== 'N/A' ? `<span>${movie.Rated}</span>` : ''}
          </div>
          ${movie.Plot && movie.Plot !== 'N/A'
            ? `<p class="modal-plot">${movie.Plot}</p>` : ''}
          <div class="modal-details">
            ${movie.Director && movie.Director !== 'N/A'
              ? `<div class="detail-row"><span class="detail-label">Director</span><span class="detail-value">${movie.Director}</span></div>` : ''}
            ${movie.Actors && movie.Actors !== 'N/A'
              ? `<div class="detail-row"><span class="detail-label">Cast</span><span class="detail-value">${movie.Actors}</span></div>` : ''}
            ${movie.Language && movie.Language !== 'N/A'
              ? `<div class="detail-row"><span class="detail-label">Language</span><span class="detail-value">${movie.Language}</span></div>` : ''}
            ${movie.Country && movie.Country !== 'N/A'
              ? `<div class="detail-row"><span class="detail-label">Country</span><span class="detail-value">${movie.Country}</span></div>` : ''}
            ${movie.BoxOffice && movie.BoxOffice !== 'N/A'
              ? `<div class="detail-row"><span class="detail-label">Box Office</span><span class="detail-value">${movie.BoxOffice}</span></div>` : ''}
            ${movie.Awards && movie.Awards !== 'N/A'
              ? `<div class="detail-row"><span class="detail-label">Awards</span><span class="detail-value">${movie.Awards}</span></div>` : ''}
          </div>
          <div class="modal-actions">
            <button class="modal-btn primary" id="modalWlBtn">
              ${inWatchlist ? '✓ In Watchlist' : '+ Add to Watchlist'}
            </button>
            ${inWatchlist
              ? `<button class="modal-btn ${isWatched ? 'success' : 'secondary'}" id="modalWatchedBtn">
                  ${isWatched ? '✓ Watched' : 'Mark as Watched'}
                </button>` : ''}
            ${inWatchlist
              ? `<button class="modal-btn danger" id="modalRemoveBtn">Remove</button>` : ''}
          </div>
        </div>
      </div>
    `;

    // Watchlist button
    document.getElementById('modalWlBtn')?.addEventListener('click', () => {
      if (Watchlist.has(movie.imdbID)) return;
      Watchlist.add(movie);
      toast(`"${movie.Title}" added to watchlist ★`);
      openModal(movie); // Re-render modal with updated state
    });

    // Watched button
    document.getElementById('modalWatchedBtn')?.addEventListener('click', () => {
      const watched = Watchlist.toggleWatched(movie.imdbID);
      toast(watched ? `"${movie.Title}" marked as watched ✓` : `"${movie.Title}" marked as unwatched`);
      openModal(movie);
    });

    // Remove button
    document.getElementById('modalRemoveBtn')?.addEventListener('click', () => {
      Watchlist.remove(movie.imdbID);
      toast(`"${movie.Title}" removed from watchlist`);
      closeModal();
    });

    backdrop.classList.add('open');
    document.body.style.overflow = 'hidden';
  }

  function closeModal() {
    document.getElementById('modalBackdrop')?.classList.remove('open');
    document.body.style.overflow = '';
  }

  // ─── Empty State ─────────────────────────────────────────────
  function showEmpty(container, title, msg) {
    container.innerHTML = `
      <div class="empty-state" style="grid-column:1/-1">
        <div class="empty-icon">🎬</div>
        <h3>${title}</h3>
        <p>${msg}</p>
      </div>
    `;
  }

  // ─── Highlight search term ────────────────────────────────────
  function highlight(text, query) {
    if (!query) return text;
    const re = new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
    return text.replace(re, '<mark style="background:var(--accent);color:white;border-radius:2px;padding:0 2px">$1</mark>');
  }

  return {
    toast,
    showSkeletons,
    createCard,
    updateCardWatchlistState,
    updateCardWatchedState,
    openModal,
    closeModal,
    showEmpty,
    highlight,
  };
})();
