const GALLERY_LANG = document.documentElement.lang === 'en' ? 'en' : 'uk';
const GALLERY_PREFIX = GALLERY_LANG === 'en' ? '/en' : '';

const GALLERY_LABELS = {
    uk: {
        all: 'Усі фото',
        showMore: 'Показати більше фото',
        showLess: 'Згорнути фото',
        of: 'з',
        loadError: 'Не вдалося завантажити фотографії галереї. Спробуйте оновити сторінку.',
        count(count) {
            const mod10 = count % 10;
            const mod100 = count % 100;
            if (mod100 >= 11 && mod100 <= 19) return `${count} фотографій`;
            if (mod10 === 1) return `${count} фотографія`;
            if (mod10 >= 2 && mod10 <= 4) return `${count} фотографії`;
            return `${count} фотографій`;
        }
    },
    en: {
        all: 'All photos',
        showMore: 'Show more photos',
        showLess: 'Show fewer photos',
        of: 'of',
        loadError: 'Gallery photos could not be loaded. Please refresh the page.',
        count(count) {
            return count === 1 ? '1 photo' : `${count} photos`;
        }
    }
}[GALLERY_LANG];

/* Lightbox with browsing inside the category (buttons, ←/→ keys, Esc) */
function initGalleryLightbox() {
    const lightbox = document.getElementById('lightbox');
    const lightboxImg = document.getElementById('lightbox-img');
    const lightboxCaption = document.getElementById('lightbox-caption');
    const lightboxClose = document.getElementById('lightbox-close');
    const lightboxPrev = document.getElementById('lightbox-prev-btn');
    const lightboxNext = document.getElementById('lightbox-next-btn');

    let items = [];
    let index = 0;

    const render = () => {
        const item = items[index];
        lightboxImg.src = item.full || item.preview;
        lightboxImg.alt = item.alt || item.title || '';
        lightboxCaption.textContent = items.length > 1
            ? `${item.title || ''} (${index + 1} ${GALLERY_LABELS.of} ${items.length})`
            : (item.title || '');
    };

    const step = (delta) => {
        if (items.length <= 1) return;
        index = (index + delta + items.length) % items.length;
        render();
    };

    const close = () => {
        lightbox.classList.remove('active');
        lightboxImg.removeAttribute('src');
        document.body.style.overflow = '';
    };

    lightboxClose.addEventListener('click', close);
    lightboxPrev.addEventListener('click', (event) => {
        event.stopPropagation();
        step(-1);
    });
    lightboxNext.addEventListener('click', (event) => {
        event.stopPropagation();
        step(1);
    });
    lightbox.addEventListener('click', (event) => {
        if (event.target === lightbox) close();
    });
    document.addEventListener('keydown', (event) => {
        if (!lightbox.classList.contains('active')) return;
        if (event.key === 'Escape') close();
        if (event.key === 'ArrowLeft') step(-1);
        if (event.key === 'ArrowRight') step(1);
    });

    return (categoryItems, startIndex) => {
        items = categoryItems;
        index = startIndex;
        lightboxPrev.hidden = items.length <= 1;
        lightboxNext.hidden = items.length <= 1;
        render();
        lightbox.classList.add('active');
        document.body.style.overflow = 'hidden';
    };
}

function createGallerySection(category, openLightbox) {
    const section = document.createElement('section');
    section.className = 'gallery-category-section';
    section.dataset.category = category.id;

    const heading = document.createElement('div');
    heading.className = 'category-heading';

    const title = document.createElement('h2');
    title.textContent = category.title;

    const count = document.createElement('span');
    count.className = 'category-count';
    count.textContent = GALLERY_LABELS.count((category.items || []).length);

    heading.append(title, count);

    const grid = document.createElement('div');
    grid.className = 'gallery-grid';

    const limit = category.initialVisible || 3;
    const cards = (category.items || []).map((item, index) => {
        const card = document.createElement('button');
        card.type = 'button';
        card.className = 'gallery-card';
        card.hidden = index >= limit;

        const img = document.createElement('img');
        img.src = item.preview;
        img.alt = item.alt || item.title || '';
        img.loading = 'lazy';

        const caption = document.createElement('span');
        caption.className = 'gallery-card-caption';
        caption.textContent = item.title;

        card.append(img, caption);
        card.addEventListener('click', () => openLightbox(category.items, index));
        grid.appendChild(card);
        return card;
    });

    section.append(heading, grid);

    if (cards.length > limit) {
        const toggleWrap = document.createElement('div');
        toggleWrap.className = 'toggle-container';

        const toggleBtn = document.createElement('button');
        toggleBtn.type = 'button';
        toggleBtn.className = 'btn-toggle-more';
        toggleBtn.textContent = GALLERY_LABELS.showMore;

        let expanded = false;
        toggleBtn.addEventListener('click', () => {
            expanded = !expanded;
            cards.forEach((card, index) => {
                if (index >= limit) card.hidden = !expanded;
            });
            toggleBtn.textContent = expanded ? GALLERY_LABELS.showLess : GALLERY_LABELS.showMore;
        });

        toggleWrap.appendChild(toggleBtn);
        section.appendChild(toggleWrap);
    }

    return section;
}

async function loadGallery() {
    const filters = document.getElementById('gallery-filters');
    const container = document.getElementById('gallery-sections-container');
    const openLightbox = initGalleryLightbox();

    try {
        const response = await fetch(`${GALLERY_PREFIX}/gallery.json`);

        if (!response.ok) {
            throw new Error(`gallery.json: ${response.status}`);
        }

        const data = await response.json();

        if (data.heading) document.getElementById('gallery-heading').textContent = data.heading;
        if (data.subheading) document.getElementById('gallery-subheading').textContent = data.subheading;

        filters.replaceChildren();
        container.replaceChildren();

        const categories = data.categories || [];
        const buttons = [{ id: 'all', title: GALLERY_LABELS.all }, ...categories].map((category, index) => {
            const button = document.createElement('button');
            button.type = 'button';
            button.className = index === 0 ? 'filter-btn active' : 'filter-btn';
            button.dataset.filter = category.id;
            button.textContent = category.title;
            filters.appendChild(button);
            return button;
        });

        const sections = categories.map(category => {
            const section = createGallerySection(category, openLightbox);
            container.appendChild(section);
            return section;
        });

        buttons.forEach(button => {
            button.addEventListener('click', () => {
                buttons.forEach(item => item.classList.toggle('active', item === button));
                const target = button.dataset.filter;
                sections.forEach(section => {
                    section.hidden = target !== 'all' && section.dataset.category !== target;
                });
            });
        });
    } catch (error) {
        console.error(error);
        container.textContent = GALLERY_LABELS.loadError;
    } finally {
        document.querySelector('main').removeAttribute('data-loading');
    }
}

document.addEventListener('DOMContentLoaded', loadGallery);
