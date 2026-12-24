// Date and guest picker with room totals on the home page (UA and EN), no libraries.
// Rooms and prices come from rooms.json, so a price change there updates this block too.
// Only rooms that fit the chosen number of guests are listed. The total is price × nights;
// for 3–4 guests rooms with priceExtended use that price, the same as on the booking page. With empty
// or wrong dates the cards show the price per night. Each button opens the booking form with
// everything filled in: /booking?room=…&guests=…&checkin=yyyy-mm-dd&checkout=yyyy-mm-dd.
// Availability is not checked here. The price change warning (notice.json) is added by
// notice.js, which looks for the ids checkin-date, checkout-date and price-summary-container.
(() => {
    const isEnglish = document.documentElement.lang === 'en';
    const prefix = isEnglish ? '/en' : '';
    const labels = isEnglish ? {
        locale: 'en-US',
        currency: 'UAH',
        perNight: '/ night',
        book: 'Book now',
        bookRoom: name => `Book: ${name}`,
        pickDates: 'Choose check-in and check-out dates to see the total for your stay.',
        summary: nights => `Total for ${nights === 1 ? '1 night' : `${nights} nights`}, tourist tax not included. The reception will confirm availability.`,
        failure: 'Could not load the prices.',
        openForm: 'Open the booking form'
    } : {
        locale: 'uk-UA',
        currency: 'грн',
        perNight: '/ доба',
        book: 'Забронювати',
        bookRoom: name => `Забронювати: ${name}`,
        pickDates: 'Оберіть дати заїзду й виїзду, щоб побачити суму за весь період.',
        summary: nights => `Сума за ${nights} ${nightWord(nights)}, без туристичного збору. Наявність підтвердить адміністратор.`,
        failure: 'Не вдалося завантажити ціни.',
        openForm: 'Відкрити форму бронювання'
    };

    const checkin = document.getElementById('checkin-date');
    const checkout = document.getElementById('checkout-date');
    const guests = document.getElementById('guests-count');
    const summary = document.getElementById('price-summary-container');
    const list = document.getElementById('stay-rooms');
    if (!checkin || !checkout || !guests || !summary || !list) return;

    let rooms = [];

    function nightWord(count) {
        const mod10 = count % 10;
        const mod100 = count % 100;
        if (mod10 === 1 && mod100 !== 11) return 'добу';
        if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return 'доби';
        return 'діб';
    }

    function toIsoDate(date) {
        const month = String(date.getMonth() + 1).padStart(2, '0');
        return `${date.getFullYear()}-${month}-${String(date.getDate()).padStart(2, '0')}`;
    }

    function dayAfter(isoDate) {
        const date = new Date(`${isoDate}T00:00:00`);
        date.setDate(date.getDate() + 1);
        return toIsoDate(date);
    }

    function countNights() {
        if (!checkin.value || !checkout.value || checkin.value < checkin.min) return 0;
        const days = (new Date(`${checkout.value}T00:00:00`) - new Date(`${checkin.value}T00:00:00`)) / 86400000;
        return Math.max(0, Math.round(days));
    }

    function bookingUrl(roomId, nights) {
        const params = new URLSearchParams();
        if (roomId) params.set('room', roomId);
        params.set('guests', guests.value);
        if (nights) {
            params.set('checkin', checkin.value);
            params.set('checkout', checkout.value);
        }
        return `${prefix}/booking?${params}`;
    }

    function element(tag, className, text) {
        const node = document.createElement(tag);
        node.className = className;
        node.textContent = text;
        return node;
    }

    function maxGuests(room) {
        return Math.max(...(String(room.capacity).match(/\d+/g) || [1]).map(Number));
    }

    function nightPrice(room) {
        return Number(guests.value) >= 3 && Number(room.priceExtended) > 0 ? room.priceExtended : room.price;
    }

    function createCard(room, nights) {
        const card = element('li', 'stay-room', '');
        const amount = new Intl.NumberFormat(labels.locale).format(nightPrice(room) * (nights || 1));
        const price = element('p', 'stay-room-price', `${amount} ${labels.currency}`);
        if (!nights) price.append(element('span', '', ` ${labels.perNight}`));
        const link = element('a', 'room-book-button', labels.book);
        link.href = bookingUrl(room.id, nights);
        link.setAttribute('aria-label', labels.bookRoom(room.name));
        card.append(
            element('h3', 'stay-room-name', room.name),
            element('p', 'stay-room-capacity', room.capacity),
            price,
            link
        );
        return card;
    }

    function render() {
        const nights = countNights();
        summary.textContent = nights ? labels.summary(nights) : labels.pickDates;
        if (!rooms.length) return;
        const suitable = rooms.filter(room => maxGuests(room) >= Number(guests.value));
        list.replaceChildren(...suitable.map(room => createCard(room, nights)));
    }

    checkin.min = toIsoDate(new Date());
    checkin.value = checkin.min;
    checkout.min = dayAfter(checkin.value);
    checkout.value = checkout.min;

    checkin.addEventListener('change', () => {
        if (checkin.value) {
            checkout.min = dayAfter(checkin.value);
            if (checkout.value < checkout.min) checkout.value = checkout.min;
        }
        render();
    });
    [checkout, guests].forEach(field => field.addEventListener('change', render));
    render();

    fetch(`${prefix}/rooms.json`)
        .then(response => {
            if (!response.ok) throw new Error(`HTTP ${response.status}`);
            return response.json();
        })
        .then(data => {
            rooms = data.rooms.filter(room => room.visible !== false && Number(room.price) > 0);
            if (!rooms.length) throw new Error('No rooms with prices');
            render();
        })
        .catch(error => {
            console.error(error);
            const item = element('li', 'stay-error', `${labels.failure} `);
            const link = element('a', '', labels.openForm);
            link.href = bookingUrl('', 0);
            item.append(link);
            list.replaceChildren(item);
            summary.textContent = '';
        });
})();
