const SITE_CONTACTS = {
    email: 'newport.dnk@gmail.com',
    phones: [
        { display: '+38 095 467 69 59', tel: '+380954676959' },
        { display: '+38 098 467 69 59', tel: '+380984676959' }
    ],
    telegram: 'https://t.me/newporthotel',
    viber: 'viber://chat?number=%2B380984676959',
    // Other hotels in the footer. url: null shows the name as "coming soon" without a link.
    sisterHotels: [
        { name: 'Sleeport', url: 'https://sleeport.dp.ua/' },
        { name: 'Hiport apart', url: null }
    ],
    developer: {
        name: { uk: 'Кравченко Руслан', en: 'Kravchenko Ruslan' },
        url: 'https://aznricee.github.io/'
    },
    mapQuery: 'https://www.google.com/maps?q=%D0%94%D0%BD%D1%96%D0%BF%D1%80%D0%BE,+%D0%B2%D1%83%D0%BB.+%D0%A1%D1%82%D0%B0%D1%80%D0%BE%D0%BA%D0%B0%D0%B7%D0%B0%D1%86%D1%8C%D0%BA%D0%B0,+66%D0%B0&output=embed'
};

const SITE_LANG = document.documentElement.lang === 'en' ? 'en' : 'uk';

const SITE_TEXT = {
    uk: {
        home: '/',
        prefix: '',
        copyPrompt: 'Скопіюйте номер телефону:',
        copied: 'Скопійовано',
        openMenu: 'Відкрити меню',
        logoAlt: 'Готель Newport',
        nav: [
            ['/about', 'Про готель'],
            ['/rooms', 'Номери'],
            ['/gallery', 'Галерея'],
            ['/coop', 'Корпоративним клієнтам'],
            ['/contacts', 'Контакти'],
            ['/rules', 'Правила готелю']
        ],
        bookShort: 'Забронювати',
        bookLong: 'Забронювати номер',
        footerTagline: 'Затишний готель у центрі Дніпра<br>для роботи, подорожей та відпочинку.',
        footerNav: 'Навігація',
        footerContacts: 'Контакти',
        footerAddressTitle: 'Наша адреса',
        address: 'м. Дніпро, вул. Староказацька, 66а',
        mapTitle: 'Розташування готелю Newport на Google Maps',
        rights: 'Усі права захищено.',
        privacy: 'Політика конфіденційності',
        rules: 'Правила проживання та бронювання',
        sisterHotels: 'Наші інші готелі',
        comingSoon: 'незабаром',
        developedBy: 'Розробка сайту:'
    },
    en: {
        home: '/en/',
        prefix: '/en',
        copyPrompt: 'Copy the phone number:',
        copied: 'Copied',
        openMenu: 'Open menu',
        logoAlt: 'Newport Hotel',
        nav: [
            ['/en/about', 'About'],
            ['/en/rooms', 'Rooms'],
            ['/en/gallery', 'Gallery'],
            ['/en/coop', 'Corporate Clients'],
            ['/en/contacts', 'Contacts'],
            ['/en/rules', 'Hotel Rules']
        ],
        bookShort: 'Book Now',
        bookLong: 'Book a Room',
        footerTagline: 'A cozy hotel in the centre of Dnipro<br>for work, travel and rest.',
        footerNav: 'Navigation',
        footerContacts: 'Contacts',
        footerAddressTitle: 'Our Address',
        address: '66a Starokozatska St., Dnipro',
        mapTitle: 'Newport Hotel location on Google Maps',
        rights: 'All rights reserved.',
        privacy: 'Privacy Policy',
        rules: 'Accommodation & Booking Rules',
        sisterHotels: 'Our other hotels',
        comingSoon: 'coming soon',
        developedBy: 'Website by'
    }
}[SITE_LANG];

function getNormalizedPath() {
    let path = window.location.pathname.replace(/\.html$/, '').replace(/\/index$/, '/');
    if (path.length > 1 && path.endsWith('/')) {
        path = path.slice(0, -1);
    }
    return path || '/';
}

