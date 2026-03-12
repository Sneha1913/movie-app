/**
 * js/api.js — OMDB API wrapper
 * Handles all fetch calls, caching, and error handling
 */

class MovieAPI {
  constructor() {
    this.baseURL = 'https://www.omdbapi.com/';
    this.apiKey = localStorage.getItem('cinemax_api_key') || '';
    this.cache = new Map(); // In-memory cache
  }

  // ─── Config ─────────────────────────────────────────────────
  setKey(key) {
    this.apiKey = key.trim();
    localStorage.setItem('cinemax_api_key', this.apiKey);
  }

  hasKey() {
    return Boolean(this.apiKey);
  }

  // ─── Core Fetch ──────────────────────────────────────────────
  async fetch(params) {
    const query = new URLSearchParams({ ...params, apikey: this.apiKey });
    const url = `${this.baseURL}?${query}`;

    // Check cache first
    if (this.cache.has(url)) {
      return this.cache.get(url);
    }

    const res = await window.fetch(url);
    if (!res.ok) throw new Error(`Network error: ${res.status}`);

    const data = await res.json();
    if (data.Response === 'False') throw new Error(data.Error || 'No results found');

    // Cache the result
    this.cache.set(url, data);
    return data;
  }

  // ─── Search Movies ───────────────────────────────────────────
  async search(query, type = 'movie', page = 1) {
    return this.fetch({ s: query, type, page });
  }

  // ─── Get Movie Details ───────────────────────────────────────
  async getById(imdbID) {
    return this.fetch({ i: imdbID, plot: 'full' });
  }

  // ─── Get by Title (for suggestions) ─────────────────────────
  async getByTitle(title, type = '') {
    const params = { s: title, page: 1 };
    if (type) params.type = type;
    return this.fetch(params);
  }

  // ─── Test API Key ────────────────────────────────────────────
  async testKey(key) {
    const query = new URLSearchParams({ s: 'batman', apikey: key });
    const res = await window.fetch(`${this.baseURL}?${query}`);
    const data = await res.json();
    if (data.Response === 'False' && data.Error === 'Invalid API key!') {
      throw new Error('Invalid API key');
    }
    return true;
  }

  // ─── Trending (curated popular titles) ──────────────────────
  async getTrending(type = 'movie') {
    const titles = type === 'movie'
      ? ['Inception', 'Interstellar', 'The Dark Knight', 'Parasite', 'Dune', 'Oppenheimer', 'Everything Everywhere', 'The Godfather']
      : ['Breaking Bad', 'Stranger Things', 'The Bear', 'Succession', 'Chernobyl', 'The Last of Us', 'Dark', 'Severance'];

    const results = await Promise.allSettled(
      titles.map(t => this.fetch({ s: t, type, page: 1 }))
    );

    return results
      .filter(r => r.status === 'fulfilled')
      .flatMap(r => r.value.Search?.slice(0, 1) || [])
      .filter(Boolean);
  }
}

// Singleton instance
const API = new MovieAPI();
