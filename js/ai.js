let currentWeatherState = {
    temp: null,
    code: 0
};

let currentSituation = 'casual';

const DEFAULT_PREFECTURE = '東京都';

function getLocationStorageKey(userId) {
    return userId ? `modex_weather_pref_${userId}` : 'modex_weather_pref_guest';
}

async function getCurrentAuthUserId() {
    if (typeof supabaseClient === 'undefined' || !supabaseClient?.auth) {
        return null;
    }

    try {
        const { data, error } = await supabaseClient.auth.getUser();
        if (error || !data?.user) return null;
        return data.user.id;
    } catch (err) {
        console.warn('ログインユーザー情報の取得に失敗しました:', err);
        return null;
    }
}

async function loadSavedPrefecture() {
    const userId = await getCurrentAuthUserId();
    const storageKey = getLocationStorageKey(userId);

    try {
        const saved = localStorage.getItem(storageKey);
        if (saved && saved.trim() !== '') {
            return saved.trim();
        }
    } catch (err) {
        console.warn('保存された地域の読み込みに失敗しました:', err);
    }

    return DEFAULT_PREFECTURE;
}

async function savePrefectureForUser(prefName) {
    const cleanName = (prefName || '').trim();
    if (!cleanName) return;

    const userId = await getCurrentAuthUserId();
    const storageKey = getLocationStorageKey(userId);

    try {
        localStorage.setItem(storageKey, cleanName);
    } catch (err) {
        console.warn('地域の保存に失敗しました:', err);
    }
}

document.addEventListener('DOMContentLoaded', () => {
    const openLocationModalBtn = document.getElementById('openLocationModalBtn');
    const locationModal = document.getElementById('locationModal');
    const modalCancelBtn = document.getElementById('modalCancelBtn');
    const modalSubmitBtn = document.getElementById('modalSubmitBtn');
    const modalCityInput = document.getElementById('modalCityInput');
    const situationSelect = document.getElementById('situationSelect');

    loadSavedPrefecture().then((savedPref) => {
        fetchWeatherByPrefecture(savedPref);
    });

    if (openLocationModalBtn && locationModal) {
        openLocationModalBtn.addEventListener('click', () => {
            locationModal.classList.add('is-active');
            if (modalCityInput) {
                modalCityInput.value = "";
                modalCityInput.focus();
                modalCityInput.style.borderColor = "#d1d5db";
            }
        });
    }

    const closeLocationModal = () => {
        if (locationModal) locationModal.classList.remove('is-active');
    };

    if (modalCancelBtn) modalCancelBtn.addEventListener('click', closeLocationModal);
    if (locationModal) {
        locationModal.addEventListener('click', (e) => {
            if (e.target === locationModal) closeLocationModal();
        });
    }

    if (modalSubmitBtn && modalCityInput) {
        modalSubmitBtn.addEventListener('click', async () => {
            const prefName = modalCityInput.value.trim();
            if (prefName !== "") {
                const displayName = await fetchWeatherByPrefecture(prefName);
                if (displayName) {
                    await savePrefectureForUser(displayName);
                }
                closeLocationModal();
            } else {
                modalCityInput.style.borderColor = "#ef4444";
            }
        });

        modalCityInput.addEventListener('keypress', (e) => {
            if (e.key === 'Enter') {
                modalSubmitBtn.click();
            }
        });

        modalCityInput.addEventListener('input', () => {
            modalCityInput.style.borderColor = "#d1d5db";
        });
    }

    if (situationSelect) {
        currentSituation = situationSelect.value || 'casual';
        situationSelect.addEventListener('change', (e) => {
            currentSituation = e.target.value || 'casual';
            if (typeof window.refreshRecommendedCoords === 'function') {
                window.refreshRecommendedCoords();
            }
        });
    }
});

