<script setup lang="ts">
import { computed, onMounted, reactive, ref, type Ref } from 'vue';
import {
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectItemText,
  SelectPortal,
  SelectRoot,
  SelectTrigger,
  SelectValue,
  SelectViewport,
  TabsContent,
  TabsList,
  TabsRoot,
  TabsTrigger,
} from 'radix-vue';

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000/tracker';
const WRITE_TOKEN = import.meta.env.VITE_WRITE_TOKEN ?? 'dev-write-token';

const ENTRY_TYPES = ['film', 'episode'] as const;

type EntryType = (typeof ENTRY_TYPES)[number];

interface Series {
  id: number;
  title: string;
}

interface WatchEntry {
  id: number;
  entryType: EntryType;
  title: string;
  dateWatched: string;
  genres: string[];
  rating: number;
  description: string;
  imageUrl: string | null;
  seriesId: number | null;
  series: Series | null;
}

interface WatchEntryForm {
  entryType: EntryType;
  title: string;
  dateWatched: string;
  genres: string[];
  rating: number;
  description: string;
  imageUrl: string;
  seriesId: string;
}

interface RequestErrorPayload {
  message?: string;
  errors?: Record<string, string[] | string>;
}

type ApiError = Error & {
  payload?: RequestErrorPayload;
};

const entries = ref<WatchEntry[]>([]);
const series = ref<Series[]>([]);
const loading = ref(false);
const activeTab = ref('entry');
const search = ref('');
const selectedGenre = ref('all');
const globalError = ref('');

const createErrors = reactive<Record<string, string>>({});
const editErrors = reactive<Record<string, string>>({});
const createGenreInput = ref('');
const editGenreInput = ref('');

const entryForm = reactive<WatchEntryForm>({
  entryType: 'film',
  title: '',
  dateWatched: '',
  genres: [],
  rating: 3,
  description: '',
  imageUrl: '',
  seriesId: '',
});

const newSeriesTitle = ref('');
const editingEntryId = ref<number | null>(null);
const editForm = reactive<WatchEntryForm>({
  entryType: 'film',
  title: '',
  dateWatched: '',
  genres: [],
  rating: 3,
  description: '',
  imageUrl: '',
  seriesId: '',
});

const genres = computed<string[]>(() => {
  return Array.from(new Set(entries.value.flatMap((entry) => entry.genres).filter(Boolean))).sort((a, b) =>
    a.localeCompare(b),
  );
});

const filteredEntries = computed<WatchEntry[]>(() => {
  const query = search.value.trim().toLowerCase();

  return entries.value.filter((entry) => {
    const matchesGenre =
      selectedGenre.value === 'all' || entry.genres.includes(selectedGenre.value);
    const haystack =
      `${entry.title} ${entry.genres.join(' ')} ${entry.description} ${entry.series?.title ?? ''}`.toLowerCase();
    const matchesSearch = query.length === 0 || haystack.includes(query);

    return matchesGenre && matchesSearch;
  });
});

function toInputDate(date: string): string {
  const parsedDate = new Date(date);
  return Number.isNaN(parsedDate.getTime()) ? '' : parsedDate.toISOString().split('T')[0];
}

function serializeDate(input: string): string {
  return input ? new Date(input).toISOString() : input;
}

function parseSeriesId(value: string): number | undefined {
  if (!value) {
    return undefined;
  }

  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function addGenreToForm(target: WatchEntryForm, inputRef: Ref<string>): void {

  const normalized = inputRef.value.trim();
  if (!normalized) {
    return;
  }

  if (!target.genres.includes(normalized)) {
    target.genres.push(normalized);
  }

  inputRef.value = '';
}

function addCreateGenre(): void {
  addGenreToForm(entryForm, createGenreInput);
}

function addEditGenre(): void {
  addGenreToForm(editForm, editGenreInput);
}

function removeGenreFromForm(target: WatchEntryForm, genre: string): void {
  target.genres = target.genres.filter((item) => item !== genre);
}

function clearFieldErrors(target: Record<string, string>): void {
  Object.keys(target).forEach((key) => delete target[key]);
}

function applyFieldErrors(target: Record<string, string>, err: unknown): void {
  clearFieldErrors(target);
  const payload = (err as ApiError)?.payload;
  const fieldErrors = payload?.errors;

  if (!fieldErrors || typeof fieldErrors !== 'object') {
    return;
  }

  Object.entries(fieldErrors).forEach(([field, messages]) => {
    target[field] = Array.isArray(messages) ? messages[0] : String(messages);
  });
}

function getErrorMessage(err: unknown): string {
  return err instanceof Error ? err.message : 'Request failed';
}

async function request<T>(
  path: string,
  options: RequestInit = {},
  withWriteToken = false,
): Promise<T> {
  const headers = new Headers(options.headers ?? {});
  headers.set('Content-Type', 'application/json');

  if (withWriteToken) {
    headers.set('x-write-token', WRITE_TOKEN);
  }

  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    let payload: RequestErrorPayload | undefined;

    try {
      payload = (await response.json()) as RequestErrorPayload;
    } catch {
      payload = undefined;
    }

    const apiError: ApiError = Object.assign(new Error(payload?.message ?? 'Request failed'), {
      payload,
    });
    throw apiError;
  }

  if (response.status === 204) {
    return null as T;
  }

  return (await response.json()) as T;
}

