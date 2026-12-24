const BOOKING_ENDPOINT = 'https://newport-booking-api.kravchenkoruslan2005.workers.dev';
const BOOKING_MIN_FILL_SECONDS = 3;
const BOOKING_LANG = document.documentElement.lang === 'en' ? 'en' : 'uk';
const BOOKING_PREFIX = BOOKING_LANG === 'en' ? '/en' : '';

const BOOKING_LABELS = {
    uk: {
        currency: 'грн',
        priceOnRequest: 'Уточнюйте у адміністратора',
        success: 'Заявку успішно надіслано! Черговий адміністратор зв\'яжеться з вами для підтвердження.',
        tooFast: 'Будь ласка, перевірте правильність заповнення форми та спробуйте ще раз.',
        invalidDates: 'Дата виїзду має бути пізнішою за дату заїзду.',
        nameTooShort: 'Введіть щонайменше 2 символи.',
        failure: 'Не вдалося надіслати заявку онлайн. Будь ласка, зателефонуйте на рецепцію за номером +38 095 467 69 59.',
        sending: 'Надсилання...',
        submit: 'Надіслати заявку на бронювання',
        capacity: (max) => `Ця категорія розрахована максимум на ${max} ${max === 1 ? 'гостя' : 'гостей'}. Адміністратор запропонує відповідний варіант.`,
        nights(count) {
            const mod10 = count % 10;
            const mod100 = count % 100;
            if (mod10 === 1 && mod100 !== 11) return `${count} доба`;
            if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) return `${count} доби`;
            return `${count} діб`;
        }
    },
    en: {
        currency: 'UAH',
        priceOnRequest: 'Please ask the reception',
        success: 'Your request has been sent! The reception will contact you to confirm the booking.',
        tooFast: 'Please check the form and try again.',
        invalidDates: 'The check-out date must be later than the check-in date.',
        nameTooShort: 'Please enter at least 2 characters.',
        failure: 'The request could not be sent online. Please call the reception at +38 095 467 69 59.',
        sending: 'Sending...',
        submit: 'Send booking request',
        capacity: (max) => `This category accommodates up to ${max} ${max === 1 ? 'guest' : 'guests'}. The reception will suggest a suitable option.`,
        nights(count) {
            return count === 1 ? '1 night' : `${count} nights`;
        }
    }
}[BOOKING_LANG];

