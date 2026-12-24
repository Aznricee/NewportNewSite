const ROOMS_LANG = document.documentElement.lang === 'en' ? 'en' : 'uk';
const ROOMS_PREFIX = ROOMS_LANG === 'en' ? '/en' : '';

const ROOMS_LABELS = {
    uk: {
        loadError: 'Не вдалося завантажити інформацію про номери. Спробуйте оновити сторінку або зателефонуйте до готелю.',
        empty: 'Наразі категорії номерів не опубліковані.',
        showCommon: 'Показати перелік',
        hideCommon: 'Згорнути перелік',
        category: 'КАТЕГОРІЯ',
        inRoom: 'У номері:',
        details: 'Детальніше',
        book: 'Забронювати',
        priceOnRequest: 'Уточнюйте ціну',
        from: 'від',
        standardGuests: '1–2 гості',
        extendedGuests: '3–4 гості',
        photo: 'фото',
        prevPhoto: 'Попереднє фото',
        nextPhoto: 'Наступне фото',
        moreAbout: 'Детальніше про номер',
        currency: 'грн',
        period: 'доба',
        fallbackTitle: 'Номери'
    },
    en: {
        loadError: 'Room information could not be loaded. Please refresh the page or call the hotel.',
        empty: 'Room categories are not published yet.',
        showCommon: 'Show the list',
        hideCommon: 'Hide the list',
        category: 'CATEGORY',
        inRoom: 'In the room:',
        details: 'Details',
        book: 'Book now',
        priceOnRequest: 'Price on request',
        from: 'from',
        standardGuests: '1–2 guests',
        extendedGuests: '3–4 guests',
        photo: 'photo',
        prevPhoto: 'Previous photo',
        nextPhoto: 'Next photo',
        moreAbout: 'More about',
        currency: 'UAH',
        period: 'night',
        fallbackTitle: 'Rooms'
    }
}[ROOMS_LANG];

function formatRoomPrice(value, currency) {
    return `${new Intl.NumberFormat(document.documentElement.lang === 'en' ? 'en-US' : 'uk-UA').format(Number(value))} ${currency}`;
}

function hasPrice(value) {
    return value !== null && value !== undefined && value !== '' && Number.isFinite(Number(value));
}

function setText(id, value) {
    const element = document.getElementById(id);
    if (element) {
        element.textContent = value;
    }
}

function createPhotoBlock(room, images, detailsUrl) {
    const photoLink = document.createElement('a');
    photoLink.className = 'room-photo';
    photoLink.href = detailsUrl;
    photoLink.setAttribute('aria-label', `${ROOMS_LABELS.moreAbout} ${room.name || ''}`);

    const img = document.createElement('img');
    img.src = images[0] || '';
    img.alt = room.imageAlt || room.name || '';
    img.loading = 'lazy';
    photoLink.appendChild(img);

    if (images.length > 1) {
        let currentIndex = 0;

        const prevBtn = document.createElement('button');
        prevBtn.type = 'button';
        prevBtn.className = 'room-card-arrow room-card-prev';
        prevBtn.setAttribute('aria-label', ROOMS_LABELS.prevPhoto);
        prevBtn.textContent = '←';

        const nextBtn = document.createElement('button');
        nextBtn.type = 'button';
        nextBtn.className = 'room-card-arrow room-card-next';
        nextBtn.setAttribute('aria-label', ROOMS_LABELS.nextPhoto);
        nextBtn.textContent = '→';

        const counter = document.createElement('span');
        counter.className = 'room-photo-counter';
        counter.textContent = `1 / ${images.length}`;

        const switchImage = (step) => {
            currentIndex = (currentIndex + step + images.length) % images.length;
            img.src = images[currentIndex];
            img.alt = `${room.name} — ${ROOMS_LABELS.photo} ${currentIndex + 1}`;
            counter.textContent = `${currentIndex + 1} / ${images.length}`;
        };

        prevBtn.addEventListener('click', (event) => {
            event.preventDefault();
            event.stopPropagation();
            switchImage(-1);
        });

        nextBtn.addEventListener('click', (event) => {
            event.preventDefault();
            event.stopPropagation();
            switchImage(1);
        });

        photoLink.append(prevBtn, nextBtn, counter);
    }

    return photoLink;
}

