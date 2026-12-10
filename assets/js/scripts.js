document.addEventListener('DOMContentLoaded', function () {
    // --- Jump Word Animation ---
    const jumpWordContainers = document.querySelectorAll('.jump-word');

    jumpWordContainers.forEach(container => {
        const h2 = container.querySelector('h2');
        if (!h2) return; // Skip if no h2 found

        const originalSpans = Array.from(h2.querySelectorAll('span')); // Get original spans
        let newHtml = '';

        originalSpans.forEach((span) => {
            const color = span.style.color || 'inherit'; // Use existing color or inherit
            const text = span.textContent || '';
            // Split text into letters/characters
            text.split('').forEach(letter => {
                 // Only wrap non-space characters in spans for animation
                 if (letter.trim()) {
                    newHtml += `<span style="color: ${color}; display: inline-block; animation-duration: 0.3s; animation-timing-function: ease-in-out; animation-iteration-count: infinite; animation-play-state: paused;">${letter}</span>`;
                 } else {
                    newHtml += letter; // Keep spaces as actual spaces
                 }
            });
            // Add a non-breaking space AFTER processing each original span's content
            newHtml += '&nbsp;';
        });

        // Replace h2 content, trim trailing space
        h2.innerHTML = newHtml.trim();

        const letterSpans = h2.querySelectorAll('span'); // Select only spans generated for letters
        if (letterSpans.length === 0) return; // Skip animation if no letter spans

        let currentIndex = 0;
        let animationTimeout; // Store timeout ID

        function animateLetters() {
             // Clear previous timeout if exists
            if (animationTimeout) clearTimeout(animationTimeout);

            if (currentIndex < letterSpans.length) {
                const span = letterSpans[currentIndex];
                span.style.animationName = 'bounce';
                span.style.animationPlayState = 'running';

                // Use setTimeout to reset state after animation completes
                animationTimeout = setTimeout(() => {
                    // Check if the span still exists before trying to modify it
                    if (letterSpans[currentIndex]) {
                        letterSpans[currentIndex].style.animationPlayState = 'paused';
                        letterSpans[currentIndex].style.animationName = 'none'; // Remove animation name
                    }
                    currentIndex++;
                     // Schedule next animation frame
                    requestAnimationFrame(animateLetters);
                 }, 300); // Match animation duration (0.3s)

            } else {
                currentIndex = 0; // Reset and repeat
                // Schedule next animation frame
                requestAnimationFrame(animateLetters);
            }
        }

        // Ensure bounce keyframes are defined (moved outside loop if multiple elements)
        // Define bounce keyframes dynamically if not in CSS
        // Check if keyframes exist (simple check)
        let bounceExists = false;
        try {
            for (const sheet of document.styleSheets) {
                if (bounceExists) break;
                // Check rules safely
                const rules = sheet.cssRules || sheet.rules;
                if (!rules) continue;
                for (const rule of rules) {
                    if (rule.type === CSSRule.KEYFRAMES_RULE && rule.name === 'bounce') {
                        bounceExists = true;
                        break;
                    }
                }
            }
        } catch (e) {
             console.warn("Could not access CSS rules, likely due to CORS. Assuming keyframes exist or will be added.", e);
             // Assume it exists or rely on CSS file - Alternatively, unconditionally add it if errors are acceptable.
             // bounceExists = true; // Uncomment to suppress dynamic add on error.
        }


        if (!bounceExists) {
             console.log("Adding bounce keyframes dynamically.");
             const styleSheet = document.styleSheets[0] || document.head.appendChild(document.createElement('style')).sheet;
             try {
                styleSheet.insertRule(`
                    @keyframes bounce {
                        0%, 100% { transform: translateY(0); }
                        50% { transform: translateY(-10px); }
                    }
                `, styleSheet.cssRules ? styleSheet.cssRules.length : 0);
             } catch (e) {
                 console.error("Could not insert keyframes rule:", e);
             }
        }

        requestAnimationFrame(animateLetters); // Start the animation using requestAnimationFrame
    });

    // --- Color Change Animation ---
    const colorChangeElements = document.querySelectorAll('.color-change');

    colorChangeElements.forEach(element => {
        const h2 = element.querySelector('h2');
        if (!h2) return;

        const originalText = h2.textContent || '';
        // Wrap only non-whitespace characters in spans
        h2.innerHTML = originalText.split('').map(char => {
            return char.trim() ? `<span>${char}</span>` : char;
        }).join('');


        const letterSpans = h2.querySelectorAll('span'); // Only target spans
        if (letterSpans.length === 0) return;

        let intervalId = null;

        const changeColors = () => {
            letterSpans.forEach(span => {
                // Ensure transition is applied if not in CSS
                // span.style.transition = 'color 0.3s ease';
                span.style.color = getRandomColor();
            });
        };

        const resetColors = () => {
             if (intervalId) {
                 clearInterval(intervalId);
                 intervalId = null;
             }
             // Reset to default text color (or could store originals if needed)
             letterSpans.forEach(span => {
                span.style.color = ''; // Reset to CSS default
             });
        };

        element.addEventListener('mouseover', () => {
            if (!intervalId) { // Prevent multiple intervals
                changeColors(); // Initial change
                intervalId = setInterval(changeColors, 1000);
            }
        });

        element.addEventListener('mouseout', resetColors);
    });

    // --- Utility Function ---
    function getRandomColor() {
        const letters = '0123456789ABCDEF';
        let color = '#';
        for (let i = 0; i < 6; i++) {
            color += letters[Math.floor(Math.random() * 16)];
        }
        return color;
    }

    // --- 18+ content warning gate + optional QR hand-off ---
    // Every link asks for confirmation unless it is in the Coding zone.
    // The dock QR button adds a QR popup step (desktop only) after confirmation.
    const ageGate = document.getElementById('age-gate');
    if (ageGate) {
        const targetLabel = document.getElementById('age-gate-target');
        const continueBtn = document.getElementById('age-gate-continue');
        const cancelBtn = document.getElementById('age-gate-cancel');
        const qrToggle = document.getElementById('qr-toggle');
        const qrModal = document.getElementById('qr-modal');
        const qrHost = document.getElementById('qr-code');
        const qrTarget = document.getElementById('qr-modal-target');
        const qrUrl = document.getElementById('qr-modal-url');
        const qrOpenBtn = document.getElementById('qr-open');
        const qrCloseBtn = document.getElementById('qr-close');
        const qrCancelBtn = document.getElementById('qr-cancel');
        let pendingLink = null;
        let lastFocused = null;
        let qrMode = false;
        let qrLink = null;
        let qrLastFocused = null;

        function getLinkLabel(link) {
            return (link.querySelector('.button-text')?.textContent
                || link.getAttribute('title')
                || link.getAttribute('aria-label')
                || link.textContent
                || link.hostname).trim();
        }

        function isMobileDevice() {
            if (/Android|iPhone|iPad|iPod|Windows Phone|Mobile/i.test(navigator.userAgent || '')) {
                return true;
            }
            if (window.innerWidth <= 600) return true;
            if (navigator.userAgentData && typeof navigator.userAgentData.mobile === 'boolean') {
                return navigator.userAgentData.mobile;
            }
            return (navigator.maxTouchPoints || 0) > 1
                && !!window.matchMedia('(pointer: coarse)').matches
                && window.innerWidth <= 1200;
        }

        function shouldUseQr(link) {
            if (!qrMode || !qrModal || !link) return false;
            if (isMobileDevice()) return false;
            return /^https?:\/\//i.test(link.href);
        }

        function needsAgeGate(link) {
            if (!link.href) return false;
            if (link.closest('.coding-zone') || link.hasAttribute('data-age-gate-allow')) return false;
            return !link.href.startsWith('#');
        }

        function followLink(link) {
            if (!link) return;
            const href = link.href;
            const target = link.target;
            const navigateHere = !target || target === '_self' || href.startsWith('mailto:');
            if (navigateHere) {
                window.location.href = href;
            } else {
                window.open(href, target, 'noopener,noreferrer');
            }
        }

        function updateQrToggle() {
            if (!qrToggle) return;
            qrMode = qrToggle.getAttribute('aria-pressed') === 'true';
            qrToggle.classList.toggle('is-active', qrMode);
            const label = qrMode
                ? 'QR mode on — links show a QR code'
                : 'QR mode off — links open directly';
            qrToggle.setAttribute('aria-label', label);
            qrToggle.title = label;
        }

        function openAgeGate(link) {
            pendingLink = link;
            lastFocused = document.activeElement;

            const label = getLinkLabel(link);
            targetLabel.textContent = label || link.hostname;
            continueBtn.textContent = shouldUseQr(link) ? 'Show QR code' : 'Continue';

            ageGate.hidden = false;
            document.body.classList.add('age-gate-open');
            continueBtn.focus();
        }

        function closeAgeGate() {
            ageGate.hidden = true;
            document.body.classList.remove('age-gate-open');
            pendingLink = null;
            if (lastFocused && typeof lastFocused.focus === 'function') {
                lastFocused.focus();
            }
        }

        function followPendingLink() {
            if (!pendingLink) return;
            const link = pendingLink;
            closeAgeGate();
            if (shouldUseQr(link)) {
                openQrModal(link);
            } else {
                followLink(link);
            }
        }

        function openQrModal(link) {
            if (!qrModal || !qrHost || !link) return;
            qrLink = link;
            qrLastFocused = document.activeElement;

            const label = getLinkLabel(link);
            qrTarget.textContent = label || link.hostname;
            qrUrl.textContent = link.href;
            qrHost.replaceChildren();

            if (typeof QRCode === 'function') {
                try {
                    new QRCode(qrHost, {
                        text: link.href,
                        width: 236,
                        height: 236,
                        colorDark: '#171121',
                        colorLight: '#ffffff',
                        correctLevel: QRCode.CorrectLevel.H
                    });
                } catch (error) {
                    qrHost.textContent = 'QR code unavailable';
                }
            } else {
                qrHost.textContent = 'QR code unavailable';
            }

            qrModal.hidden = false;
            document.body.classList.add('qr-modal-open');
            qrCloseBtn.focus();
        }

        function closeQrModal() {
            if (!qrModal) return;
            qrModal.hidden = true;
            document.body.classList.remove('qr-modal-open');
            qrHost.replaceChildren();
            qrLink = null;
            if (qrLastFocused && typeof qrLastFocused.focus === 'function') {
                qrLastFocused.focus();
            }
        }

        function openQrLink() {
            if (!qrLink) return;
            const href = qrLink.href;
            closeQrModal();
            window.open(href, '_blank', 'noopener,noreferrer');
        }

        if (qrToggle) {
            qrToggle.addEventListener('click', () => {
                qrToggle.setAttribute('aria-pressed', String(qrToggle.getAttribute('aria-pressed') !== 'true'));
                updateQrToggle();
            });
            updateQrToggle();
        }

        document.addEventListener('click', function (event) {
            if (typeof event.target.closest !== 'function') return;
            const link = event.target.closest('a[href]');
            if (!link || !link.href) return;
            const rawHref = link.getAttribute('href') || '';
            if (rawHref.startsWith('#')) return;

            event.preventDefault();
            if (needsAgeGate(link)) {
                openAgeGate(link);
            } else if (shouldUseQr(link)) {
                openQrModal(link);
            } else {
                followLink(link);
            }
        });

        continueBtn.addEventListener('click', followPendingLink);
        qrOpenBtn.addEventListener('click', openQrLink);

        ageGate.addEventListener('click', function (event) {
            if (event.target.closest?.('[data-age-gate-close]')) {
                closeAgeGate();
            }
        });

        if (qrModal) {
            qrModal.addEventListener('click', function (event) {
                if (event.target.closest?.('[data-qr-close]')) {
                    closeQrModal();
                }
            });
        }

        document.addEventListener('keydown', function (event) {
            if (qrModal && !qrModal.hidden) {
                if (event.key === 'Escape') {
                    event.preventDefault();
                    closeQrModal();
                } else if (event.key === 'Tab') {
                    const focusable = Array.from(qrModal.querySelectorAll('button:not([disabled])'));
                    const first = focusable[0];
                    const last = focusable[focusable.length - 1];
                    if (event.shiftKey && document.activeElement === first) {
                        event.preventDefault();
                        last.focus();
                    } else if (!event.shiftKey && document.activeElement === last) {
                        event.preventDefault();
                        first.focus();
                    }
                }
                return;
            }

            if (ageGate.hidden) return;
            if (event.key === 'Escape') {
                closeAgeGate();
            } else if (event.key === 'Tab') {
                const first = continueBtn;
                const last = cancelBtn;
                if (event.shiftKey && document.activeElement === first) {
                    event.preventDefault();
                    last.focus();
                } else if (!event.shiftKey && document.activeElement === last) {
                    event.preventDefault();
                    first.focus();
                }
            }
        });
    }
});

