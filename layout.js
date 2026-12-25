const SITE_CONTACTS = {
    name: 'Newport',
    menuBreakpoint: 1120, // the same width as the burger menu media query in style.css
    email: 'newport.dnk@gmail.com',
    phones: [
        { display: '+38 095 467 69 59', tel: '+380954676959' },
        { display: '+38 098 467 69 59', tel: '+380984676959' }
    ],
    telegram: 'https://t.me/newporthotel',
    viber: 'viber://chat?number=%2B380984676959',
    // Other hotels in the footer. An empty url shows the name without a working link
    partners: [
        { name: 'Sleeport', url: 'https://sleeport.dp.ua/' },
        { name: 'Hiport apart', url: '' }
    ],
    developerUrl: 'https://aznricee.github.io/',
    mapEmbed: 'https://www.google.com/maps?q=%D0%94%D0%BD%D1%96%D0%BF%D1%80%D0%BE,+%D0%B2%D1%83%D0%BB.+%D0%A1%D1%82%D0%B0%D1%80%D0%BE%D0%BA%D0%B0%D0%B7%D0%B0%D1%86%D1%8C%D0%BA%D0%B0,+66%D0%B0&output=embed'
};

const SITE_LANG = document.documentElement.lang === 'en' ? 'en' : 'uk';

