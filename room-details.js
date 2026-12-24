const DETAILS_LANG = document.documentElement.lang === 'en' ? 'en' : 'uk';
const DETAILS_PREFIX = DETAILS_LANG === 'en' ? '/en' : '';

const DETAILS_CONFIG = {
    dataUrl: `${DETAILS_PREFIX}/rooms.json`,
    bookingPath: `${DETAILS_PREFIX}/booking`,
    siteUrl: 'https://newporthotel.dp.ua',
    roomsPath: `${DETAILS_PREFIX}/rooms`,
    locale: DETAILS_LANG === 'en' ? 'en-US' : 'uk-UA',
    labels: {
        uk: {
            titleSuffix: 'номер у готелі Newport у Дніпрі',
            categoryBadge: 'КАТЕГОРІЯ НОМЕРА',
            defaultCapacity: 'до 2 гостей',
            areaUnknown: 'Уточнюйте',
            areaUnit: 'м²',
            defaultBed: 'Комфортне спальне місце',
            priceOnRequest: 'Уточнюйте ціну',
            from: 'від',
            standardGuests: '1–2 гості',
            extendedGuests: '3–4 гості',
            photo: 'фото',
            of: 'з',
            home: 'Головна',
            rooms: 'Номери',
            hotelName: 'Newport Hotel',
            currency: 'грн'
        },
        en: {
            titleSuffix: 'Newport Hotel in Dnipro',
            categoryBadge: 'ROOM CATEGORY',
            defaultCapacity: 'up to 2 guests',
            areaUnknown: 'On request',
            areaUnit: 'm²',
            defaultBed: 'Comfortable bed',
            priceOnRequest: 'Price on request',
            from: 'from',
            standardGuests: '1–2 guests',
            extendedGuests: '3–4 guests',
            photo: 'photo',
            of: 'of',
            home: 'Home',
            rooms: 'Rooms',
            hotelName: 'Newport Hotel',
            currency: 'UAH'
        }
    }[DETAILS_LANG]
};