async function loadEntries(): Promise<void> {
  entries.value = await request<WatchEntry[]>('/entries');
}

async function loadSeries(): Promise<void> {
  series.value = await request<Series[]>('/series');
}

async function loadInitialData(): Promise<void> {
  loading.value = true;
  globalError.value = '';

  try {
    await Promise.all([loadEntries(), loadSeries()]);
  } catch (err) {
    globalError.value = getErrorMessage(err);
  } finally {
    loading.value = false;
  }
}

async function createSeries(): Promise<void> {
  const normalizedTitle = newSeriesTitle.value.trim();
  if (!normalizedTitle) {
    return;
  }

  globalError.value = '';

  try {
    const created = await request<Series>(
      '/series',
      {
        method: 'POST',
        body: JSON.stringify({ title: normalizedTitle }),
      },
      true,
    );

    await loadSeries();
    entryForm.seriesId = String(created.id);
    newSeriesTitle.value = '';
  } catch (err) {
    globalError.value = getErrorMessage(err);
  }
}

async function createEntry(): Promise<void> {
  clearFieldErrors(createErrors);
  globalError.value = '';

  try {
    await request<WatchEntry>(
      '/entries',
      {
        method: 'POST',
        body: JSON.stringify({
          entryType: entryForm.entryType,
          title: entryForm.title,
          dateWatched: serializeDate(entryForm.dateWatched),
          genres: entryForm.genres,
          rating: entryForm.rating,
          description: entryForm.description,
          imageUrl: entryForm.imageUrl,
          seriesId: entryForm.entryType === 'episode' ? parseSeriesId(entryForm.seriesId) : undefined,
        }),
      },
      true,
    );

    entryForm.entryType = 'film';
    entryForm.title = '';
    entryForm.dateWatched = '';
    entryForm.genres = [];
    entryForm.rating = 3;
    entryForm.description = '';
    entryForm.imageUrl = '';
    entryForm.seriesId = '';
    createGenreInput.value = '';

    await loadEntries();
    activeTab.value = 'list';
  } catch (err) {
    applyFieldErrors(createErrors, err);
    globalError.value = getErrorMessage(err);
  }
}

function beginEdit(entry: WatchEntry): void {
  editingEntryId.value = entry.id;
  clearFieldErrors(editErrors);

  editForm.entryType = entry.entryType;
  editForm.title = entry.title;
  editForm.dateWatched = toInputDate(entry.dateWatched);
  editForm.genres = [...entry.genres];
  editForm.rating = entry.rating;
  editForm.description = entry.description;
  editForm.imageUrl = entry.imageUrl ?? '';
  editForm.seriesId = entry.seriesId ? String(entry.seriesId) : '';
  editGenreInput.value = '';
}

function cancelEdit(): void {
  editingEntryId.value = null;
  clearFieldErrors(editErrors);
  editGenreInput.value = '';
}

async function saveEdit(id: number): Promise<void> {
  clearFieldErrors(editErrors);
  globalError.value = '';

  try {
    await request<WatchEntry>(
      `/entries/${id}`,
      {
        method: 'PATCH',
        body: JSON.stringify({
          entryType: editForm.entryType,
          title: editForm.title,
          dateWatched: serializeDate(editForm.dateWatched),
          genres: editForm.genres,
          rating: editForm.rating,
          description: editForm.description,
          imageUrl: editForm.imageUrl,
          seriesId: editForm.entryType === 'episode' ? parseSeriesId(editForm.seriesId) : undefined,
        }),
      },
      true,
    );

    editingEntryId.value = null;
    await loadEntries();
  } catch (err) {
    applyFieldErrors(editErrors, err);
    globalError.value = getErrorMessage(err);
  }
}

async function removeEntry(id: number): Promise<void> {
  globalError.value = '';

  try {
    await request<{ deleted: boolean }>(`/entries/${id}`, { method: 'DELETE' });
    await loadEntries();
  } catch (err) {
    globalError.value = getErrorMessage(err);
  }
}