function fetchWeatherByPrefecture(rawInput) {
    const tempElement = document.getElementById('weatherTemp');
    const locationNameEl = document.getElementById('locationName');

    if (tempElement) tempElement.textContent = '...';

    const prefName = rawInput.trim();

    let displayName = prefName;
    if (prefName === "北海道") {
        displayName = "北海道";
    } else if (prefName === "東京" || prefName === "東京都") {
        displayName = "東京都";
    } else if (prefName === "京都" || prefName === "京都府") {
        displayName = "京都府";
    } else if (prefName === "大阪" || prefName === "大阪府") {
        displayName = "大阪府";
    } else {
        if (!/[都道府県]$/.test(prefName)) {
            displayName = prefName + "県";
        }
    }

    const prefToEnglish = {
        "北海道": "Hokkaido", "青森": "Aomori", "青森県": "Aomori", "岩手": "Iwate", "岩手県": "Iwate",
        "宮城": "Miyagi", "宮城県": "Miyagi", "秋田": "Akita", "秋田県": "Akita",
        "山形": "Yamagata", "山形県": "Yamagata", "福島": "Fukushima", "福島県": "Fukushima",
        "茨城": "Ibaraki", "茨城県": "Ibaraki", "栃木": "Tochigi", "栃木県": "Tochigi",
        "群馬": "Gunma", "群馬県": "Gunma", "埼玉": "Saitama", "埼玉県": "Saitama",
        "千葉": "Chiba", "千葉県": "Chiba", "東京": "Tokyo", "東京都": "Tokyo",
        "神奈川": "Kanagawa", "神奈川県": "Kanagawa", "新潟": "Niigata", "新潟県": "Niigata",
        "富山": "Toyama", "富山県": "Toyama", "石川": "Ishikawa", "石川県": "Ishikawa",
        "福井": "Fukui", "福井県": "Fukui", "山梨": "Yamanashi", "山梨県": "Yamanashi",
        "長野": "Nagano", "長野県": "Nagano", "岐阜": "Gifu", "岐阜県": "Gifu",
        "静岡": "Shizuoka", "静岡県": "Shizuoka", "愛知": "Aichi", "愛知県": "Aichi",
        "三重": "Mie", "三重県": "Mie", "滋賀": "Shiga", "滋賀県": "Shiga",
        "京都": "Kyoto", "京都府": "Kyoto", "大阪": "Osaka", "大阪府": "Osaka",
        "兵庫": "Hyogo", "兵庫県": "Hyogo", "奈良": "Nara", "奈良県": "Nara",
        "和歌山": "Wakayama", "和歌山県": "Wakayama", "鳥取": "Tottori", "鳥取県": "Tottori",
        "島根": "Shimane", "島根県": "Shimane", "岡山": "Okayama", "岡山県": "Okayama",
        "広島": "Hiroshima", "広島県": "Hiroshima", "山口": "Yamaguchi", "山口県": "Yamaguchi",
        "徳島": "Tokushima", "徳島県": "Tokushima", "香川": "Kagawa", "香川県": "Kagawa",
        "愛媛": "Ehime", "愛媛県": "Ehime", "高知": "Kochi", "高知県": "Kochi",
        "福岡": "Fukuoka", "福岡県": "Fukuoka", "佐賀": "Saga", "佐賀県": "Saga",
        "長崎": "Nagasaki", "長崎県": "Nagasaki", "熊本": "Kumamoto", "熊本県": "Kumamoto",
        "大分": "Oita", "大分県": "Oita", "宮崎": "Miyazaki", "宮崎県": "Miyazaki",
        "鹿児島": "Kagoshima", "鹿児島県": "Kagoshima", "沖縄": "Okinawa", "沖縄県": "Okinawa"
    };

    const searchName = prefToEnglish[prefName] || prefToEnglish[displayName] || prefName;
    const geocodeUrl = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(searchName)}&count=1&language=ja`;

    return fetch(geocodeUrl)
        .then(response => response.json())
        .then(data => {
            if (data && data.results && data.results.length > 0) {
                const location = data.results[0];
                if (locationNameEl) locationNameEl.textContent = displayName;
                getWeather(location.latitude, location.longitude);
                return displayName;
            } else {
                if (tempElement) tempElement.textContent = '見つかりません';
                return null;
            }
        })
        .catch(error => {
            console.error('位置情報の検索に失敗しました:', error);
            if (tempElement) tempElement.textContent = 'エラー';
            return null;
        });
}

function getWeather(lat, lon) {
    const apiUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,weather_code`;

    fetch(apiUrl)
        .then(res => res.json())
        .then(data => {
            if (data && data.current) {
                const temp = Math.round(data.current.temperature_2m);
                const code = data.current.weather_code;
                const tempElement = document.getElementById('weatherTemp');
                if (tempElement) tempElement.textContent = `${temp}°C`;
                updateWeatherSVG(code);

                currentWeatherState = { temp, code };
                if (typeof window.refreshRecommendedCoords === 'function') {
                    window.refreshRecommendedCoords();
                }
            }
        });
}