function toLocalDateString(date) {
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${date.getFullYear()}-${month}-${day}`;
}

function countNights(checkin, checkout) {
    const start = new Date(`${checkin}T00:00:00`);
    const end = new Date(`${checkout}T00:00:00`);
    return Math.round((end - start) / 86400000);
}

function parseMaxGuests(capacity) {
    const digits = String(capacity || '').match(/\d+/g);
    return digits ? Math.max(...digits.map(Number)) : null;
}

async function loadRoomPricing() {
    try {
        const response = await fetch(`${BOOKING_PREFIX}/rooms.json`);
        if (!response.ok) return {};
        const data = await response.json();
        return (data.rooms || []).reduce((map, room) => {
            if (room.id) {
                map[room.id] = {
                    price: Number(room.price) || null,
                    priceExtended: Number(room.priceExtended) || null,
                    maxGuests: parseMaxGuests(room.capacity)
                };
            }
            return map;
        }, {});
    } catch (error) {
        console.warn(error);
        return {};
    }
}

function setStatus(box, type, message) {
    box.className = type ? `form-status ${type}` : 'form-status';
    box.textContent = message || '';
}

// The home page (stay.js) opens this form as /booking?room=…&guests=…&checkin=yyyy-mm-dd&checkout=yyyy-mm-dd.
// Unknown rooms, wrong or past dates are ignored. Prices load last, so the form works without waiting for them.
document.addEventListener('DOMContentLoaded', async () => {
    const pageLoadedAt = Date.now();
    window.siteNoticeReady.then(() => document.querySelector('main').removeAttribute('data-loading'));
    const form = document.getElementById('booking-form');
    const statusBox = document.getElementById('form-status-box');
    const submitBtn = document.getElementById('submit-btn');
    const roomSelect = document.getElementById('room-select');
    const guestsSelect = document.getElementById('guests-count');
    const checkinInput = document.getElementById('checkin-date');
    const checkoutInput = document.getElementById('checkout-date');
    const honeypot = document.getElementById('user-website');
    const summary = document.getElementById('price-summary-container');
    const nightsEl = document.getElementById('calc-nights-count');
    const totalEl = document.getElementById('calc-total-price');
    const capacityNote = document.getElementById('capacity-note');
    const firstNameInput = document.getElementById('guest-first-name');
    const lastNameInput = document.getElementById('guest-last-name');

    function validateName(input) {
        input.setCustomValidity(input.value.trim().length < 2 ? BOOKING_LABELS.nameTooShort : '');
    }

    [firstNameInput, lastNameInput].forEach(input => {
        input.addEventListener('input', () => validateName(input));
    });

    const params = new URLSearchParams(window.location.search);
    const roomParam = params.get('room');
    if (roomParam && Array.from(roomSelect.options).some(option => option.value === roomParam)) {
        roomSelect.value = roomParam;
    }
    const guestsParam = params.get('guests');
    if (Array.from(guestsSelect.options).some(option => option.value === guestsParam)) {
        guestsSelect.value = guestsParam;
    }

    const today = toLocalDateString(new Date());
    checkinInput.min = today;
    checkoutInput.min = today;

    checkinInput.value = params.get('checkin') || '';
    checkoutInput.value = params.get('checkout') || '';
    if (checkinInput.value < today || !(countNights(checkinInput.value, checkoutInput.value) > 0)) {
        checkinInput.value = '';
        checkoutInput.value = '';
    }

    let pricing = {};

    function updateEstimate() {
        const room = pricing[roomSelect.value];
        const guests = Number.parseInt(guestsSelect.value, 10) || 1;

        if (room && room.maxGuests && guests > room.maxGuests) {
            capacityNote.textContent = BOOKING_LABELS.capacity(room.maxGuests);
            capacityNote.hidden = false;
        } else {
            capacityNote.hidden = true;
        }

        if (!checkinInput.value || !checkoutInput.value) {
            summary.classList.remove('visible');
            return;
        }

        const nights = countNights(checkinInput.value, checkoutInput.value);
        if (nights <= 0) {
            summary.classList.remove('visible');
            return;
        }

        nightsEl.textContent = BOOKING_LABELS.nights(nights);

        const nightly = room
            ? (guests >= 3 && room.priceExtended ? room.priceExtended : room.price)
            : null;

        totalEl.textContent = nightly
            ? `${new Intl.NumberFormat(BOOKING_LANG === 'en' ? 'en-US' : 'uk-UA').format(nightly * nights)} ${BOOKING_LABELS.currency}`
            : BOOKING_LABELS.priceOnRequest;

        summary.classList.add('visible');
    }

    checkinInput.addEventListener('change', () => {
        if (checkinInput.value) {
            const nextDay = new Date(`${checkinInput.value}T00:00:00`);
            nextDay.setDate(nextDay.getDate() + 1);
            checkoutInput.min = toLocalDateString(nextDay);
            if (checkoutInput.value && checkoutInput.value <= checkinInput.value) {
                checkoutInput.value = '';
            }
        }
        updateEstimate();
    });

    [checkoutInput, roomSelect, guestsSelect].forEach(element => {
        element.addEventListener('change', updateEstimate);
    });

    checkinInput.dispatchEvent(new Event('change'));

    form.addEventListener('submit', async (event) => {
        event.preventDefault();

        if (honeypot.value.trim() !== '') {
            setStatus(statusBox, 'success', BOOKING_LABELS.success);
            form.reset();
            updateEstimate();
            return;
        }

        validateName(firstNameInput);
        validateName(lastNameInput);
        if (!form.checkValidity()) {
            form.reportValidity();
            return;
        }

        if ((Date.now() - pageLoadedAt) / 1000 < BOOKING_MIN_FILL_SECONDS) {
            setStatus(statusBox, 'error', BOOKING_LABELS.tooFast);
            return;
        }

        if (countNights(checkinInput.value, checkoutInput.value) <= 0) {
            setStatus(statusBox, 'error', BOOKING_LABELS.invalidDates);
            checkoutInput.focus();
            return;
        }

        submitBtn.disabled = true;
        submitBtn.textContent = BOOKING_LABELS.sending;
        setStatus(statusBox, '', '');

        const lastName = lastNameInput.value.trim();
        const firstName = firstNameInput.value.trim();

        const payload = {
            name: `${lastName} ${firstName}`.trim(),
            phone: document.getElementById('guest-phone').value.trim(),
            checkin: checkinInput.value,
            checkout: checkoutInput.value,
            roomId: roomSelect.value,
            room: roomSelect.options[roomSelect.selectedIndex].text,
            guests: guestsSelect.value,
            wishes: document.getElementById('guest-wishes').value.trim(),
            estimate: summary.classList.contains('visible') ? totalEl.textContent : '',
            lang: BOOKING_LANG,
            fillTimeMs: Date.now() - pageLoadedAt,
            website: honeypot.value
        };

        try {
            const response = await fetch(BOOKING_ENDPOINT, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });

            const result = await response.json().catch(() => ({}));

            if (!response.ok || !result.ok) {
                throw new Error(result.error || `HTTP ${response.status}`);
            }

            setStatus(statusBox, 'success', BOOKING_LABELS.success);
            form.reset();
            updateEstimate();
        } catch (error) {
            console.error(error);
            setStatus(statusBox, 'error', BOOKING_LABELS.failure);
        } finally {
            submitBtn.disabled = false;
            submitBtn.textContent = BOOKING_LABELS.submit;
            statusBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
    });

    pricing = await loadRoomPricing();
    updateEstimate();
});