// Live macOS menu bar date
(() => {
    const clockEl = document.getElementById("macos-clock");
    if (clockEl) {
        const updateClock = () => {
            clockEl.textContent = new Date().toLocaleString(undefined, {
                weekday: "short",
                month: "short",
                day: "numeric"
            });
        };
        updateClock();
        setInterval(updateClock, 15000);
    }

    // Click-to-copy for Vietnam Bank Account pills
    document.querySelectorAll(".contact-pill[data-copy]").forEach((pill) => {
        pill.addEventListener("click", async () => {
            const text = pill.getAttribute("data-copy");
            const label = pill.querySelector(".contact-label");
            if (!text || !navigator.clipboard) return;
            try {
                await navigator.clipboard.writeText(text);
                const original = label.textContent;
                pill.classList.add("copied");
                label.textContent = "Copied!";
                setTimeout(() => {
                    pill.classList.remove("copied");
                    label.textContent = original;
                }, 1400);
            } catch (_) {}
        });
    });
})();

// Clickable macOS-style menus in the top bar
(() => {
    const triggers = document.querySelectorAll('.menu-trigger');
    if (!triggers.length) return;

    const menus = Array.from(triggers).map((trigger) => ({
        trigger,
        dropdown: document.getElementById(trigger.getAttribute('aria-controls'))
    })).filter((entry) => entry.dropdown);

    function closeMenus() {
        menus.forEach(({ trigger, dropdown }) => {
            dropdown.hidden = true;
            trigger.setAttribute('aria-expanded', 'false');
        });
    }

    menus.forEach(({ trigger, dropdown }) => {
        trigger.addEventListener('click', (event) => {
            event.stopPropagation();
            const opening = dropdown.hidden;
            closeMenus();
            dropdown.hidden = !opening;
            trigger.setAttribute('aria-expanded', String(opening));
            if (opening) {
                const firstLink = dropdown.querySelector('.menu-link');
                if (firstLink) firstLink.focus({ preventScroll: true });
            }
        });

        trigger.addEventListener('keydown', (event) => {
            if (event.key === 'ArrowDown' && dropdown.hidden) {
                event.preventDefault();
                trigger.click();
            }
        });

        dropdown.addEventListener('click', (event) => {
            if (event.target.closest('.menu-link')) closeMenus();
        });
    });

    document.addEventListener('click', (event) => {
        if (!event.target.closest('.menubar-menu')) closeMenus();
    });

    document.addEventListener('keydown', (event) => {
        if (event.key !== 'Escape') return;
        const open = menus.find(({ dropdown }) => !dropdown.hidden);
        if (open) {
            closeMenus();
            open.trigger.focus();
        }
    });
})();