function updateWeatherSVG(code) {
    const iconContainer = document.getElementById('weatherIconContainer');
    const textEl = document.getElementById('weatherText');
    let svgContent = '';
    let text = '晴れ';

    if (code === 0) {
        text = '晴れ';
        svgContent = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="color: #f59e0b;"><circle cx="12" cy="12" r="5"></circle><line x1="12" y1="1" x2="12" y2="3"></line><line x1="12" y1="21" x2="12" y2="23"></line><line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line><line x1="1" y1="12" x2="3" y2="12"></line><line x1="21" y1="12" x2="23" y2="12"></line><line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line></svg>`;
    } else if (code === 1 || code === 2) {
        text = '晴れ時々くもり';
        svgContent = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="color: #f59e0b;"><path d="M12 2v2"></path><path d="m4.93 4.93 1.41 1.41"></path><path d="M20 12h2"></path><path d="m19.07 4.93-1.41 1.41"></path><path d="M15.947 12.65a4 4 0 0 0-5.925-4.128"></path><path d="M13 22H7a5 5 0 1 1 4.9-6H13a3 3 0 0 1 0 6Z" style="color: #64748b;"></path></svg>`;
    } else if (code === 3) {
        text = 'くもり';
        svgContent = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="color: #64748b;"><path d="M18 10h-1.26A8 8 0 1 0 9 20h9a5 5 0 0 0 0-10z"></path></svg>`;
    } else if (code === 45 || code === 48) {
        text = '霧';
        svgContent = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="color: #94a3b8;"><path d="M4 14h16"></path><path d="M4 18h16"></path><path d="M6 10h12"></path><path d="M8 6h8"></path></svg>`;
    } else if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) {
        text = code >= 63 ? '強い雨' : '雨';
        svgContent = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="color: #3b82f6;"><line x1="16" y1="13" x2="16" y2="21"></line><line x1="8" y1="13" x2="8" y2="21"></line><line x1="12" y1="15" x2="12" y2="23"></line><path d="M20 16.58A5 5 0 0 0 18 7h-1.26A8 8 0 1 0 4 15.25"></path></svg>`;
    } else if ((code >= 71 && code <= 77) || code === 85 || code === 86) {
        text = '雪';
        svgContent = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="color: #0ea5e9;"><path d="M20 17.58A5 5 0 0 0 18 8h-1.26A8 8 0 1 0 4 16.25"></path><line x1="8" y1="16" x2="8.01" y2="16"></line><line x1="16" y1="16" x2="16.01" y2="16"></line><line x1="12" y1="19" x2="12.01" y2="19"></line><line x1="12" y1="14" x2="12.01" y2="14"></line></svg>`;
    } else if (code >= 95) {
        text = '雷雨';
        svgContent = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="color: #eab308;"><path d="M19 16.9A5 5 0 0 0 18 7h-1.26a8 8 0 1 0-11.62 9"></path><polyline points="13 11 9 17 15 17 11 23"></polyline></svg>`;
    } else {
        text = '晴れ';
        svgContent = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="color: #f59e0b;"><circle cx="12" cy="12" r="5"></circle></svg>`;
    }

    if (iconContainer) iconContainer.innerHTML = svgContent;
    if (textEl) textEl.textContent = `今日の天気に合わせる
    （${text}）`;
}

document.addEventListener('DOMContentLoaded', () => {
    const carousel = document.getElementById('otherCoordsCarousel');
    const prevBtn = document.querySelector('.carousel-prev');
    const nextBtn = document.querySelector('.carousel-next');

    if (carousel && prevBtn && nextBtn) {
        nextBtn.addEventListener('click', () => {
            carousel.scrollBy({ left: 200, behavior: 'smooth' });
        });

        prevBtn.addEventListener('click', () => {
            carousel.scrollBy({ left: -200, behavior: 'smooth' });
        });
    }
});