function getAlternateLanguageUrl() {
    const path = getNormalizedPath();
    const query = window.location.search || '';

    if (SITE_LANG === 'en') {
        const slug = path.replace(/^\/en\/?/, '');
        return `/${slug}${query}`;
    }

    const slug = path === '/' ? '' : path.replace(/^\//, '');
    return `${slug ? `/en/${slug}` : '/en/'}${query}`;
}

async function copyPhone(button) {
    const phone = button.dataset.phone;
    try {
        await navigator.clipboard.writeText(phone);
        const original = button.textContent;
        button.textContent = SITE_TEXT.copied;
        setTimeout(() => {
            button.textContent = original;
        }, 1500);
    } catch (error) {
        window.prompt(SITE_TEXT.copyPrompt, phone);
    }
}

// Header phones: a tap on a touch screen starts a call, a mouse click copies the number.
class SiteHeader extends HTMLElement {
    connectedCallback() {
        const [mainPhone, mobilePhone] = SITE_CONTACTS.phones;
        const navLinks = SITE_TEXT.nav.map(([href, label]) => `<a href="${href}">${label}</a>`).join('');

        this.innerHTML = `
        <header class="header">
            <div class="top-bar">
                <div class="top-bar-container">
                    <div class="phone-numbers">
                        <a href="mailto:${SITE_CONTACTS.email}">${SITE_CONTACTS.email}</a>
                        <a class="phone-copy" href="tel:${mainPhone.tel}" data-phone="${mainPhone.display}">${mainPhone.display}</a>
                        <a class="phone-copy secondary-phone" href="tel:${mobilePhone.tel}" data-phone="${mobilePhone.display}">${mobilePhone.display}</a>
                    </div>
                    <div class="language-switch">
                        <a href="/" class="${SITE_LANG === 'uk' ? 'active' : ''}" data-lang="uk">UA</a>
                        <span>|</span>
                        <a href="/en/" class="${SITE_LANG === 'en' ? 'active' : ''}" data-lang="en">EN</a>
                    </div>
                </div>
            </div>
            <div class="main-header">
                <div class="header-container">
                    <a href="${SITE_TEXT.home}" class="logo">
                        <img src="/images/logo.webp" alt="${SITE_TEXT.logoAlt}" height="40">
                    </a>
                    <nav class="navigation" id="main-navigation">
                        ${navLinks}
                        <a href="${SITE_TEXT.prefix}/booking" class="mobile-booking-link">${SITE_TEXT.bookLong}</a>
                    </nav>
                    <div class="header-actions">
                        <a href="${SITE_TEXT.prefix}/booking" class="booking-button desktop-booking-button">${SITE_TEXT.bookShort}</a>
                        <button class="burger-menu-btn" id="burger-btn" type="button" aria-label="${SITE_TEXT.openMenu}" aria-expanded="false" aria-controls="main-navigation">
                            <span class="burger-line"></span>
                            <span class="burger-line"></span>
                            <span class="burger-line"></span>
                        </button>
                    </div>
                </div>
            </div>
        </header>
        `;

        this.querySelectorAll('.phone-copy').forEach(button => {
            button.addEventListener('click', event => {
                if (!window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
                event.preventDefault();
                copyPhone(button);
            });
        });

        this.initMobileMenu();
        this.initCompactHeader();
        this.highlightActiveLink();
        this.setupLanguageSwitcher();
    }

    initMobileMenu() {
        const burgerBtn = this.querySelector('#burger-btn');
        const navigation = this.querySelector('#main-navigation');

        const toggleMenu = (open) => {
            const shouldOpen = open !== undefined ? open : !navigation.classList.contains('open');
            navigation.classList.toggle('open', shouldOpen);
            burgerBtn.classList.toggle('active', shouldOpen);
            burgerBtn.setAttribute('aria-expanded', String(shouldOpen));
            document.body.classList.toggle('menu-locked', shouldOpen);
            if (shouldOpen) this.querySelector('.header').classList.remove('header-compact');
        };

        burgerBtn.addEventListener('click', () => toggleMenu());
        navigation.querySelectorAll('a').forEach(link => {
            link.addEventListener('click', () => toggleMenu(false));
        });
        document.addEventListener('keydown', (event) => {
            if (event.key === 'Escape' && navigation.classList.contains('open')) toggleMenu(false);
        });
        window.addEventListener('resize', () => {
            if (window.innerWidth > 992 && navigation.classList.contains('open')) toggleMenu(false);
        });
    }

    // The top bar slides away while the visitor scrolls down and comes back after 80px of
    // scrolling up, or near the top of the page. "turn" is the point where the scroll last
    // changed direction; the distances keep small finger movements from toggling the bar.
    // While the mobile menu is open the header stays full: a transform on .header would
    // break the menu's fixed position.
    initCompactHeader() {
        const header = this.querySelector('.header');
        let turn = window.scrollY;
        const update = () => {
            if (document.body.classList.contains('menu-locked')) return;
            const y = window.scrollY;
            const compact = header.classList.contains('header-compact');
            turn = compact ? Math.max(turn, y) : Math.min(turn, y);
            const shouldSwitch = compact ? y < 40 || turn - y > 80 : y > 120 && y - turn > 40;
            if (!shouldSwitch) return;
            header.classList.toggle('header-compact', !compact);
            turn = y;
        };
        window.addEventListener('scroll', update, { passive: true });
        update();
    }

    highlightActiveLink() {
        const currentPath = getNormalizedPath();
        this.querySelectorAll('.navigation a').forEach(link => {
            if (link.getAttribute('href') === currentPath) {
                link.classList.add('active');
                link.setAttribute('aria-current', 'page');
            }
        });
    }

    setupLanguageSwitcher() {
        const target = this.querySelector(`.language-switch a[data-lang="${SITE_LANG === 'en' ? 'uk' : 'en'}"]`);
        target.setAttribute('href', getAlternateLanguageUrl());
    }
}

class SiteFooter extends HTMLElement {
    connectedCallback() {
        const navLinks = SITE_TEXT.nav.map(([href, label]) => `<a href="${href}">${label}</a>`).join('');
        const phoneLinks = SITE_CONTACTS.phones.map(phone => `<a href="tel:${phone.tel}">${phone.display}</a>`).join('');
        const year = new Date().getFullYear();
        const sisterHotels = SITE_CONTACTS.sisterHotels.map(hotel => hotel.url
            ? `<a href="${hotel.url}" target="_blank" rel="noopener">${hotel.name} ↗</a>`
            : `<span class="footer-hotel-soon">${hotel.name} <small>(${SITE_TEXT.comingSoon})</small></span>`
        ).join('');
        const developer = SITE_CONTACTS.developer;

        this.innerHTML = `
        <footer class="footer">
            <div class="footer-container">
                <div class="footer-column footer-about">
                    <a href="${SITE_TEXT.home}" class="footer-logo">Newport</a>
                    <p>${SITE_TEXT.footerTagline}</p>
                    <div class="footer-hotels">
                        <span class="footer-hotels-title">${SITE_TEXT.sisterHotels}</span>
                        ${sisterHotels}
                    </div>
                </div>
                <div class="footer-column">
                    <h3>${SITE_TEXT.footerNav}</h3>
                    ${navLinks}
                </div>
                <div class="footer-column">
                    <h3>${SITE_TEXT.footerContacts}</h3>
                    ${phoneLinks}
                    <a href="mailto:${SITE_CONTACTS.email}">${SITE_CONTACTS.email}</a>
                    <a href="${SITE_TEXT.prefix}/booking">${SITE_TEXT.bookLong}</a>
                    <div class="footer-messengers">
                        <a href="${SITE_CONTACTS.telegram}" target="_blank" rel="noopener noreferrer">Telegram ↗</a>
                        <span>|</span>
                        <a href="${SITE_CONTACTS.viber}" target="_blank" rel="noopener noreferrer">Viber ↗</a>
                    </div>
                </div>
                <div class="footer-column">
                    <h3>${SITE_TEXT.footerAddressTitle}</h3>
                    <p>${SITE_TEXT.address}</p>
                    <div class="footer-map-wrapper">
                        <iframe src="${SITE_CONTACTS.mapQuery}" allowfullscreen="" loading="lazy" referrerpolicy="no-referrer-when-downgrade" title="${SITE_TEXT.mapTitle}"></iframe>
                    </div>
                </div>
            </div>
            <div class="footer-bottom">
                <p>© ${year} Newport. ${SITE_TEXT.rights}</p>
                <a href="${SITE_TEXT.prefix}/rules">${SITE_TEXT.rules}</a>
                <a href="${SITE_TEXT.prefix}/privacy">${SITE_TEXT.privacy}</a>
                <p class="footer-developer">${SITE_TEXT.developedBy} <a href="${developer.url}" target="_blank" rel="noopener">${developer.name[SITE_LANG]}</a></p>
            </div>
        </footer>
        `;
    }
}

customElements.define('site-header', SiteHeader);
customElements.define('site-footer', SiteFooter);

// Typography: keep short words, numbers and dashes glued to the next/previous
// word with a non-breaking space, so lines don't end with "у", "з", "та", "1600×2000" etc.
// Also runs on content that pages render later from JSON (rooms, coffee, FAQ…).
(function () {
    const NBSP = ' ';
    const SHORT = "(?:[A-Za-zА-Яа-яІіЇїЄєҐґ']{1,2}|для|від|без|при|над|під|про|між|або|але|щоб|the|and|for|but|nor|per)";
    const SHORT_WORD = new RegExp(`(^|[\\s(«"„“])(${SHORT}) (?=\\S)`, 'g');
    const NUMBER = /(\d[\d.,×x]*) (?=[^\s\d])/g;          // "12 м²", "200 грн", "1600×2000 мм"
    const DASH = / (—|–)/g;                                 // never start a line with a dash
    const SKIP = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'INPUT', 'SELECT', 'OPTION', 'CODE', 'PRE']);

    function fixText(text) {
        let prev;
        let out = text;
        do {
            prev = out;
            out = out.replace(SHORT_WORD, `$1$2${NBSP}`);
        } while (out !== prev);
        return out.replace(NUMBER, `$1${NBSP}`).replace(DASH, `${NBSP}$1`);
    }

    function fixTree(root) {
        if (!root) return;
        if (root.nodeType === Node.TEXT_NODE) {
            const fixed = fixText(root.data);
            if (fixed !== root.data) root.data = fixed;
            return;
        }
        if (root.nodeType !== Node.ELEMENT_NODE || SKIP.has(root.tagName)) return;
        const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
            acceptNode: node => (node.data.trim() && !SKIP.has(node.parentElement.tagName))
                ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT
        });
        const nodes = [];
        while (walker.nextNode()) nodes.push(walker.currentNode);
        nodes.forEach(fixTree);
    }

    function start() {
        const main = document.querySelector('main');
        if (!main) return;
        fixTree(main);
        new MutationObserver(records => {
            records.forEach(record => record.addedNodes.forEach(fixTree));
        }).observe(main, { childList: true, subtree: true });
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', start);
    } else {
        start();
    }
})();

