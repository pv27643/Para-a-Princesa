// ======================
// Carrossel de fotos + gestão (adicionar / remover / fixar) via Supabase Storage
// ======================
(function () {
    const STORAGE_KEY = 'lovePhotos:v1';
    const BUCKET = 'photos';

    // Fotos de origem, usadas como seed no modo local (sem Supabase configurado)
    const SEED_IMAGES = [
        'assets/images/IMG_2714.jpg',
        'assets/images/WhatsApp Image 2025-10-26 at 23.23.42.jpeg',
        'assets/images/WhatsApp Image 2025-10-26 at 23.23.43 (2).jpeg',
        'assets/images/WhatsApp Image 2025-10-26 at 23.23.43 (3).jpeg',
        'assets/images/WhatsApp Image 2025-10-26 at 23.23.43.jpeg',
        'assets/images/WhatsApp Image 2025-10-26 at 23.23.46 (1).jpeg',
        'assets/images/WhatsApp Image 2025-10-26 at 23.23.46 (2).jpeg',
        'assets/images/WhatsApp Image 2025-10-26 at 23.23.46 (3).jpeg',
        'assets/images/WhatsApp Image 2025-10-26 at 23.23.46.jpeg'
    ];

    function fileToDataUrl(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(reader.result);
            reader.onerror = reject;
            reader.readAsDataURL(file);
        });
    }

    // --- Armazenamento local (fallback sem Supabase; fotos ficam só neste browser) ---
    const LocalPhotoStorage = {
        _onChange: null,
        async loadAll() {
            let list;
            try {
                const raw = localStorage.getItem(STORAGE_KEY);
                list = raw ? JSON.parse(raw) : null;
            } catch (_) {
                list = null;
            }
            if (!list) {
                list = SEED_IMAGES.map((url, i) => ({ id: 'seed-' + i, url, pinned: i === 0 }));
                await this._save(list);
            }
            return list.slice().sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0));
        },
        async _save(list) {
            try { localStorage.setItem(STORAGE_KEY, JSON.stringify(list)); } catch (_) {}
        },
        async upload(file) {
            const dataUrl = await fileToDataUrl(file);
            const list = await this.loadAll();
            list.push({ id: 'local-' + Date.now(), url: dataUrl, pinned: false });
            await this._save(list);
            if (this._onChange) this._onChange();
        },
        async remove(id) {
            const list = await this.loadAll();
            await this._save(list.filter((p) => p.id !== id));
            if (this._onChange) this._onChange();
        },
        async setPinned(id, pin) {
            const list = await this.loadAll();
            list.forEach((p) => {
                if (p.id === id) p.pinned = pin;
                else if (pin) p.pinned = false;
            });
            await this._save(list);
            if (this._onChange) this._onChange();
        },
        subscribe(onChange) {
            this._onChange = onChange;
            window.addEventListener('storage', (e) => {
                if (e.key === STORAGE_KEY) onChange();
            });
        }
    };

    // --- Armazenamento Supabase (fotos partilhadas entre os dois telemóveis) ---
    const SupabasePhotoStorage = {
        async loadAll() {
            const { data, error } = await window.supabaseClient
                .from('photos')
                .select('id, storage_path, pinned')
                .order('pinned', { ascending: false })
                .order('created_at', { ascending: false });
            if (error) {
                console.warn('Não consegui carregar as fotos:', error.message);
                return [];
            }
            return (data || []).map((row) => ({
                id: row.id,
                pinned: row.pinned,
                storage_path: row.storage_path,
                url: window.supabaseClient.storage.from(BUCKET).getPublicUrl(row.storage_path).data.publicUrl
            }));
        },
        async upload(file, uploadedBy) {
            const cleanName = file.name.replace(/[^a-zA-Z0-9.\-_]/g, '_');
            const path = `${Date.now()}-${cleanName}`;
            const { error: uploadError } = await window.supabaseClient.storage
                .from(BUCKET)
                .upload(path, file);
            if (uploadError) {
                console.warn('Não consegui enviar a foto:', uploadError.message);
                return;
            }
            const { error: insertError } = await window.supabaseClient.from('photos').insert({
                storage_path: path,
                uploaded_by: uploadedBy,
                pinned: false
            });
            if (insertError) console.warn('Não consegui guardar a foto:', insertError.message);
        },
        async remove(id, storagePath) {
            await window.supabaseClient.storage.from(BUCKET).remove([storagePath]);
            const { error } = await window.supabaseClient.from('photos').delete().eq('id', id);
            if (error) console.warn('Não consegui remover a foto:', error.message);
        },
        async setPinned(id, pin) {
            if (pin) {
                await window.supabaseClient.from('photos').update({ pinned: false }).eq('pinned', true);
            }
            const { error } = await window.supabaseClient.from('photos').update({ pinned: pin }).eq('id', id);
            if (error) console.warn('Não consegui ' + (pin ? 'fixar' : 'desafixar') + ' a foto:', error.message);
        },
        subscribe(onChange) {
            window.supabaseClient
                .channel('photos_changes')
                .on('postgres_changes', { event: '*', schema: 'public', table: 'photos' }, onChange)
                .subscribe();
        }
    };

    function getPhotoStorage() {
        return (window.isSupabaseConfigured && window.isSupabaseConfigured())
            ? SupabasePhotoStorage
            : LocalPhotoStorage;
    }

    // Usado pelo board.js quando se guarda um desenho: entra na galeria de fotos.
    window.saveCanvasAsPhoto = async function (blob) {
        const PhotoStorage = getPhotoStorage();
        const author = (window.getCurrentUser && window.getCurrentUser()) || null;
        const file = new File([blob], `quadro-${Date.now()}.png`, { type: 'image/png' });
        await PhotoStorage.upload(file, author);
        await refresh(PhotoStorage);
    };

    let photos = [];
    let currentIndex = 0;
    let rotateInterval = null;
    let paradaNaPreferida = false;

    function currentPhoto() {
        return photos[currentIndex] || null;
    }

    function renderCarousel() {
        const carousel = document.getElementById('dynamic-carousel');
        if (!carousel) return;
        carousel.innerHTML = '';
        photos.forEach((photo, idx) => {
            const img = document.createElement('img');
            img.src = photo.url;
            img.alt = `Momentos felizes ${idx + 1}`;
            img.className = 'center-image carousel-image' + (photo.id === 'preferida' ? ' preferida' : '') + (idx === currentIndex ? ' active' : '');
            img.loading = idx === 0 ? 'eager' : 'lazy';
            img.decoding = 'async';
            carousel.appendChild(img);
        });
    }

    function showIndex(idx) {
        if (photos.length === 0) return;
        currentIndex = (idx + photos.length) % photos.length;
        document.querySelectorAll('.carousel-image').forEach((img, i) => {
            img.classList.toggle('active', i === currentIndex);
        });
    }

    // Se houver uma foto fixada, o carrossel fica parado nela (não roda).
    function startRotation() {
        clearInterval(rotateInterval);
        const pinnedIndex = photos.findIndex((p) => p.pinned);
        const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (paradaNaPreferida || pinnedIndex !== -1 || prefersReduced || photos.length < 2) return;
        rotateInterval = setInterval(() => showIndex(currentIndex + 1), 3000);
        document.addEventListener('visibilitychange', () => {
            if (document.hidden) {
                clearInterval(rotateInterval);
            } else if (!rotateInterval && photos.findIndex((p) => p.pinned) === -1) {
                rotateInterval = setInterval(() => showIndex(currentIndex + 1), 3000);
            }
        });
    }

    async function refresh(PhotoStorage) {
        photos = await PhotoStorage.loadAll();
        // Site do primeiro ano: a fotografia preferida dela abre o carrossel.
        // No dia 26 fica ela à frente; depois manda a que estiver fixada na galeria.
        const agora = new Date();
        const eAno = document.documentElement.classList.contains('um-ano');
        const doDia = eAno && agora <= new Date(2026, 11, 26, 23, 59, 59);
        if (eAno) {
            photos.unshift({ id: 'preferida', url: 'assets/images/natal-2025.jpg', pinned: false });
        }
        paradaNaPreferida = doDia;
        const pinnedIndex = doDia ? 0 : photos.findIndex((p) => p.pinned);
        currentIndex = pinnedIndex !== -1 ? pinnedIndex : (currentIndex < photos.length ? currentIndex : 0);
        renderCarousel();
        startRotation();
    }

    // --- Galeria (modal aberto ao premir 3s numa foto) ---
    function renderGallery(PhotoStorage) {
        const grid = document.getElementById('photo-gallery-grid');
        if (!grid) return;
        grid.innerHTML = '';

        if (photos.length === 0) {
            const empty = document.createElement('p');
            empty.className = 'photo-gallery-empty';
            empty.textContent = 'Ainda não há fotos.';
            grid.appendChild(empty);
        }

        photos.filter((p) => p.id !== 'preferida').forEach((photo) => {
            const item = document.createElement('div');
            item.className = 'photo-gallery-item' + (photo.pinned ? ' is-pinned' : '');

            const img = document.createElement('img');
            img.src = photo.url;
            img.alt = 'Foto';
            img.addEventListener('click', () => {
                const idx = photos.findIndex((p) => p.id === photo.id);
                if (idx !== -1) showIndex(idx);
                closeGallery();
            });
            item.appendChild(img);

            const actions = document.createElement('div');
            actions.className = 'photo-gallery-actions';

            const pinBtn = document.createElement('button');
            pinBtn.type = 'button';
            pinBtn.className = 'pin-btn' + (photo.pinned ? ' active' : '');
            pinBtn.title = photo.pinned ? 'Desafixar' : 'Fixar';
            pinBtn.textContent = photo.pinned ? '📌' : '📍';
            pinBtn.addEventListener('click', async (e) => {
                e.stopPropagation();
                await PhotoStorage.setPinned(photo.id, !photo.pinned);
                await refresh(PhotoStorage);
                renderGallery(PhotoStorage);
            });
            actions.appendChild(pinBtn);

            const removeBtn = document.createElement('button');
            removeBtn.type = 'button';
            removeBtn.title = 'Remover';
            removeBtn.textContent = '🗑️';
            removeBtn.addEventListener('click', async (e) => {
                e.stopPropagation();
                if (!confirm('Remover esta foto? Esta ação não pode ser desfeita.')) return;
                await PhotoStorage.remove(photo.id, photo.storage_path);
                await refresh(PhotoStorage);
                renderGallery(PhotoStorage);
            });
            actions.appendChild(removeBtn);

            item.appendChild(actions);
            grid.appendChild(item);
        });

        const addTile = document.createElement('button');
        addTile.type = 'button';
        addTile.className = 'photo-gallery-add';
        addTile.setAttribute('aria-label', 'Adicionar foto');
        addTile.textContent = '➕';
        addTile.addEventListener('click', () => {
            const fileInput = document.getElementById('photo-file-input');
            if (fileInput) fileInput.click();
        });
        grid.appendChild(addTile);
    }

    // Ao soltar o dedo depois de 3s, o telemóvel gera um "click" fantasma
    // no mesmo sítio do ecrã — como a galeria acabou de abrir exatamente
    // aí, esse clique cairia no overlay e fechava-a logo a seguir. Este
    // temporizador ignora esse clique fantasma logo após abrir.
    let galleryOpenedAt = 0;

    function openGallery(PhotoStorage) {
        const modal = document.getElementById('photo-gallery-modal');
        if (!modal) return;
        renderGallery(PhotoStorage);
        modal.classList.remove('hidden');
        modal.setAttribute('aria-hidden', 'false');
        galleryOpenedAt = Date.now();
    }

    function closeGallery() {
        if (Date.now() - galleryOpenedAt < 500) return;
        const modal = document.getElementById('photo-gallery-modal');
        if (!modal) return;
        modal.classList.add('hidden');
        modal.setAttribute('aria-hidden', 'true');
    }

    document.addEventListener('DOMContentLoaded', () => {
        const carousel = document.getElementById('dynamic-carousel');
        if (!carousel) return;

        const PhotoStorage = getPhotoStorage();
        const hintEl = document.getElementById('photo-sync-hint');
        if (hintEl && !(window.isSupabaseConfigured && window.isSupabaseConfigured())) {
            hintEl.textContent = '💡 Ainda sem Supabase configurado: as fotos adicionadas só ficam neste telemóvel/navegador.';
        }

        document.addEventListener('keydown', (e) => {
            if (e.key === 'ArrowRight') showIndex(currentIndex + 1);
            if (e.key === 'ArrowLeft') showIndex(currentIndex - 1);
        });

        // Premir 3 segundos na foto -> abre a galeria.
        // Usa uma camada própria (não o <img>) para o telemóvel não mostrar
        // o menu nativo de "guardar imagem" a meio do gesto.
        const pressTarget = document.getElementById('carousel-press-target');
        const LONG_PRESS_MS = 3000;
        let pressTimer = null;
        let activePointerId = null;
        function startPress(e) {
            if (activePointerId !== null) return; // já há uma pressão em curso
            activePointerId = e.pointerId;
            clearTimeout(pressTimer);
            pressTarget.classList.add('pressing');
            // Prende o ponteiro a este elemento: sem isto, um pequeno tremor
            // do dedo pode fazer o browser "perder" o alvo do toque e
            // disparar pointerleave/pointercancel antes dos 3 segundos.
            try { pressTarget.setPointerCapture(e.pointerId); } catch (_) {}
            pressTimer = setTimeout(() => {
                pressTarget.classList.remove('pressing');
                activePointerId = null;
                openGallery(PhotoStorage);
            }, LONG_PRESS_MS);
        }
        function cancelPress(e) {
            // Ignora eventos de outros ponteiros (ex: um "mouse" residual do
            // browser durante um toque) — só o ponteiro que iniciou o
            // premir é que pode cancelá-lo.
            if (e.pointerId !== activePointerId) return;
            clearTimeout(pressTimer);
            pressTarget.classList.remove('pressing');
            activePointerId = null;
        }
        if (pressTarget) {
            pressTarget.addEventListener('pointerdown', startPress);
            pressTarget.addEventListener('pointerup', cancelPress);
            pressTarget.addEventListener('pointercancel', cancelPress);
            pressTarget.addEventListener('pointerleave', cancelPress);
            pressTarget.addEventListener('contextmenu', (e) => e.preventDefault());
        }

        const openBtn = document.getElementById('open-gallery-btn');
        if (openBtn) openBtn.addEventListener('click', () => openGallery(PhotoStorage));

        const closeBtn = document.getElementById('close-photo-gallery-btn');
        const overlay = document.querySelector('.photo-gallery-overlay');
        if (closeBtn) closeBtn.addEventListener('click', closeGallery);
        if (overlay) overlay.addEventListener('click', closeGallery);

        const fileInput = document.getElementById('photo-file-input');
        if (fileInput) {
            fileInput.addEventListener('change', async () => {
                const file = fileInput.files && fileInput.files[0];
                fileInput.value = '';
                if (!file) return;
                const author = (window.getCurrentUser && window.getCurrentUser()) || null;
                await PhotoStorage.upload(file, author);
                await refresh(PhotoStorage);
                renderGallery(PhotoStorage);
            });
        }

        PhotoStorage.subscribe(() => refresh(PhotoStorage));
        refresh(PhotoStorage);
    });
})();