// Light / dark mode toggle in the dock
(() => {
    const root = document.documentElement;
    const toggle = document.getElementById('theme-toggle');
    const icon = toggle ? toggle.querySelector('span') : null;
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    const storageKey = 'xedryk-theme';

    function applyTheme(theme) {
        root.dataset.theme = theme;
        if (metaTheme) metaTheme.content = theme === 'light' ? '#f5f2f8' : '#0d0011';
        if (!toggle) return;
        const label = theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode';
        toggle.setAttribute('aria-label', label);
        toggle.setAttribute('aria-pressed', String(theme === 'light'));
        toggle.title = label;
        if (icon) icon.textContent = theme === 'dark' ? '☀' : '☾';
    }

    let saved = 'dark';
    try {
        saved = localStorage.getItem(storageKey) === 'light' ? 'light' : 'dark';
    } catch (_) {}
    applyTheme(saved);

    if (toggle) {
        toggle.addEventListener('click', () => {
            const next = root.dataset.theme === 'light' ? 'dark' : 'light';
            applyTheme(next);
            try {
                localStorage.setItem(storageKey, next);
            } catch (_) {}
        });
    }
})();

// Profile traffic dots, secret mini-gallery and full-screen photo viewer
(() => {
    const body = document.body;
    const header = document.querySelector('.site-header');
    const galleryZone = document.getElementById('gallery-zone');
    const galleryGrid = document.getElementById('gallery-grid');
    const redDot = document.getElementById('dot-red');
    const yellowDot = document.getElementById('dot-yellow');
    const greenDot = document.getElementById('dot-green');
    const restoreButton = document.getElementById('profile-restore');
    const photosItem = document.getElementById('menu-photos');
    const lightbox = document.getElementById('gallery-lightbox');
    const lightboxImage = document.getElementById('lightbox-image');
    const lightboxTitle = document.getElementById('lightbox-title');
    const lightboxCredit = document.getElementById('lightbox-credit');
    const lightboxClose = document.getElementById('lightbox-close');

    if (!header || !galleryZone || !galleryGrid) return;

    function updateRestoreButton() {
        if (!restoreButton) return;
        const hidden = body.classList.contains('profile-hidden');
        const label = hidden ? 'Show profile panel' : 'Profile panel is open';
        restoreButton.setAttribute('aria-disabled', String(!hidden));
        restoreButton.setAttribute('aria-label', label);
        restoreButton.title = label;
        restoreButton.classList.toggle('is-ready', hidden);
    }

    function showProfile() {
        body.classList.remove('profile-hidden', 'profile-hidden-red', 'profile-hidden-yellow');
        updateRestoreButton();
    }

    function hideProfile(source) {
        body.classList.add('profile-hidden');
        body.classList.toggle('profile-hidden-red', source === 'red');
        body.classList.toggle('profile-hidden-yellow', source === 'yellow');
        updateRestoreButton();
    }

    let scale = 1;
    let panX = 0;
    let panY = 0;
    let dragging = false;
    let startX = 0;
    let startY = 0;
    let originX = 0;
    let originY = 0;
    const activePointers = new Map();
    let pinchStart = null;

    function applyTransform() {
        if (!lightboxImage) return;
        lightboxImage.style.transform = `translate(${panX}px, ${panY}px) scale(${scale})`;
    }

    function closeLightbox() {
        if (!lightbox || lightbox.hidden) return;
        lightbox.hidden = true;
        if (lightboxImage) {
            lightboxImage.removeAttribute('src');
            lightboxImage.alt = '';
        }
        if (lightboxTitle) lightboxTitle.textContent = '';
        if (lightboxCredit) {
            lightboxCredit.textContent = '';
            lightboxCredit.hidden = true;
        }
        scale = 1;
        panX = 0;
        panY = 0;
        activePointers.clear();
        pinchStart = null;
        dragging = false;
        if (lightboxImage) lightboxImage.classList.remove('is-dragging');
        applyTransform();
    }

    function openLightbox(src, title, credit, alt) {
        if (!lightbox || !lightboxImage) return;
        scale = 1;
        panX = 0;
        panY = 0;
        activePointers.clear();
        pinchStart = null;
        dragging = false;
        applyTransform();
        lightboxImage.src = src;
        lightboxImage.alt = alt || '';
        if (lightboxTitle) lightboxTitle.textContent = title || alt || '';
        if (lightboxCredit) {
            const creditText = credit ? `by ${credit}` : '';
            lightboxCredit.textContent = creditText;
            lightboxCredit.hidden = !creditText;
        }
        lightbox.hidden = false;
        if (lightboxClose) lightboxClose.focus({ preventScroll: true });
    }

    // Smart justified layout: keep every photo's ratio, vary tile sizes and
    // choose the row grouping that best fits the available space.
    function layoutGallery() {
        const gridTiles = Array.from(galleryGrid.children);
        const count = gridTiles.length;
        if (!count) return;

        const rect = galleryGrid.getBoundingClientRect();
        const width = rect.width;
        const height = rect.height;
        if (width <= 0 || height <= 0) return;

        galleryGrid.style.removeProperty('grid-template-columns');
        galleryGrid.style.removeProperty('grid-template-rows');

        const gridStyle = getComputedStyle(galleryGrid);
        const gap = parseFloat(gridStyle.columnGap) || 8;

        const sample = gridTiles[0];
        const tileStyle = getComputedStyle(sample);
        const padX = (parseFloat(tileStyle.paddingLeft) || 0) + (parseFloat(tileStyle.paddingRight) || 0);
        const padY = (parseFloat(tileStyle.paddingTop) || 0) + (parseFloat(tileStyle.paddingBottom) || 0);
        const borderX = (parseFloat(tileStyle.borderLeftWidth) || 0) + (parseFloat(tileStyle.borderRightWidth) || 0);
        const borderY = (parseFloat(tileStyle.borderTopWidth) || 0) + (parseFloat(tileStyle.borderBottomWidth) || 0);
        const innerGap = parseFloat(tileStyle.rowGap) || 0;
        const name = sample.querySelector('.gallery-tile-name');
        const nameStyle = name ? getComputedStyle(name) : null;
        const lineHeight = nameStyle
            ? (parseFloat(nameStyle.lineHeight) || parseFloat(nameStyle.fontSize) * 1.15)
            : 18;
        const captionHeight = nameStyle && parseFloat(nameStyle.height) > 0
            ? parseFloat(nameStyle.height)
            : lineHeight * 2;
        const overheadX = padX + borderX;
        const overheadY = padY + borderY + innerGap + captionHeight;

        const ratios = gridTiles.map((tile) => {
            const saved = parseFloat(tile.dataset.ratio);
            if (saved > 0) return saved;
            const img = tile.querySelector('img');
            return img && img.naturalWidth && img.naturalHeight
                ? img.naturalWidth / img.naturalHeight
                : 1;
        });

        // Keep each caption readable: a tile must be wide enough for its name
        // to fit within the two-line caption without being clipped.
        const measureCanvas = document.createElement('canvas');
        const measureContext = measureCanvas.getContext('2d');
        if (measureContext && nameStyle) {
            measureContext.font = `${nameStyle.fontStyle} ${nameStyle.fontWeight} ${nameStyle.fontSize} ${nameStyle.fontFamily}`;
        }
        const minTileWidths = gridTiles.map((tile) => {
            const caption = tile.querySelector('.gallery-tile-name');
            const text = caption ? caption.textContent.trim() : '';
            if (!text || !measureContext) return 48 + overheadX;
            const words = text.split(/\s+/);
            const widestWord = Math.max(...words.map((word) => measureContext.measureText(word).width));
            const fullWidth = measureContext.measureText(text).width;
            return Math.ceil(Math.max(widestWord, fullWidth / 2) + 4 + overheadX);
        });

        function rowPartitions(total) {
            const result = [];
            for (let mask = 0; mask < (1 << (total - 1)); mask++) {
                const rows = [];
                let start = 0;
                for (let i = 0; i < total - 1; i++) {
                    if (mask & (1 << i)) {
                        const row = [];
                        for (let j = start; j <= i; j++) row.push(j);
                        rows.push(row);
                        start = i + 1;
                    }
                }
                const last = [];
                for (let j = start; j < total; j++) last.push(j);
                rows.push(last);
                result.push(rows);
            }
            return result;
        }

        function measureRows(rows) {
            const rowCount = rows.length;
            if (rowCount < 2) return null;

            const totalGaps = gap * (rowCount - 1);
            const availableImgHeight = height - totalGaps - rowCount * overheadY;
            if (availableImgHeight <= 0) return null;
            const minImgHeight = Math.max(44, captionHeight * 1.8);

            // Each row is justified to the full available width, so photos keep
            // their own ratios while big and small tiles can sit side by side.
            const measured = rows.map((indices) => {
                const ratioSum = indices.reduce((sum, index) => sum + ratios[index], 0);
                const availableWidth = width - gap * (indices.length - 1) - indices.length * overheadX;
                if (ratioSum <= 0 || availableWidth <= 0) return null;
                const imgHeight = availableWidth / ratioSum;
                if (imgHeight < minImgHeight) return null;
                if (indices.some((index) => ratios[index] * imgHeight + overheadX < minTileWidths[index])) return null;
                return { indices, ratioSum, imgHeight };
            });
            if (measured.some((row) => !row)) return null;

            const naturalTotal = measured.reduce((sum, row) => sum + row.imgHeight + overheadY, 0) + totalGaps;
            const totalImgHeight = measured.reduce((sum, row) => sum + row.imgHeight, 0);
            const scale = naturalTotal > height
                ? availableImgHeight / totalImgHeight
                : 1;
            if (!Number.isFinite(scale) || scale <= 0) return null;
            if (measured.some((row) => row.imgHeight * scale < minImgHeight * 0.75)) return null;
            if (measured.some((row) => row.indices.some(
                (index) => ratios[index] * row.imgHeight * scale + overheadX < minTileWidths[index]
            ))) return null;

            // When the justified rows are shorter than the zone, spread the
            // leftover space between rows instead of clustering them centrally.
            const spread = naturalTotal < height
                ? (height - naturalTotal) / (rowCount - 1)
                : 0;

            const tileArea = measured.reduce((sum, row) => {
                const scaledHeight = row.imgHeight * scale;
                const tileWidth = row.ratioSum * scaledHeight
                    + row.indices.length * overheadX
                    + gap * (row.indices.length - 1);
                return sum + tileWidth * (scaledHeight + overheadY);
            }, 0);
            const coverage = tileArea / (width * height);
            const rowPenalty = Math.abs(rowCount - 3) * 0.02;
            const singlePenalty = rows.filter((row) => row.length === 1).length * 0.03;

            return {
                rows: measured,
                naturalTotal,
                scale,
                spread,
                score: coverage - rowPenalty - singlePenalty
            };
        }

        let best = null;
        if (count <= 12) {
            rowPartitions(count).forEach((rows) => {
                if (rows.length < 2 || rows.length > 4) return;
                const candidate = measureRows(rows);
                if (candidate && (!best || candidate.score > best.score)) best = candidate;
            });
        } else {
            const rows = [];
            let index = 0;
            while (index < count) {
                const row = [];
                while (row.length < 3 && index < count) row.push(index++);
                rows.push(row);
            }
            best = measureRows(rows);
        }
        if (!best) return;

        let y = 0;

        best.rows.forEach((row) => {
            const imgHeight = row.imgHeight * best.scale;
            const naturalRowWidth = row.ratioSum * imgHeight
                + row.indices.length * overheadX
                + gap * (row.indices.length - 1);

            // If the row had to be scaled down to fit vertically, spread the
            // leftover width into the gaps instead of recentering a narrow strip.
            const extraGap = row.indices.length > 1 && width > naturalRowWidth
                ? (width - naturalRowWidth) / (row.indices.length - 1)
                : 0;
            const rowGap = gap + extraGap;
            let x = row.indices.length === 1
                ? Math.max(0, (width - naturalRowWidth) / 2)
                : 0;

            row.indices.forEach((index) => {
                const tile = gridTiles[index];
                const tileWidth = ratios[index] * imgHeight + overheadX;
                const tileHeight = imgHeight + overheadY;
                tile.style.left = `${x.toFixed(2)}px`;
                tile.style.top = `${y.toFixed(2)}px`;
                tile.style.width = `${tileWidth.toFixed(2)}px`;
                tile.style.height = `${tileHeight.toFixed(2)}px`;
                x += tileWidth + rowGap;
            });

            y += imgHeight + overheadY + gap + best.spread;
        });
    }

    function setGallery(open) {
        body.classList.toggle('gallery-open', open);
        galleryZone.setAttribute('aria-hidden', String(!open));
        if (photosItem) photosItem.textContent = open ? 'Hide his photos' : 'View his photos';
        if (greenDot) {
            greenDot.setAttribute('aria-pressed', String(open));
            greenDot.setAttribute('aria-label', open ? 'Hide his photos' : 'View his photos');
            greenDot.title = open ? 'Hide his photos' : 'View his photos';
        }
        closeLightbox();
        if (open) {
            layoutGallery();
            requestAnimationFrame(layoutGallery);
        }
    }

    if (redDot) redDot.addEventListener('click', () => hideProfile('red'));
    if (yellowDot) yellowDot.addEventListener('click', () => hideProfile('yellow'));
    if (greenDot) greenDot.addEventListener('click', () => setGallery(!body.classList.contains('gallery-open')));
    if (restoreButton) {
        restoreButton.addEventListener('click', () => {
            if (body.classList.contains('profile-hidden')) showProfile();
        });
    }

    const showProfileItem = document.querySelector('[data-action="show-profile"]');
    if (showProfileItem) {
        showProfileItem.addEventListener('click', () => {
            showProfile();
            setGallery(false);
        });
    }
    if (photosItem) {
        photosItem.addEventListener('click', () => setGallery(!body.classList.contains('gallery-open')));
    }

    galleryGrid.querySelectorAll('.gallery-tile').forEach((tile) => {
        tile.addEventListener('click', () => {
            const image = tile.querySelector('img');
            openLightbox(
                tile.dataset.full || (image && image.src),
                tile.dataset.title || (image && image.alt) || '',
                tile.dataset.credit || '',
                image ? image.alt : ''
            );
        });
    });

    if (lightbox) {
        if (lightboxClose) lightboxClose.addEventListener('click', closeLightbox);

        lightbox.addEventListener('click', (event) => {
            if (event.target === lightbox) closeLightbox();
        });

        lightbox.addEventListener('wheel', (event) => {
            if (lightbox.hidden) return;
            event.preventDefault();
            const factor = event.deltaY < 0 ? 1.12 : 1 / 1.12;
            const next = Math.min(8, Math.max(1, scale * factor));
            if (next === scale) return;
            if (next === 1) {
                panX = 0;
                panY = 0;
            }
            scale = next;
            applyTransform();
        }, { passive: false });

        const pointerPos = (event) => ({ x: event.clientX, y: event.clientY });
        const getPointers = () => Array.from(activePointers.values());
        const pointerDistance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
        const pointerMidpoint = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 });
        const imageCenter = () => {
            if (!lightboxImage) return { x: innerWidth / 2, y: innerHeight / 2 };
            const previous = lightboxImage.style.transform;
            lightboxImage.style.transform = 'none';
            const rect = lightboxImage.getBoundingClientRect();
            lightboxImage.style.transform = previous;
            return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
        };

        function beginDrag(point) {
            dragging = true;
            startX = point.x;
            startY = point.y;
            originX = panX;
            originY = panY;
        }

        function beginPinch() {
            const [first, second] = getPointers();
            if (!first || !second) return;
            const center = imageCenter();
            const midpoint = pointerMidpoint(first, second);
            pinchStart = {
                distance: Math.max(1, pointerDistance(first, second)),
                scale,
                panX,
                panY,
                center,
                imageX: (midpoint.x - center.x - panX) / scale,
                imageY: (midpoint.y - center.y - panY) / scale
            };
            dragging = false;
        }

        lightbox.addEventListener('pointerdown', (event) => {
            if (lightbox.hidden) return;
            if (event.pointerType === 'mouse' && event.button !== 0) return;
            if (event.target.closest && event.target.closest('button')) return;
            event.preventDefault();
            const point = pointerPos(event);
            activePointers.set(event.pointerId, point);
            if (lightboxImage) lightboxImage.classList.add('is-dragging');
            try {
                lightbox.setPointerCapture(event.pointerId);
            } catch (_) {}
            if (activePointers.size === 1) beginDrag(point);
            else if (activePointers.size === 2) beginPinch();
        });

        lightbox.addEventListener('pointermove', (event) => {
            if (!activePointers.has(event.pointerId)) return;
            event.preventDefault();
            activePointers.set(event.pointerId, pointerPos(event));

            if (activePointers.size >= 2 && pinchStart) {
                const [first, second] = getPointers();
                const center = pinchStart.center;
                const midpoint = pointerMidpoint(first, second);
                const next = Math.min(8, Math.max(1,
                    pinchStart.scale * pointerDistance(first, second) / pinchStart.distance
                ));
                panX = midpoint.x - center.x - pinchStart.imageX * next;
                panY = midpoint.y - center.y - pinchStart.imageY * next;
                scale = next;
                applyTransform();
                return;
            }

            if (dragging) {
                panX = originX + event.clientX - startX;
                panY = originY + event.clientY - startY;
                applyTransform();
            }
        });

        const endPointer = (event) => {
            if (!activePointers.has(event.pointerId)) return;
            activePointers.delete(event.pointerId);
            if (lightbox.hasPointerCapture && lightbox.hasPointerCapture(event.pointerId)) {
                lightbox.releasePointerCapture(event.pointerId);
            }
            if (activePointers.size < 2) pinchStart = null;
            if (activePointers.size === 1) {
                beginDrag(getPointers()[0]);
            } else if (activePointers.size === 0) {
                dragging = false;
                if (lightboxImage) lightboxImage.classList.remove('is-dragging');
            }
        };
        lightbox.addEventListener('pointerup', endPointer);
        lightbox.addEventListener('pointercancel', endPointer);
    }

    document.addEventListener('keydown', (event) => {
        if (event.key !== 'Escape') return;
        if (lightbox && !lightbox.hidden) {
            event.preventDefault();
            closeLightbox();
        } else if (body.classList.contains('gallery-open')) {
            setGallery(false);
        }
    });

    if (typeof ResizeObserver !== 'undefined') {
        new ResizeObserver(() => {
            if (body.classList.contains('gallery-open')) layoutGallery();
        }).observe(galleryZone);
    } else {
        window.addEventListener('resize', () => {
            if (body.classList.contains('gallery-open')) layoutGallery();
        });
    }

    if (document.fonts && document.fonts.ready) {
        document.fonts.ready.then(() => {
            if (body.classList.contains('gallery-open')) layoutGallery();
        });
    }

    updateRestoreButton();
})();