document.addEventListener('DOMContentLoaded', () => {
    const prevBtn = document.getElementById('coordPrevBtn');
    const nextBtn = document.getElementById('coordNextBtn');
    const pageCountEl = document.getElementById('coordPageCount');
    const mediaImgs = document.querySelectorAll('.coord-sub-grid .coord-media-img');
    const adviceCommentEl = document.getElementById('aiAdviceComment');
    const advicePointsEl = document.getElementById('aiAdvicePoints');
    const carouselEl = document.getElementById('otherCoordsCarousel');
    const saveCoordBtn = document.getElementById('saveCoordBtn');

    const baseSecondary = typeof secondaryCoords !== 'undefined' ? secondaryCoords : [];
    const savedCoordSignatures = new Set();

    function buildSignatureFromPaths({
        tops_path = null,
        outer_path = null,
        bottoms_path = null,
        accessory_path = null,
        shoes_path = null
    }) {
        return [
            tops_path || '',
            outer_path || '',
            bottoms_path || '',
            accessory_path || '',
            shoes_path || ''
        ].join('|');
    }

    function buildSignatureFromSlots(slots) {
        if (!slots) return '';
        return buildSignatureFromPaths({
            tops_path: slots.tops?.image_path || null,
            outer_path: slots.outer?.image_path || null,
            bottoms_path: slots.bottoms?.image_path || null,
            accessory_path: slots.accessory?.image_path || null,
            shoes_path: slots.shoes?.image_path || null
        });
    }

    async function loadExistingCoordinateSignatures() {
        if (typeof supabaseClient === 'undefined' || !supabaseClient?.auth) return;

        try {
            const { data: userData, error: userError } = await supabaseClient.auth.getUser();
            if (userError || !userData?.user) return;

            const { data, error } = await supabaseClient
                .from('coordinates')
                .select('tops_path, outer_path, bottoms_path, accessory_path, shoes_path')
                .eq('user_id', userData.user.id);

            if (error || !data) return;

            savedCoordSignatures.clear();
            data.forEach((row) => {
                savedCoordSignatures.add(buildSignatureFromPaths(row));
            });
        } catch (err) {
            console.error('既存コーデの取得エラー:', err);
        }
    }

    function syncSaveButtonState() {
        if (!saveCoordBtn) return;
        const labelSpan = saveCoordBtn.querySelector('span');
        const currentCoord = recommendedCoords[currentIndex];

        if (!currentCoord?.slots) {
            saveCoordBtn.disabled = true;
            saveCoordBtn.classList.remove('is-saved');
            if (labelSpan) labelSpan.textContent = '保存';
            return;
        }

        const sig = buildSignatureFromSlots(currentCoord.slots);
        const hasAnyPath = sig.split('|').some(Boolean);

        if (!hasAnyPath) {
            saveCoordBtn.disabled = true;
            saveCoordBtn.classList.remove('is-saved');
            if (labelSpan) labelSpan.textContent = '保存';
            return;
        }

        const isAlreadySaved = savedCoordSignatures.has(sig);
        saveCoordBtn.disabled = isAlreadySaved;
        saveCoordBtn.classList.toggle('is-saved', isAlreadySaved);
        if (labelSpan) {
            labelSpan.textContent = isAlreadySaved ? '保存済み' : '保存';
        }
    }

    async function getRecommendedList() {
        if (typeof buildRecommendedCoords === 'function') {
            return await buildRecommendedCoords(
                currentWeatherState.temp,
                currentWeatherState.code,
                7,
                currentSituation
            );
        }
        return [];
    }

    let recommendedCoords = [...baseSecondary];
    let currentIndex = 0;

    function setLoadingState(isLoading) {
        if (isLoading) {
            if (saveCoordBtn) saveCoordBtn.disabled = true;

            if (mediaImgs[0]) {
                const parent = mediaImgs[0].parentElement;
                const existingGrid = parent ? parent.querySelector('.ai-coord-five-grid, .ai-coord-collage, .ai-coord-loading') : null;
                if (existingGrid) existingGrid.remove();

                if (parent) {
                    mediaImgs[0].style.display = 'none';
                    const loadingBox = document.createElement('div');
                    loadingBox.className = 'ai-coord-loading';
                    parent.insertBefore(loadingBox, mediaImgs[0]);
                }
            }

            if (mediaImgs.length >= 2 && mediaImgs[1]) {
                mediaImgs[1].removeAttribute('src');
                mediaImgs[1].classList.add('is-loading');
            }
        } else {
            if (mediaImgs[0]) {
                const parent = mediaImgs[0].parentElement;
                const loadingBox = parent ? parent.querySelector('.ai-coord-loading') : null;
                if (loadingBox) loadingBox.remove();
            }

            if (mediaImgs.length >= 2 && mediaImgs[1]) {
                mediaImgs[1].classList.remove('is-loading');
            }
        }
    }

    function updateActiveMiniCard(index) {
        if (!carouselEl) return;
        const cards = carouselEl.querySelectorAll('.mini-coord-card');
        cards.forEach((card, i) => {
            card.classList.toggle('is-active', i === index);
        });
    }

    function renderMiniCards() {
        if (!carouselEl) return;
        carouselEl.innerHTML = '';

        recommendedCoords.forEach((coord, i) => {
            const card = document.createElement('div');
            card.className = 'mini-coord-card';

            const slots = coord.slots;
            const hasSlotItems = slots && Object.values(slots).some(Boolean);

            if (hasSlotItems) {
                const grid = document.createElement('div');
                grid.className = 'mini-coord-five-grid';

                const slotConfigs = [
                    { key: 'tops', className: 'slot-tops', label: 'トップス' },
                    { key: 'outer', className: 'slot-outer', label: 'アウター' },
                    { key: 'bottoms', className: 'slot-bottoms', label: 'ボトムス' },
                    { key: 'accessory', className: 'slot-accessory', label: 'アクセサリー' },
                    { key: 'shoes', className: 'slot-shoes', label: 'シューズ' }
                ];

                slotConfigs.forEach(({ key, className, label }) => {
                    const slotEl = document.createElement('div');
                    slotEl.className = `mini-coord-slot ${className}`;

                    const item = slots[key];
                    if (item && item.imageUrl) {
                        const img = document.createElement('img');
                        img.src = item.imageUrl;
                        img.alt = item.item_name || label;
                        slotEl.appendChild(img);
                    }

                    grid.appendChild(slotEl);
                });

                card.appendChild(grid);
            } else {
                const img = document.createElement('img');
                img.src = coord.miniImg || coord.coordImg;
                img.alt = `コーデ${i + 1}`;
                card.appendChild(img);
            }

            card.addEventListener('click', () => {
                currentIndex = i;
                renderCoord(currentIndex);
            });

            carouselEl.appendChild(card);
        });
    }

    function renderLeftCoordMedia(coord) {
        const leftTarget = mediaImgs[0];
        if (!leftTarget) return;

        const parent = leftTarget.parentElement;
        const existingGrid = parent ? parent.querySelector('.ai-coord-five-grid, .ai-coord-collage') : null;
        if (existingGrid) existingGrid.remove();

        const slots = coord.slots;
        const hasSlotItems = slots && Object.values(slots).some(Boolean);

        if (hasSlotItems && parent) {
            leftTarget.style.display = 'none';

            const grid = document.createElement('div');
            grid.className = 'ai-coord-five-grid';

            const slotConfigs = [
                { key: 'tops', className: 'slot-tops', label: 'トップス' },
                { key: 'outer', className: 'slot-outer', label: 'アウター' },
                { key: 'bottoms', className: 'slot-bottoms', label: 'ボトムス' },
                { key: 'accessory', className: 'slot-accessory', label: 'アクセサリー' },
                { key: 'shoes', className: 'slot-shoes', label: 'シューズ' }
            ];

            slotConfigs.forEach(({ key, className, label }) => {
                const slotEl = document.createElement('div');
                slotEl.className = `ai-coord-slot ${className}`;

                const item = slots[key];
                if (item && item.imageUrl) {
                    const img = document.createElement('img');
                    img.src = item.imageUrl;
                    img.alt = item.item_name || label;
                    slotEl.appendChild(img);
                }

                grid.appendChild(slotEl);
            });

            parent.insertBefore(grid, leftTarget);
        } else {
            leftTarget.style.display = 'block';
            leftTarget.src = coord.coordImg;
            leftTarget.alt = coord.coordAlt;
        }
    }

    function renderCoord(index) {
        const coord = recommendedCoords[index];
        if (!coord) return;

        setLoadingState(false);
        renderLeftCoordMedia(coord);

        if (mediaImgs.length >= 2) {
            mediaImgs[1].src = coord.tryOnImg;
            mediaImgs[1].alt = coord.tryOnAlt;
        }

        if (pageCountEl) {
            pageCountEl.textContent = `${index + 1}/${recommendedCoords.length}`;
        }

        if (adviceCommentEl) {
            adviceCommentEl.textContent = coord.comment;
        }

        if (advicePointsEl) {
            advicePointsEl.innerHTML = '';
            coord.points.forEach((pointText) => {
                const li = document.createElement('li');
                li.className = 'advice-point-item';

                const badge = document.createElement('span');
                badge.className = 'check-badge';
                badge.textContent = '✓';

                const span = document.createElement('span');
                span.textContent = pointText;

                li.appendChild(badge);
                li.appendChild(span);
                advicePointsEl.appendChild(li);
            });
        }

        updateActiveMiniCard(index);
        syncSaveButtonState();
    }

    window.refreshRecommendedCoords = async function () {
        setLoadingState(true);
        await loadExistingCoordinateSignatures();
        recommendedCoords = await getRecommendedList();
        if (recommendedCoords.length === 0) return;
        if (currentIndex >= recommendedCoords.length) {
            currentIndex = 0;
        }
        renderMiniCards();
        renderCoord(currentIndex);
    };

    if (prevBtn) {
        prevBtn.addEventListener('click', () => {
            if (recommendedCoords.length === 0) return;
            currentIndex = (currentIndex - 1 + recommendedCoords.length) % recommendedCoords.length;
            renderCoord(currentIndex);
        });
    }

    if (nextBtn) {
        nextBtn.addEventListener('click', () => {
            if (recommendedCoords.length === 0) return;
            currentIndex = (currentIndex + 1) % recommendedCoords.length;
            renderCoord(currentIndex);
        });
    }

    if (saveCoordBtn) {
        saveCoordBtn.addEventListener('click', async () => {
            if (saveCoordBtn.disabled) return;

            const currentCoord = recommendedCoords[currentIndex];
            if (!currentCoord || !currentCoord.slots) return;

            const slots = currentCoord.slots;
            const payload = {
                tops_path: slots.tops?.image_path || null,
                outer_path: slots.outer?.image_path || null,
                bottoms_path: slots.bottoms?.image_path || null,
                accessory_path: slots.accessory?.image_path || null,
                shoes_path: slots.shoes?.image_path || null,
                is_favorite: false
            };

            const sig = buildSignatureFromPaths(payload);
            const hasAnyPath = sig.split('|').some(Boolean);
            if (!hasAnyPath || savedCoordSignatures.has(sig)) {
                syncSaveButtonState();
                return;
            }

            if (typeof supabaseClient === 'undefined' || !supabaseClient?.auth) {
                alert('データベース接続が見つかりません。');
                return;
            }

            const labelSpan = saveCoordBtn.querySelector('span');

            try {
                saveCoordBtn.disabled = true;
                if (labelSpan) labelSpan.textContent = '保存中...';

                const { data: userData, error: userError } = await supabaseClient.auth.getUser();
                if (userError || !userData?.user) {
                    throw new Error('ログイン情報を取得できません。');
                }

                const { error: insertError } = await supabaseClient
                    .from('coordinates')
                    .insert({
                        user_id: userData.user.id,
                        ...payload
                    });

                if (insertError) throw insertError;

                savedCoordSignatures.add(sig);
                syncSaveButtonState();
            } catch (error) {
                console.error('AIコーデ保存エラー:', error);
                alert('コーデの保存に失敗しました。');
                saveCoordBtn.disabled = false;
                if (labelSpan) labelSpan.textContent = '保存';
            }
        });
    }

    setLoadingState(true);
    renderMiniCards();
    window.refreshRecommendedCoords();
});