function createPriceBlock(room, data) {
    const currency = data.currency || ROOMS_LABELS.currency;
    const fragment = document.createDocumentFragment();

    const price = document.createElement('div');
    price.className = 'room-price';

    const amount = document.createElement('strong');
    const period = document.createElement('span');
    period.textContent = ` / ${data.pricePeriod || ROOMS_LABELS.period}`;

    if (!hasPrice(room.price)) {
        amount.textContent = ROOMS_LABELS.priceOnRequest;
        price.append(amount);
        fragment.appendChild(price);
        return fragment;
    }

    const extended = hasPrice(room.priceExtended);
    amount.textContent = extended
        ? `${ROOMS_LABELS.from} ${formatRoomPrice(room.price, currency)}`
        : formatRoomPrice(room.price, currency);

    price.append(amount, period);
    fragment.appendChild(price);

    if (extended) {
        const variants = document.createElement('p');
        variants.className = 'room-price-variants';
        variants.textContent =
            `${ROOMS_LABELS.standardGuests}: ${formatRoomPrice(room.price, currency)} · ` +
            `${ROOMS_LABELS.extendedGuests}: ${formatRoomPrice(room.priceExtended, currency)}`;
        fragment.appendChild(variants);
    }

    return fragment;
}

// position is the place among the visible rooms, so hiding a category never leaves a gap in the numbers
function createRoomCard(room, data, position) {
    const article = document.createElement('article');
    article.className = 'room-card';

    const roomId = encodeURIComponent(room.id || '');
    const detailsUrl = `${ROOMS_PREFIX}/room-details?category=${roomId}`;
    const images = Array.isArray(room.gallery) && room.gallery.length > 0
        ? room.gallery
        : (room.image ? [room.image] : []);

    const info = document.createElement('div');
    info.className = 'room-info';

    const category = document.createElement('span');
    category.className = 'room-category';
    category.textContent = `${String(position).padStart(2, '0')} / ${ROOMS_LABELS.category}`;

    const title = document.createElement('h2');
    const titleLink = document.createElement('a');
    titleLink.href = detailsUrl;
    titleLink.textContent = room.name || '';
    titleLink.style.color = 'inherit';
    titleLink.style.textDecoration = 'none';
    title.appendChild(titleLink);

    const description = document.createElement('p');
    description.className = 'room-description content-text';
    description.textContent = room.description || '';

    const listTitle = document.createElement('p');
    listTitle.className = 'room-list-title';
    listTitle.textContent = ROOMS_LABELS.inRoom;

    const features = document.createElement('ul');
    features.className = 'room-features';
    (room.features || []).forEach(feature => {
        const item = document.createElement('li');
        item.textContent = feature;
        features.appendChild(item);
    });

    const actions = document.createElement('div');
    actions.className = 'room-actions';

    const details = document.createElement('a');
    details.className = 'room-details-button';
    details.href = detailsUrl;
    details.textContent = ROOMS_LABELS.details;

    const booking = document.createElement('a');
    booking.className = 'room-book-button';
    booking.href = `${ROOMS_PREFIX}/booking?room=${roomId}`;
    booking.textContent = ROOMS_LABELS.book;

    actions.append(details, booking);
    info.append(category, title, description, listTitle, features, createPriceBlock(room, data), actions);
    article.append(createPhotoBlock(room, images, detailsUrl), info);

    return article;
}

async function loadRoomsPage() {
    const list = document.getElementById('rooms-list');

    try {
        const response = await fetch(`${ROOMS_PREFIX}/rooms.json`);

        if (!response.ok) {
            throw new Error(`rooms.json: ${response.status}`);
        }

        const data = await response.json();
        await window.siteNoticeReady;

        setText('rooms-title', data.title || ROOMS_LABELS.fallbackTitle);
        setText('common-title', data.commonTitle || '');
        setText('common-description', data.commonDescription || '');
        setText('common-note', data.commonNote || '');
        setText('add-note', data.addNote || '');
        setText('rooms-bottom-note', data.bottomNote || '');
        setText('contacts-link', data.contactsLinkText || '');

        const commonFeatures = document.getElementById('common-features');
        commonFeatures.replaceChildren();
        (data.commonFeatures || []).forEach(feature => {
            const item = document.createElement('li');
            item.textContent = feature;
            commonFeatures.appendChild(item);
        });

        const visibleRooms = (data.rooms || []).filter(room => room.visible !== false);
        list.replaceChildren();

        if (visibleRooms.length === 0) {
            list.textContent = ROOMS_LABELS.empty;
            return;
        }

        visibleRooms.forEach((room, index) => list.appendChild(createRoomCard(room, data, index + 1)));
    } catch (error) {
        console.error(error);
        list.textContent = ROOMS_LABELS.loadError;
    } finally {
        document.querySelector('main').removeAttribute('data-loading');
    }
}

// On phones the shared amenities are folded so the first room is closer to the top.
// The button is hidden on wider screens, where the list is always visible (see style.css).
function setupCommonToggle() {
    const button = document.getElementById('common-toggle');
    button.addEventListener('click', () => {
        const open = button.closest('.rooms-common').classList.toggle('open');
        button.setAttribute('aria-expanded', String(open));
        button.textContent = open ? ROOMS_LABELS.hideCommon : ROOMS_LABELS.showCommon;
    });
}

document.addEventListener('DOMContentLoaded', () => {
    setupCommonToggle();
    loadRoomsPage();
});
