document.addEventListener('DOMContentLoaded', () => {
    const slides = document.querySelectorAll('.hero-slide');
    const dots = document.querySelectorAll('.hero-dot');
    const prevButton = document.querySelector('.hero-prev');
    const nextButton = document.querySelector('.hero-next');

    if (slides.length === 0) return;

    let currentSlide = 0;
    let timer = null;
    const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function showSlide(index) {
        currentSlide = (index + slides.length) % slides.length;
        slides.forEach((slide, i) => slide.classList.toggle('active', i === currentSlide));
        dots.forEach((dot, i) => {
            dot.classList.toggle('active', i === currentSlide);
            dot.setAttribute('aria-current', i === currentSlide ? 'true' : 'false');
        });
    }

    function restart() {
        clearInterval(timer);
        if (!reduceMotion && !document.hidden) {
            timer = setInterval(() => showSlide(currentSlide + 1), 6000);
        }
    }

    prevButton.addEventListener('click', () => {
        showSlide(currentSlide - 1);
        restart();
    });

    nextButton.addEventListener('click', () => {
        showSlide(currentSlide + 1);
        restart();
    });

    dots.forEach((dot, i) => {
        dot.addEventListener('click', () => {
            showSlide(i);
            restart();
        });
    });

    // The carousel stops while the browser tab is in the background
    document.addEventListener('visibilitychange', restart);

    showSlide(0);
    restart();
});
