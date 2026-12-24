const COFFEE_LANG = document.documentElement.lang === 'en' ? 'en' : 'uk';

const COFFEE_LABELS = {
    uk: {
        hours: 'Замовлення у адміністратора щодня',
        priceOnRequest: 'Ціна уточнюється',
        paid: 'Платна послуга',
        loadError: 'Інформація про напої тимчасово недоступна. Уточнюйте інформацію у адміністратора.'
    },
    en: {
        hours: 'Order at the reception daily',
        priceOnRequest: 'Price on request',
        paid: 'Paid service',
        loadError: 'Drink information is temporarily unavailable. Please ask at the reception.'
    }
}[COFFEE_LANG];

function hasCoffeePrice(value) {
    return value !== null && value !== undefined && value !== '' && Number.isFinite(Number(value));
}

function createCoffeeCard(item, currency) {
    const card = document.createElement('article');
    card.className = 'menu-card';

    const imageWrap = document.createElement('div');
    imageWrap.className = 'menu-card-image';

    const img = document.createElement('img');
    img.src = item.image;
    img.alt = item.name[COFFEE_LANG];
    img.loading = 'lazy';
    imageWrap.appendChild(img);

    const content = document.createElement('div');
    content.className = 'menu-card-content';

    const title = document.createElement('h3');
    title.textContent = item.name[COFFEE_LANG];

    const description = document.createElement('p');
    description.className = 'menu-card-description';
    description.textContent = item.description[COFFEE_LANG];

    const footer = document.createElement('div');
    footer.className = 'menu-card-footer';

    const price = document.createElement('span');
    price.className = 'menu-card-price';
    price.textContent = hasCoffeePrice(item.price)
        ? `${new Intl.NumberFormat(COFFEE_LANG === 'en' ? 'en-US' : 'uk-UA').format(Number(item.price))} ${currency}`
        : COFFEE_LABELS.priceOnRequest;

    const badge = document.createElement('span');
    badge.className = 'coffee-badge';
    badge.textContent = COFFEE_LABELS.paid;

    footer.append(price, badge);
    content.append(title, description, footer);
    card.append(imageWrap, content);

    return card;
}

async function loadCoffeeMenu() {
    const grid = document.getElementById('coffee-grid');
    const hours = document.getElementById('coffee-hours');

    if (!grid) return;

    try {
        const response = await fetch('/coffee.json');

        if (!response.ok) {
            throw new Error(`coffee.json: ${response.status}`);
        }

        const data = await response.json();
        const currency = (data.currency && data.currency[COFFEE_LANG]) || '';

        if (hours && data.hours) {
            hours.textContent = `${COFFEE_LABELS.hours}: ${data.hours}`;
        }

        grid.replaceChildren(...(data.items || []).map(item => createCoffeeCard(item, currency)));
    } catch (error) {
        console.error(error);
        grid.textContent = COFFEE_LABELS.loadError;
    }
}

document.addEventListener('DOMContentLoaded', loadCoffeeMenu);