// Cards below the first screen fade in and move up once when they scroll into view.
// Works for cards in the HTML and for those rendered later from JSON. Cards that are already
// on screen, and all cards when the visitor prefers reduced motion, are left alone.
(function () {
    const CARDS = '.home-card, .room-card, .gallery-card, .menu-card, .feature-card, .about-gallery-item';
    if (!('IntersectionObserver' in window) || !Element.prototype.animate
        || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const observer = new IntersectionObserver(entries => {
        entries.filter(entry => entry.isIntersecting).forEach((entry, index) => {
            observer.unobserve(entry.target);
            entry.target.classList.remove('reveal-pending');
            entry.target.animate(
                [{ opacity: 0, transform: 'translateY(24px)' }, { opacity: 1, transform: 'none' }],
                { duration: 500, delay: Math.min(index, 3) * 90, easing: 'ease-out', fill: 'backwards' }
            );
        });
    }, { threshold: 0.12 });

    function prepare(root) {
        if (root.nodeType !== Node.ELEMENT_NODE) return;
        const cards = [...root.querySelectorAll(CARDS)];
        if (root.matches(CARDS)) cards.push(root);
        cards.filter(card => card.getBoundingClientRect().top > window.innerHeight).forEach(card => {
            card.classList.add('reveal-pending');
            observer.observe(card);
        });
    }

    document.addEventListener('DOMContentLoaded', () => {
        const main = document.querySelector('main');
        if (!main) return;
        prepare(main);
        new MutationObserver(records => {
            records.forEach(record => record.addedNodes.forEach(prepare));
        }).observe(main, { childList: true, subtree: true });
    });
})();
