/**
 * js/app.js — Main application controller
 * Handles: search, pagination, views, watchlist rendering, all events
 */

const App = (() => {
  // ─── State ───────────────────────────────────────────────────
  const state = {
    query: '',
    type: 'movie',
    page: 1,
    totalResults: 0,
    currentView: 'search',
    watchlistFilter: 'all',
    searchTimeout: null,
    suggestTimeout: null,
  };

  const $ = id => document.getElementById(id);

  // ─── Init ────────────────────────────────────────────────────
  async function init() {
    bindEvents();
    updateWatchlistBadge();

    // Listen for watchlist changes
    Watchlist.onChange(() => {
      updateWatchlistBadge();
      if (state.currentView === 'watchlist') renderWatchlist();
    });

    if (!API.hasKey()) {
      $('apiOverlay').classList.add('open');
      return;
    }

    loadTrending();
  }

  // ─── Trending ────────────────────────────────────────────────
  async function loadTrending() {
    const grid = $('trendingGrid');
    UI.showSkeletons(grid, 8);

    try {
      const movies = await API.getTrending(state.type);
      grid.innerHTML = '';
      movies.forEach(movie => {
        grid.appendChild(UI.createCard(movie, {
          onDetail: openDetail,
          onWatchlist: handleWatchlist,
        }));
      });
    } catch (err) {
      UI.showEmpty(grid, 'Could not load trending', err.message);
    }
  }

  // ─── Search ──────────────────────────────────────────────────
  async function performSearch(query, page = 1) {
    if (!query.trim()) return;

    state.query = query;
    state.page = page;

    const resultsGrid = $('resultsGrid');
    const trendingSection = $('trendingSection');
    const resultsSection = $('resultsSection');
    const emptyState = $('emptyState');

    trendingSection.style.display = 'none';
    resultsSection.style.display = 'block';
    emptyState.style.display = 'none';

    if (page === 1) UI.showSkeletons(resultsGrid, 8);

    try {
      const data = await API.search(query, state.type, page);
      state.totalResults = parseInt(data.totalResults) || 0;

      $('resultsTitle').textContent = `Results for "${query}"`;
      $('resultsCount').textContent = `${state.totalResults.toLocaleString()} results`;

      if (page === 1) resultsGrid.innerHTML = '';

      data.Search.forEach((movie, i) => {
        const card = UI.createCard(movie, {
          onDetail: openDetail,
          onWatchlist: handleWatchlist,
        });
        card.style.animationDelay = `${i * 0.04}s`;
        resultsGrid.appendChild(card);
      });

      // Load more button
      const loaded = (page - 1) * 10 + data.Search.length;
      $('loadMoreWrap').style.display = loaded < state.totalResults ? 'block' : 'none';

    } catch (err) {
      if (page === 1) {
        resultsSection.style.display = 'none';
        emptyState.style.display = 'block';
        $('emptyTitle').textContent = 'No results found';
        $('emptyMsg').textContent = `No results for "${query}". Try a different search.`;
      }
    }
  }

  // ─── Search Suggestions ───────────────────────────────────────
  async function showSuggestions(query) {
    const container = $('searchSuggestions');
    if (!query.trim() || query.length < 2) {
      container.classList.remove('visible');
      return;
    }

    try {
      const data = await API.search(query, state.type, 1);
      const results = data.Search?.slice(0, 5) || [];

      if (!results.length) {
        container.classList.remove('visible');
        return;
      }

      container.innerHTML = results.map(m => `
        <div class="suggestion-item" data-imdbid="${m.imdbID}">
          <img
            class="sugg-poster"
            src="${m.Poster !== 'N/A' ? m.Poster : ''}"
            alt="${m.Title}"
            onerror="this.style.display='none'"
          />
          <div class="sugg-info">
            <div class="sugg-title">${UI.highlight(m.Title, query)}</div>
            <div class="sugg-year">${m.Year}</div>
          </div>
          <span class="sugg-type">${m.Type}</span>
        </div>
      `).join('');

      container.querySelectorAll('.suggestion-item').forEach(item => {
        item.addEventListener('click', () => {
          openDetail(item.dataset.imdbid);
          container.classList.remove('visible');
          $('searchInput').value = '';
          clearSearch();
        });
      });

      container.classList.add('visible');
    } catch {
      container.classList.remove('visible');
    }
  }

  function clearSearch() {
    const input = $('searchInput');
    const clearBtn = $('clearBtn');
    const suggestions = $('searchSuggestions');
    const trendingSection = $('trendingSection');
    const resultsSection = $('resultsSection');
    const emptyState = $('emptyState');

    input.value = '';
    clearBtn.style.display = 'none';
    suggestions.classList.remove('visible');
    trendingSection.style.display = 'block';
    resultsSection.style.display = 'none';
    emptyState.style.display = 'none';
    state.query = '';
  }

  // ─── Movie Detail ─────────────────────────────────────────────
  async function openDetail(imdbID) {
    try {
      const movie = await API.getById(imdbID);
      UI.openModal(movie);
    } catch (err) {
      UI.toast(`Error: ${err.message}`);
    }
  }

  // ─── Watchlist ────────────────────────────────────────────────
  function handleWatchlist(movie, card) {
    if (Watchlist.has(movie.imdbID)) {
      Watchlist.remove(movie.imdbID);
      UI.updateCardWatchlistState(card, false);
      UI.toast(`"${movie.Title}" removed from watchlist`);
    } else {
      Watchlist.add(movie);
      UI.updateCardWatchlistState(card, true);
      UI.toast(`"${movie.Title}" added to watchlist ★`);
    }
  }

  function updateWatchlistBadge() {
    const badge = $('watchlistBadge');
    const count = Watchlist.count;
    if (badge) {
      badge.textContent = count;
      badge.style.display = count > 0 ? 'inline-flex' : 'none';
    }
  }

  function renderWatchlist() {
    const grid = $('watchlistGrid');
    const empty = $('watchlistEmpty');
    const filters = $('watchlistFilters');
    const clearBtn = $('clearWatchlistBtn');

    let items;
    if (state.watchlistFilter === 'watched') items = Watchlist.getWatched();
    else if (state.watchlistFilter === 'unwatched') items = Watchlist.getUnwatched();
    else items = Watchlist.getAll();

    if (!Watchlist.count) {
      grid.innerHTML = '';
      empty.style.display = 'block';
      filters.style.display = 'none';
      clearBtn.style.display = 'none';
      return;
    }

    empty.style.display = 'none';
    filters.style.display = 'flex';
    clearBtn.style.display = 'block';
    grid.innerHTML = '';

    items.forEach((movie, i) => {
      const card = UI.createCard(movie, {
        showWatchlistBtn: false,
        onDetail: openDetail,
        onWatched: (imdbID, card) => {
          const watched = Watchlist.toggleWatched(imdbID);
          UI.updateCardWatchedState(card, watched);
          UI.toast(watched ? '✓ Marked as watched' : 'Marked as unwatched');
        },
      });
      card.style.animationDelay = `${i * 0.04}s`;
      grid.appendChild(card);
    });
  }

  // ─── View Switching ───────────────────────────────────────────
  function switchView(view) {
    state.currentView = view;
    document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
    document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));
    $(`${view}View`)?.classList.add('active');
    document.querySelector(`[data-view="${view}"]`)?.classList.add('active');

    if (view === 'watchlist') renderWatchlist();
  }

  // ─── API Key Setup ────────────────────────────────────────────
  async function saveApiKey() {
    const key = $('apiKeyInput').value.trim();
    const status = $('apiStatus');

    if (!key) {
      status.textContent = 'Please enter your API key.';
      status.className = 'api-status error';
      return;
    }

    status.textContent = 'Validating...';
    status.className = 'api-status';

    try {
      await API.testKey(key);
      API.setKey(key);
      status.textContent = '✓ Connected!';
      status.className = 'api-status success';
      setTimeout(() => {
        $('apiOverlay').classList.remove('open');
        loadTrending();
      }, 800);
    } catch (err) {
      status.textContent = `✗ ${err.message}`;
      status.className = 'api-status error';
    }
  }

  // ─── Event Binding ────────────────────────────────────────────
  function bindEvents() {
    // Search input
    const searchInput = $('searchInput');
    const clearBtn = $('clearBtn');

    searchInput?.addEventListener('input', e => {
      const val = e.target.value;
      clearBtn.style.display = val ? 'block' : 'none';

      // Debounced suggestions (300ms)
      clearTimeout(state.suggestTimeout);
      state.suggestTimeout = setTimeout(() => showSuggestions(val), 300);

      // Debounced search (600ms)
      clearTimeout(state.searchTimeout);
      if (val.trim().length >= 2) {
        state.searchTimeout = setTimeout(() => performSearch(val), 600);
      } else if (!val.trim()) {
        clearSearch();
      }
    });

    searchInput?.addEventListener('keydown', e => {
      if (e.key === 'Enter') {
        clearTimeout(state.searchTimeout);
        $('searchSuggestions').classList.remove('visible');
        performSearch(searchInput.value);
      }
      if (e.key === 'Escape') {
        $('searchSuggestions').classList.remove('visible');
      }
    });

    clearBtn?.addEventListener('click', clearSearch);

    // Close suggestions on outside click
    document.addEventListener('click', e => {
      if (!$('searchSuggestions')?.contains(e.target) && e.target !== searchInput) {
        $('searchSuggestions')?.classList.remove('visible');
      }
    });

    // Filter buttons
    document.querySelectorAll('.filter-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        state.type = btn.dataset.type;
        if (state.query) {
          performSearch(state.query, 1);
        } else {
          loadTrending();
        }
      });
    });

    // Load more
    $('loadMoreBtn')?.addEventListener('click', () => {
      performSearch(state.query, state.page + 1);
      state.page++;
    });

    // Nav view switching
    document.querySelectorAll('.nav-btn').forEach(btn => {
      btn.addEventListener('click', () => switchView(btn.dataset.view));
    });

    // Go to search from empty watchlist
    $('goSearchBtn')?.addEventListener('click', () => switchView('search'));

    // Clear watchlist
    $('clearWatchlistBtn')?.addEventListener('click', () => {
      if (confirm('Clear your entire watchlist?')) {
        Watchlist.clear();
        UI.toast('Watchlist cleared');
      }
    });

    // Watchlist filters
    document.querySelectorAll('.wl-filter').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.wl-filter').forEach(b => b.classList.remove('active'));
        btn.classList.add('active');
        state.watchlistFilter = btn.dataset.status;
        renderWatchlist();
      });
    });

    // Modal close
    $('modalClose')?.addEventListener('click', UI.closeModal);
    $('modalBackdrop')?.addEventListener('click', e => {
      if (e.target === $('modalBackdrop')) UI.closeModal();
    });

    // API key save
    $('apiSaveBtn')?.addEventListener('click', saveApiKey);
    $('apiKeyInput')?.addEventListener('keydown', e => {
      if (e.key === 'Enter') saveApiKey();
    });

    // ESC key
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') UI.closeModal();
    });
  }

  return { init };
})();

document.addEventListener('DOMContentLoaded', App.init);