document.addEventListener('DOMContentLoaded', async () => {
    const labels = DETAILS_CONFIG.labels;
    const loadingEl = document.getElementById('details-loading');
    const errorEl = document.getElementById('details-error');
    const contentEl = document.getElementById('details-content');

    const lightbox = document.getElementById('lightbox');
    const lightboxImg = document.getElementById('lightbox-img');
    const lightboxCaption = document.getElementById('lightbox-caption');
    const lightboxClose = document.getElementById('lightbox-close');
    const lightboxPrev = document.getElementById('lightbox-prev-btn');
    const lightboxNext = document.getElementById('lightbox-next-btn');

    let lbImages = [];
    let lbIndex = 0;
    let lbTitle = '';

    const hasPrice = (value) => value !== null && value !== undefined && value !== '' && Number.isFinite(Number(value));
    const formatPrice = (value, currency) => `${new Intl.NumberFormat(DETAILS_CONFIG.locale).format(Number(value))} ${currency}`;

    function showError() {
        loadingEl.style.display = 'none';
        contentEl.style.display = 'none';
        errorEl.style.display = 'block';
        // Missing or unknown ?category= has no room to show: keep it out of the index.
        const robots = document.head.querySelector('meta[name="robots"]');
        if (robots) robots.setAttribute('content', 'noindex, follow');
    }

    function updateLightboxView() {
        lightboxImg.src = lbImages[lbIndex] || '';
        lightboxImg.alt = lbTitle;
        lightboxCaption.textContent = lbImages.length > 1
            ? `${lbTitle} (${lbIndex + 1} ${labels.of} ${lbImages.length})`
            : lbTitle;
    }

    function openLightbox(images, startIndex, title) {
        lbImages = images;
        lbIndex = startIndex;
        lbTitle = title || '';
        updateLightboxView();

        const showArrows = lbImages.length > 1 ? 'flex' : 'none';
        lightboxPrev.style.display = showArrows;
        lightboxNext.style.display = showArrows;

        lightbox.classList.add('active');
        document.body.style.overflow = 'hidden';
    }

    function stepLightbox(step) {
        if (lbImages.length <= 1) return;
        lbIndex = (lbIndex + step + lbImages.length) % lbImages.length;
        updateLightboxView();
    }

    function closeLightbox() {
        lightbox.classList.remove('active');
        lightboxImg.removeAttribute('src');
        document.body.style.overflow = '';
    }

    function setupGallery(room) {
        const mainImg = document.getElementById('main-view-image');
        const thumbsContainer = document.getElementById('gallery-thumbs');
        const prevBtn = document.getElementById('details-prev-btn');
        const nextBtn = document.getElementById('details-next-btn');
        const images = Array.isArray(room.gallery) && room.gallery.length > 0 ? room.gallery : [room.image];
        let currentIndex = 0;

        thumbsContainer.replaceChildren();

        function updateMainView(index) {
            currentIndex = (index + images.length) % images.length;
            mainImg.src = images[currentIndex] || '';
            mainImg.alt = `${room.name} — ${labels.photo} ${currentIndex + 1}`;
            thumbsContainer.querySelectorAll('.details-thumb-btn').forEach((button, idx) => {
                button.classList.toggle('active', idx === currentIndex);
            });
        }

        images.forEach((src, index) => {
            const thumbBtn = document.createElement('button');
            thumbBtn.type = 'button';
            thumbBtn.className = 'details-thumb-btn';

            const thumbImg = document.createElement('img');
            thumbImg.src = src;
            thumbImg.alt = `${room.name} — ${labels.photo} ${index + 1}`;
            thumbImg.loading = 'lazy';

            thumbBtn.appendChild(thumbImg);
            thumbBtn.addEventListener('click', () => updateMainView(index));
            thumbsContainer.appendChild(thumbBtn);
        });

        if (images.length <= 1) {
            prevBtn.style.display = 'none';
            nextBtn.style.display = 'none';
        } else {
            prevBtn.addEventListener('click', (event) => {
                event.stopPropagation();
                updateMainView(currentIndex - 1);
            });
            nextBtn.addEventListener('click', (event) => {
                event.stopPropagation();
                updateMainView(currentIndex + 1);
            });
        }

        mainImg.addEventListener('click', () => openLightbox(images, currentIndex, room.name));
        updateMainView(0);
    }

    function renderPrices(room, currency) {
        const specPrice = document.getElementById('spec-price');
        const sidebarPrice = document.getElementById('sidebar-price-val');
        const barPrice = document.getElementById('bar-price-val');
        const variantsEl = document.getElementById('spec-price-variants');
        const sidebarVariantsEl = document.getElementById('sidebar-price-variants');

        if (!hasPrice(room.price)) {
            specPrice.textContent = labels.priceOnRequest;
            sidebarPrice.textContent = labels.priceOnRequest;
            barPrice.textContent = labels.priceOnRequest;
            barPrice.parentElement.querySelector('span').hidden = true;
            return;
        }

        const extended = hasPrice(room.priceExtended);
        const mainText = extended
            ? `${labels.from} ${formatPrice(room.price, currency)}`
            : formatPrice(room.price, currency);

        specPrice.textContent = mainText;
        sidebarPrice.textContent = mainText;
        barPrice.textContent = mainText;

        if (extended) {
            const variantsText =
                `${labels.standardGuests}: ${formatPrice(room.price, currency)} · ` +
                `${labels.extendedGuests}: ${formatPrice(room.priceExtended, currency)}`;
            variantsEl.textContent = variantsText;
            sidebarVariantsEl.textContent = variantsText;
            variantsEl.hidden = false;
            sidebarVariantsEl.hidden = false;
        }
    }

    function updateSeoLinks(room) {
        const query = `?category=${encodeURIComponent(room.id)}`;
        const ukUrl = `${DETAILS_CONFIG.siteUrl}/room-details${query}`;
        const enUrl = `${DETAILS_CONFIG.siteUrl}/en/room-details${query}`;
        // The HTML has no static canonical/hreflang/og:url on purpose: a static
        // /room-details canonical would conflict with the per-room URLs in the
        // sitemap. They are created here once the room is known.
        const tags = [
            ['link', { rel: 'canonical' }, 'href', DETAILS_LANG === 'en' ? enUrl : ukUrl],
            ['link', { rel: 'alternate', hreflang: 'uk' }, 'href', ukUrl],
            ['link', { rel: 'alternate', hreflang: 'en' }, 'href', enUrl],
            ['link', { rel: 'alternate', hreflang: 'x-default' }, 'href', ukUrl],
            ['meta', { property: 'og:url' }, 'content', DETAILS_LANG === 'en' ? enUrl : ukUrl]
        ];

        tags.forEach(([tagName, attrs, valueAttr, value]) => {
            const selector = tagName + Object.entries(attrs).map(([k, v]) => `[${k}="${v}"]`).join('');
            let element = document.head.querySelector(selector);
            if (!element) {
                element = document.createElement(tagName);
                Object.entries(attrs).forEach(([k, v]) => element.setAttribute(k, v));
                document.head.appendChild(element);
            }
            element.setAttribute(valueAttr, value);
        });

        const ogImage = document.head.querySelector('meta[property="og:image"]');
        const firstImage = (room.gallery && room.gallery[0]) || room.image;
        if (ogImage && firstImage) {
            ogImage.setAttribute('content', `${DETAILS_CONFIG.siteUrl}${firstImage}`);
        }
    }

    function injectRoomSchema(room) {
        const pageUrl = `${DETAILS_CONFIG.siteUrl}${window.location.pathname}?category=${encodeURIComponent(room.id)}`;
        const offers = [{
            '@type': 'Offer',
            'price': room.price,
            'priceCurrency': 'UAH',
            'availability': 'https://schema.org/InStock',
            'url': `${DETAILS_CONFIG.siteUrl}${DETAILS_CONFIG.bookingPath}?room=${encodeURIComponent(room.id)}`
        }];

        if (hasPrice(room.priceExtended)) {
            offers.push({ ...offers[0], 'price': room.priceExtended, 'name': labels.extendedGuests });
            offers[0].name = labels.standardGuests;
        }

        const schema = {
            '@context': 'https://schema.org',
            '@graph': [
                {
                    '@type': 'BreadcrumbList',
                    'itemListElement': [
                        { '@type': 'ListItem', 'position': 1, 'name': labels.home, 'item': `${DETAILS_CONFIG.siteUrl}${DETAILS_CONFIG.roomsPath.replace(/rooms$/, '')}` },
                        { '@type': 'ListItem', 'position': 2, 'name': labels.rooms, 'item': `${DETAILS_CONFIG.siteUrl}${DETAILS_CONFIG.roomsPath}` },
                        { '@type': 'ListItem', 'position': 3, 'name': room.name, 'item': pageUrl }
                    ]
                },
                {
                    '@type': 'HotelRoom',
                    '@id': `${pageUrl}#room`,
                    'name': room.name,
                    'description': room.fullDescription || room.description,
                    'bed': room.bedType,
                    'occupancy': { '@type': 'QuantitativeValue', 'maxValue': parseInt(String(room.capacity).replace(/\D+/g, ''), 10) || 2 },
                    ...(room.area ? { 'floorSize': { '@type': 'QuantitativeValue', 'value': Number(room.area), 'unitCode': 'MTK' } } : {}),
                    'containedInPlace': { '@type': 'Hotel', '@id': `${DETAILS_CONFIG.siteUrl}/#hotel`, 'name': labels.hotelName },
                    'offers': offers
                }
            ]
        };

        const existing = document.getElementById('room-schema-jsonld');
        if (existing) existing.remove();

        const script = document.createElement('script');
        script.type = 'application/ld+json';
        script.id = 'room-schema-jsonld';
        script.textContent = JSON.stringify(schema);
        document.head.appendChild(script);
    }

    // The bar at the bottom of the phone screen is visible while the booking card is still below the screen
    function setupBookingBar() {
        const bar = document.getElementById('mobile-booking-bar');
        new IntersectionObserver(([entry]) => {
            bar.classList.toggle('visible', !entry.isIntersecting && entry.boundingClientRect.top > 0);
        }).observe(document.querySelector('.details-booking-card'));
    }

    function renderRoomDetails(room, data, position) {
        const currency = data.currency || labels.currency;

        document.title = `${room.name} — ${labels.titleSuffix}`;
        updateSeoLinks(room);
        document.getElementById('room-category-badge').textContent =
            `${String(position).padStart(2, '0')} / ${labels.categoryBadge}`;
        document.getElementById('room-title').textContent = room.name || '';
        document.getElementById('room-short-desc').textContent = room.description || '';
        document.getElementById('room-full-description').textContent = room.fullDescription || room.description || '';
        document.getElementById('spec-capacity').textContent = room.capacity || labels.defaultCapacity;
        document.getElementById('spec-area').textContent = room.area ? `${room.area} ${labels.areaUnit}` : labels.areaUnknown;
        document.getElementById('spec-bed').textContent = room.bedType || labels.defaultBed;
        ['book-room-btn', 'bar-book-btn'].forEach(id => {
            document.getElementById(id).href = `${DETAILS_CONFIG.bookingPath}?room=${encodeURIComponent(room.id)}`;
        });

        renderPrices(room, currency);

        const amenitiesList = document.getElementById('room-amenities');
        const amenities = Array.isArray(room.amenities) && room.amenities.length > 0
            ? room.amenities
            : [...(data.commonFeatures || []), ...(room.features || [])];

        amenitiesList.replaceChildren();
        amenities.forEach(feature => {
            const item = document.createElement('li');
            item.textContent = feature;
            amenitiesList.appendChild(item);
        });

        setupGallery(room);
        injectRoomSchema(room);
    }

    lightboxClose.addEventListener('click', closeLightbox);
    lightboxPrev.addEventListener('click', (event) => {
        event.stopPropagation();
        stepLightbox(-1);
    });
    lightboxNext.addEventListener('click', (event) => {
        event.stopPropagation();
        stepLightbox(1);
    });
    lightbox.addEventListener('click', (event) => {
        if (event.target === lightbox) closeLightbox();
    });
    document.addEventListener('keydown', (event) => {
        if (!lightbox.classList.contains('active')) return;
        if (event.key === 'Escape') closeLightbox();
        if (event.key === 'ArrowLeft') stepLightbox(-1);
        if (event.key === 'ArrowRight') stepLightbox(1);
    });

    const categoryId = new URLSearchParams(window.location.search).get('category');

    if (!categoryId) {
        document.querySelector('main').removeAttribute('data-loading');
        showError();
        return;
    }

    try {
        const response = await fetch(DETAILS_CONFIG.dataUrl);

        if (!response.ok) {
            throw new Error(`rooms.json: ${response.status}`);
        }

        const data = await response.json();
        const visibleRooms = (data.rooms || []).filter(item => item.visible !== false);
        const room = visibleRooms.find(item => item.id === categoryId);

        if (!room) {
            showError();
            return;
        }

        renderRoomDetails(room, data, visibleRooms.indexOf(room) + 1);
        loadingEl.style.display = 'none';
        contentEl.style.display = 'block';
        setupBookingBar();
    } catch (error) {
        console.error(error);
        showError();
    } finally {
        document.querySelector('main').removeAttribute('data-loading');
    }
});
