// Price / service notice shown above the rooms list and on the booking page.
// Content lives in /notice.json. An empty text hides the banner; an empty
// bookingWarning (or no "from" date) hides the warning under the booking estimate.
// window.siteNoticeReady resolves when the notice is in place or after 1.5 s, so pages
// can show their content once instead of moving it down when the banner arrives.
(function () {
    const lang = document.documentElement.lang === 'en' ? 'en' : 'uk';

    function pick(value) {
        if (!value) return '';
        if (typeof value === 'string') return value.trim();
        return String(value[lang] || '').trim();
    }

    function showBanners(text) {
        document.querySelectorAll('[data-site-notice]').forEach(el => {
            el.textContent = text;
            el.hidden = !text;
        });
    }

    function setupBookingWarning(config) {
        const text = pick(config);
        const from = config && /^\d{4}-\d{2}-\d{2}$/.test(config.from || '') ? config.from : '';
        const checkin = document.getElementById('checkin-date');
        const checkout = document.getElementById('checkout-date');
        if (!text || !from || !checkin || !checkout) return;

        const warning = document.createElement('p');
        warning.className = 'field-full booking-period-warning';
        warning.setAttribute('role', 'status');
        warning.textContent = text;
        warning.hidden = true;

        const anchor = document.getElementById('price-summary-container');
        if (anchor) {
            anchor.after(warning);
        } else {
            checkout.closest('div').after(warning);
        }

        // The stay has a night on or after `from` when checkout is later than `from`
        // (ISO yyyy-mm-dd strings compare correctly as text).
        const update = () => {
            const out = checkout.value;
            const inn = checkin.value;
            warning.hidden = !(out && out > from && (!inn || inn < out));
        };
        checkin.addEventListener('change', update);
        checkout.addEventListener('change', update);
        checkin.addEventListener('input', update);
        checkout.addEventListener('input', update);
        update();
    }

    async function init() {
        try {
            const response = await fetch('/notice.json');
            if (!response.ok) return;
            const data = await response.json();
            showBanners(pick(data.text));
            setupBookingWarning(data.bookingWarning);
        } catch (error) {
            // No notice is better than a broken page.
        }
    }

    window.siteNoticeReady = Promise.race([
        init(),
        new Promise(resolve => setTimeout(resolve, 1500))
    ]);
})();
