/**
 * js/watchlist.js — Watchlist state management
 * OOP class with localStorage persistence
 */

class WatchlistManager {
  constructor() {
    this.KEY = 'cinemax_watchlist';
    this.items = this._load();
  }

  // ─── Persistence ────────────────────────────────────────────
  _load() {
    try {
      return JSON.parse(localStorage.getItem(this.KEY) || '[]');
    } catch {
      return [];
    }
  }

  _save() {
    localStorage.setItem(this.KEY, JSON.stringify(this.items));
  }

  // ─── CRUD ────────────────────────────────────────────────────
  add(movie) {
    if (this.has(movie.imdbID)) return false;
    this.items.unshift({
      imdbID: movie.imdbID,
      Title: movie.Title,
      Year: movie.Year,
      Type: movie.Type,
      Poster: movie.Poster,
      imdbRating: movie.imdbRating || 'N/A',
      Genre: movie.Genre || '',
      addedAt: Date.now(),
      watched: false,
    });
    this._save();
    this._notify();
    return true;
  }

  remove(imdbID) {
    const before = this.items.length;
    this.items = this.items.filter(m => m.imdbID !== imdbID);
    if (this.items.length !== before) {
      this._save();
      this._notify();
      return true;
    }
    return false;
  }

  toggleWatched(imdbID) {
    const item = this.items.find(m => m.imdbID === imdbID);
    if (!item) return;
    item.watched = !item.watched;
    this._save();
    this._notify();
    return item.watched;
  }

  has(imdbID) {
    return this.items.some(m => m.imdbID === imdbID);
  }

  isWatched(imdbID) {
    return this.items.find(m => m.imdbID === imdbID)?.watched || false;
  }

  clear() {
    this.items = [];
    this._save();
    this._notify();
  }

  // ─── Filters ─────────────────────────────────────────────────
  getAll() { return this.items; }

  getUnwatched() { return this.items.filter(m => !m.watched); }

  getWatched() { return this.items.filter(m => m.watched); }

  get count() { return this.items.length; }

  get watchedCount() { return this.items.filter(m => m.watched).length; }

  // ─── Observer Pattern ────────────────────────────────────────
  _listeners = [];

  onChange(fn) {
    this._listeners.push(fn);
    return () => { this._listeners = this._listeners.filter(l => l !== fn); };
  }

  _notify() {
    this._listeners.forEach(fn => fn(this.items));
  }
}

// Singleton
const Watchlist = new WatchlistManager();