onMounted(() => {
  void loadInitialData();
});
</script>

<template>
  <main class="layout">
    <header class="topbar">
      <h1>Film & TV Tracker</h1>
      <p>Track films and TV episodes with ratings, notes, and genres.</p>
    </header>

    <TabsRoot v-model="activeTab" class="tabs-root">
      <TabsList class="tabs-list" aria-label="Tracker pages">
        <TabsTrigger class="tabs-trigger" value="entry">Entry Form</TabsTrigger>
        <TabsTrigger class="tabs-trigger" value="list">Watch List</TabsTrigger>
      </TabsList>

      <TabsContent class="tabs-content" value="entry">
        <section class="panel">
          <h2>Log What You Watched</h2>

          <div class="field-grid">
            <label>
              <span>Type</span>
              <select v-model="entryForm.entryType">
                <option value="film">Film</option>
                <option value="episode">TV Episode</option>
              </select>
            </label>

            <label>
              <span>Title</span>
              <input v-model="entryForm.title" type="text" placeholder="Enter title" />
              <small v-if="createErrors.title" class="error">{{ createErrors.title }}</small>
            </label>

            <label>
              <span>Date Watched</span>
              <input v-model="entryForm.dateWatched" type="date" />
              <small v-if="createErrors.dateWatched" class="error">{{ createErrors.dateWatched }}</small>
            </label>

            <label>
              <span class="genre-label"
                >Genres
                <span v-for="genre in entryForm.genres" :key="`create-${genre}`" class="genre-chip">
                  {{ genre }}
                  <button type="button" class="chip-remove" @click="removeGenreFromForm(entryForm, genre)">x</button>
                </span>
              </span>
              <div class="inline-row">
                <input
                  v-model="createGenreInput"
                  type="text"
                  placeholder="Type genre and press Enter"
                  @keydown.enter.prevent="addCreateGenre"
                />
                <button class="ghost" type="button" @click="addCreateGenre">Add</button>
              </div>
              <small v-if="createErrors.genres" class="error">{{ createErrors.genres }}</small>
            </label>

            <label>
              <span>Rating (1-5)</span>
              <input v-model.number="entryForm.rating" min="1" max="5" type="number" />
              <small v-if="createErrors.rating" class="error">{{ createErrors.rating }}</small>
            </label>

            <label>
              <span>Image URL</span>
              <input v-model="entryForm.imageUrl" type="text" placeholder="https://..." />
              <small v-if="createErrors.imageUrl" class="error">{{ createErrors.imageUrl }}</small>
            </label>
          </div>

          <label class="stacked-field">
            <span>Description</span>
            <textarea
              v-model="entryForm.description"
              rows="4"
              placeholder="Add your review or note"
            />
            <small v-if="createErrors.description" class="error">{{ createErrors.description }}</small>
          </label>

          <section v-if="entryForm.entryType === 'episode'" class="episode-panel">
            <h3>Series Association (Optional)</h3>
            <div class="field-grid">
              <label>
                <span>Select Series</span>
                <select v-model="entryForm.seriesId">
                  <option value="">No series</option>
                  <option v-for="item in series" :key="item.id" :value="String(item.id)">
                    {{ item.title }}
                  </option>
                </select>
                <small v-if="createErrors.seriesId" class="error">{{ createErrors.seriesId }}</small>
              </label>

              <label>
                <span>Create New Series</span>
                <div class="inline-row">
                  <input
                    v-model="newSeriesTitle"
                    type="text"
                    placeholder="Series name"
                    @keydown.enter.prevent="createSeries"
                  />
                  <button class="ghost" type="button" @click="createSeries">Create</button>
                </div>
              </label>
            </div>
          </section>

          <div class="actions">
            <button class="primary" type="button" @click="createEntry">Save Entry</button>
          </div>
        </section>
      </TabsContent>

      <TabsContent class="tabs-content" value="list">
        <section class="panel">
          <h2>Watched List</h2>

          <div class="filters">
            <input v-model="search" type="search" placeholder="Search title, series, description..." />

            <SelectRoot v-model="selectedGenre">
              <SelectTrigger class="radix-select-trigger" aria-label="Filter by genre">
                <SelectValue placeholder="Filter by genre" />
              </SelectTrigger>

              <SelectPortal>
                <SelectContent class="radix-select-content" position="popper">
                  <SelectViewport>
                    <SelectGroup>
                      <SelectItem class="radix-select-item" value="all">
                        <SelectItemText>All Genres</SelectItemText>
                      </SelectItem>
                      <SelectItem
                        v-for="genre in genres"
                        :key="genre"
                        class="radix-select-item"
                        :value="genre"
                      >
                        <SelectItemText>{{ genre }}</SelectItemText>
                      </SelectItem>
                    </SelectGroup>
                  </SelectViewport>
                </SelectContent>
              </SelectPortal>
            </SelectRoot>
          </div>

          <div class="list-grid" v-if="!loading">
            <article v-for="entry in filteredEntries" :key="entry.id" class="entry-card">
              <template v-if="editingEntryId === entry.id">
                <div class="field-grid">
                  <label>
                    <span>Type</span>
                    <select v-model="editForm.entryType">
                      <option value="film">Film</option>
                      <option value="episode">TV Episode</option>
                    </select>
                    <small v-if="editErrors.entryType" class="error">{{ editErrors.entryType }}</small>
                  </label>

                  <label>
                    <span>Title</span>
                    <input v-model="editForm.title" type="text" />
                    <small v-if="editErrors.title" class="error">{{ editErrors.title }}</small>
                  </label>

                  <label>
                    <span>Date Watched</span>
                    <input v-model="editForm.dateWatched" type="date" />
                    <small v-if="editErrors.dateWatched" class="error">{{ editErrors.dateWatched }}</small>
                  </label>

                  <label>
                    <span class="genre-label"
                      >Genres
                      <span v-for="genre in editForm.genres" :key="`edit-${genre}`" class="genre-chip">
                        {{ genre }}
                        <button type="button" class="chip-remove" @click="removeGenreFromForm(editForm, genre)">
                          x
                        </button>
                      </span>
                    </span>
                    <div class="inline-row">
                      <input
                        v-model="editGenreInput"
                        type="text"
                        placeholder="Type genre and press Enter"
                        @keydown.enter.prevent="addEditGenre"
                      />
                      <button class="ghost" type="button" @click="addEditGenre">
                        Add
                      </button>
                    </div>
                    <small v-if="editErrors.genres" class="error">{{ editErrors.genres }}</small>
                  </label>

                  <label>
                    <span>Rating</span>
                    <input v-model.number="editForm.rating" min="1" max="5" type="number" />
                    <small v-if="editErrors.rating" class="error">{{ editErrors.rating }}</small>
                  </label>

                  <label>
                    <span>Image URL</span>
                    <input v-model="editForm.imageUrl" type="text" />
                    <small v-if="editErrors.imageUrl" class="error">{{ editErrors.imageUrl }}</small>
                  </label>

                  <label v-if="editForm.entryType === 'episode'">
                    <span>Series</span>
                    <select v-model="editForm.seriesId">
                      <option value="">No series</option>
                      <option v-for="item in series" :key="item.id" :value="String(item.id)">
                        {{ item.title }}
                      </option>
                    </select>
                    <small v-if="editErrors.seriesId" class="error">{{ editErrors.seriesId }}</small>
                  </label>
                </div>

                <label class="stacked-field">
                  <span>Description</span>
                  <textarea v-model="editForm.description" rows="3" />
                  <small v-if="editErrors.description" class="error">{{ editErrors.description }}</small>
                </label>

                <div class="actions">
                  <button class="primary" type="button" @click="saveEdit(entry.id)">Update</button>
                  <button class="ghost" type="button" @click="cancelEdit">Cancel</button>
                </div>
              </template>

              <template v-else>
                <div class="media-preview" v-if="entry.imageUrl">
                  <img :src="entry.imageUrl" :alt="entry.title" />
                </div>
                <div v-else class="media-placeholder">No Image</div>

                <h3>{{ entry.title }}</h3>
                <p class="meta">
                  {{ entry.entryType === 'film' ? 'Film' : 'Episode' }}
                  <span v-if="entry.series"> | Series: {{ entry.series.title }}</span>
                </p>
                <p class="meta">
                  {{ new Date(entry.dateWatched).toLocaleDateString() }} | {{ entry.genres.join(', ') }} |
                  {{ entry.rating }}/5
                </p>
                <p class="description">{{ entry.description }}</p>

                <div class="actions">
                  <button class="ghost" type="button" @click="beginEdit(entry)">Edit</button>
                  <button class="danger" type="button" @click="removeEntry(entry.id)">Delete</button>
                </div>
              </template>
            </article>

            <p v-if="filteredEntries.length === 0" class="empty-state">No matching entries.</p>
          </div>

          <p v-if="loading" class="empty-state">Loading entries...</p>
        </section>
      </TabsContent>
    </TabsRoot>

    <p v-if="globalError" class="error global-error">{{ globalError }}</p>
  </main>
</template>