const SITE_TEXT = {
    uk: {
        home: '/',
        prefix: '',
        copyPrompt: 'Скопіюйте номер телефону:',
        copied: 'Скопійовано ✓',
        copyTitle: 'Натисніть, щоб скопіювати номер',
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
        footerPartners: 'Наші інші готелі',
        partnerSoon: 'Сайт незабаром',
        developerLabel: 'Розробка сайту:',
        developerName: 'Кравченко Руслан'
    },
    en: {
        home: '/en/',
        prefix: '/en',
        copyPrompt: 'Copy the phone number:',
        copied: 'Copied ✓',
        copyTitle: 'Click to copy the number',
        openMenu: 'Open menu',
        logoAlt: 'Newport Hotel',
        nav: [
            ['/en/about', 'About'],
            ['/en/rooms', 'Rooms'],
            ['/en/gallery', 'Gallery'],
            ['/en/coop', 'Corporate clients'],
            ['/en/contacts', 'Contacts'],
            ['/en/rules', 'Hotel rules']
        ],
        bookShort: 'Book now',
        bookLong: 'Book a room',
        footerTagline: 'A cozy hotel in the centre of Dnipro<br>for work, travel and rest.',
        footerNav: 'Navigation',
        footerContacts: 'Contacts',
        footerAddressTitle: 'Our address',
        address: '66a Starokozatska St., Dnipro',
        mapTitle: 'Newport Hotel location on Google Maps',
        rights: 'All rights reserved.',
        privacy: 'Privacy policy',
        rules: 'Accommodation and booking rules',
        footerPartners: 'Our other hotels',
        partnerSoon: 'Website coming soon',
        developerLabel: 'Website by',
        developerName: 'Kravchenko Ruslan'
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
        return `/${path.replace(/^\/en\/?/, '')}${query}`;
    }

    const slug = path === '/' ? '' : path.replace(/^\//, '');
    return `${slug ? `/en/${slug}` : '/en/'}${query}`;
}

// Header phone: a call link on phones (touch only and a small screen), a copy button elsewhere
const IS_PHONE = window.matchMedia('(hover: none) and (pointer: coarse)').matches
    && Math.min(window.screen.width, window.screen.height) <= 600;

function phoneItem(phone, extraClass = '') {
    return IS_PHONE
        ? `<a class="phone-copy${extraClass}" href="tel:${phone.tel}">${phone.display}</a>`
        : `<button class="phone-copy${extraClass}" type="button" data-phone="${phone.display}" title="${SITE_TEXT.copyTitle}" aria-live="polite">${phone.display}</button>`;
}

async function copyPhone(button) {
    const phone = button.dataset.phone;

    try {
        await navigator.clipboard.writeText(phone);
    } catch (error) {
        try {
            window.prompt(SITE_TEXT.copyPrompt, phone);
        } catch (promptError) {
            window.location.href = `tel:${phone.replace(/\s+/g, '')}`;
        }
        return;
    }

    clearTimeout(button._copyTimer);
    button.textContent = SITE_TEXT.copied;
    button.classList.add('copied');
    button._copyTimer = setTimeout(() => {
        button.textContent = phone;
        button.classList.remove('copied');
    }, 1500);
}

class SiteHeader extends HTMLElement {
    connectedCallback() {
        const [mainPhone, secondPhone] = SITE_CONTACTS.phones;
        const navLinks = SITE_TEXT.nav.map(([href, label]) => `<a href="${href}">${label}</a>`).join('');

        this.innerHTML = `
        <header class="header">
            <div class="top-bar">
                <div class="top-bar-container">
                    <div class="phone-numbers">
                        <a href="mailto:${SITE_CONTACTS.email}">${SITE_CONTACTS.email}</a>
                        ${phoneItem(mainPhone)}
                        ${phoneItem(secondPhone, ' secondary-phone')}
                    </div>
                    <div class="language-switch">
                        <a href="/" class="${SITE_LANG === 'uk' ? 'active' : ''}" data-lang="uk" hreflang="uk">UA</a>
                        <span>|</span>
                        <a href="/en/" class="${SITE_LANG === 'en' ? 'active' : ''}" data-lang="en" hreflang="en">EN</a>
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

        this.querySelectorAll('button.phone-copy').forEach(button => {
            button.addEventListener('click', () => copyPhone(button));
        });

        this.initMobileMenu();
        this.initCompactHeader();
        this.highlightActiveLink();
        this.querySelector(`.language-switch a[data-lang="${SITE_LANG === 'en' ? 'uk' : 'en'}"]`)
            .setAttribute('href', getAlternateLanguageUrl());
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
            if (window.innerWidth > SITE_CONTACTS.menuBreakpoint && navigation.classList.contains('open')) toggleMenu(false);
        });
    }

    // The top bar slides away when scrolling down past 120px. It returns after 80px of scrolling
    // up or near the top of the page. turnY is where the scroll direction last changed; limiting
    // y to the page height ignores the bounce at the end of the page on iPhones.
    // While the mobile menu is open the header stays full. The menu hangs from the bottom edge
    // of the header (style.css), so there is never a gap between them.
    initCompactHeader() {
        const header = this.querySelector('.header');
        let lastY = window.scrollY;
        let turnY = lastY;
        window.addEventListener('scroll', () => {
            const maxY = document.documentElement.scrollHeight - window.innerHeight;
            const y = Math.max(0, Math.min(window.scrollY, maxY));
            const compact = header.classList.contains('header-compact');
            if (compact ? y > lastY : y < lastY) turnY = y;
            lastY = y;
            if (document.body.classList.contains('menu-locked')) return;
            if (compact && (y <= 40 || turnY - y >= 80)) {
                header.classList.remove('header-compact');
                turnY = y;
            } else if (!compact && y > 120 && y - turnY >= 20) {
                header.classList.add('header-compact');
                turnY = y;
            }
        }, { passive: true });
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
}

class SiteFooter extends HTMLElement {
    connectedCallback() {
        const navLinks = SITE_TEXT.nav.map(([href, label]) => `<a href="${href}">${label}</a>`).join('');
        // Only for a site whose main menu has no link to the rules
        const rulesLink = SITE_TEXT.rulesLink
            ? `<a href="${SITE_TEXT.rulesLink[0]}">${SITE_TEXT.rulesLink[1]}</a>`
            : '';
        const partnerLinks = SITE_CONTACTS.partners.map(({ name, url }) => url
            ? `<a href="${url}" target="_blank" rel="noopener">${name} ↗</a>`
            : `<a href="#" class="footer-partner-placeholder" aria-disabled="true" title="${SITE_TEXT.partnerSoon}">${name}</a>`
        ).join('');
        const phoneLinks = SITE_CONTACTS.phones.map(phone => `<a href="tel:${phone.tel}">${phone.display}</a>`).join('');

        this.innerHTML = `
        <footer class="footer">
            <div class="footer-container">
                <div class="footer-column footer-about">
                    <a href="${SITE_TEXT.home}" class="footer-logo">${SITE_CONTACTS.name}</a>
                    <p>${SITE_TEXT.footerTagline}</p>
                    <div class="footer-partners">
                        <h3>${SITE_TEXT.footerPartners}</h3>
                        ${partnerLinks}
                    </div>
                </div>

                <div class="footer-column">
                    <h3>${SITE_TEXT.footerNav}</h3>
                    ${navLinks}
                    ${rulesLink}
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
                        <iframe src="${SITE_CONTACTS.mapEmbed}" allowfullscreen="" loading="lazy" referrerpolicy="no-referrer-when-downgrade" title="${SITE_TEXT.mapTitle}"></iframe>
                    </div>
                </div>
            </div>

            <div class="footer-bottom">
                <p>© ${new Date().getFullYear()} ${SITE_CONTACTS.name}. ${SITE_TEXT.rights}</p>
                <a href="${SITE_TEXT.prefix}/rules">${SITE_TEXT.rules}</a>
                <a href="${SITE_TEXT.prefix}/privacy">${SITE_TEXT.privacy}</a>
                <p class="footer-developer">${SITE_TEXT.developerLabel} <a href="${SITE_CONTACTS.developerUrl}" target="_blank" rel="noopener">${SITE_TEXT.developerName}</a></p>
            </div>
        </footer>
        `;

        this.querySelectorAll('.footer-partner-placeholder').forEach(link => {
            link.addEventListener('click', event => event.preventDefault());
        });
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
