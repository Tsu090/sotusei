document.addEventListener('DOMContentLoaded', () => {

    const COORD_STORAGE_KEY = 'savedCoordinatesByCard';
    let selectedCoordCard = null;

    /* ==========================================
     * 1. コーデグリッドのホイール操作を横スクロールに変換
     * ========================================== */
    const outfitGrids = document.querySelectorAll('.outfit-grid');
    outfitGrids.forEach(grid => {
        grid.addEventListener('wheel', (e) => {
            if (e.deltaY !== 0) {
                e.preventDefault();
                grid.scrollLeft += e.deltaY;
            }
        }, { passive: false });
    });


    /* ==========================================
     * 2. お気に入りボタンの切り替え処理（.coord-card用）
     * ========================================== */
    function bindFavoriteEvent(card) {
        const button = card?.querySelector('.favorite-btn');
        if (!button || button.dataset.favBound === 'true') return;
        button.dataset.favBound = 'true';

        button.addEventListener('click', (e) => {
            e.stopPropagation();
            const isFavorite = card.getAttribute('data-favorite') === 'true';
            if (isFavorite) {
                card.setAttribute('data-favorite', 'false');
                card.classList.remove('favorited');
            } else {
                card.setAttribute('data-favorite', 'true');
                card.classList.add('favorited');
            }
        });
    }

    document.querySelectorAll('.coord-card').forEach(card => {
        bindFavoriteEvent(card);
    });


    /* ==========================================
     * 3. Myコーデ専用のシーズン＆お気に入りフィルター
     * ========================================== */
    const outfitFilter = document.querySelector('.outfit-title-filter select');

    if (outfitFilter) {
        const applyOutfitFilter = () => {
            const filterType = outfitFilter.value;
            const currentCards = document.querySelectorAll('.coord-card');

            currentCards.forEach(card => {
                const isFavorite = card.getAttribute('data-favorite') === 'true';
                const season = card.getAttribute('data-season');

                if (filterType === 'all') {
                    card.classList.remove('hidden');
                } else if (filterType === 'favorite') {
                    card.classList.toggle('hidden', !isFavorite);
                } else {
                    card.classList.toggle('hidden', season !== filterType);
                }
            });
        };

        outfitFilter.addEventListener('change', applyOutfitFilter);
        applyOutfitFilter();
    }


    /* ==========================================
     * 4. コーデ編集ドロアー内の「服のフィルター」
     * ========================================== */
    if (typeof initCategoryFilter === 'function') {
        initCategoryFilter('drawerCategoryFilter', '#drawerGrid .item-card', 'all');
    }


    /* ==========================================
     * 5. コーデボード（スロット）を初期状態に戻す関数
     * ========================================== */
    const resetCoordBoard = () => {
        document.querySelectorAll('.coord-item-slot').forEach(slot => {
            slot.innerHTML = '';
            slot.classList.remove('has-item');
        });
    };


    /* ==========================================
     * 6. モーダル・ドロアーの開閉およびリセット処理
     * ========================================== */
    const coordModal = document.querySelector('.coord-detail-modal-overlay');
    const cancelBtn = document.getElementById('coordModalCancelBtn');

    if (cancelBtn && coordModal) {
        cancelBtn.addEventListener('click', () => {
            coordModal.classList.remove('is-active');
            resetCoordBoard();
        });
    }

    if (coordModal) {
        coordModal.addEventListener('click', (e) => {
            if (e.target === coordModal) {
                coordModal.classList.remove('is-active');
                resetCoordBoard();
            }
        });
    }

    const openDrawerBtn = document.getElementById('openDrawerBtn');
    const coordDrawer = document.querySelector('.coord-drawer');
    const closeBtn = document.querySelector('.coord-close-btn');

    if (openDrawerBtn && coordDrawer) {
        openDrawerBtn.addEventListener('click', () => {
            selectedCoordCard = null; // 新規追加モードにする
            resetCoordBoard();
            coordDrawer.classList.add('is-open');
        });
    }

    if (closeBtn && coordDrawer) {
        closeBtn.addEventListener('click', () => {
            coordDrawer.classList.remove('is-open');
        });
    }

    if (coordDrawer) {
        coordDrawer.addEventListener('click', (e) => {
            if (e.target === coordDrawer) {
                coordDrawer.classList.remove('is-open');
                resetCoordBoard();
            }
        });
    }


    /* ==========================================
     * 7. 服一覧（#drawerGrid）のホイール横スクロール
     * ========================================== */
    const drawerGrid = document.getElementById('drawerGrid');
    if (drawerGrid) {
        drawerGrid.addEventListener('wheel', (e) => {
            if (e.deltaY !== 0) {
                e.preventDefault();
                drawerGrid.scrollLeft += e.deltaY;
            }
        }, { passive: false });
    }


    // ==========================================
    // クローゼットの服をコーデ画面に表示
    // ==========================================
    function convertCoordCategory(category) {
        const categoryMap = {
            'トップス': 'tops',
            'tops': 'tops',
            'ボトムス': 'bottoms',
            'bottoms': 'bottoms',
            'アウター': 'outer',
            'outer': 'outer',
            'outerwear': 'outer',
            'アクセサリー': 'accessory',
            'accessory': 'accessory',
            'シューズ': 'shoes',
            'shoes': 'shoes'
        };

        return categoryMap[category?.trim()] || null;
    }

    async function loadCoordClothingItems() {
        try {
            const { data: userData, error: userError } =
                await supabaseClient.auth.getUser();

            if (userError || !userData.user) {
                throw new Error('ログイン情報を取得できません。');
            }

            const { data, error } = await supabaseClient
                .from('clothing_items')
                .select('*')
                .eq('user_id', userData.user.id)
                .order('created_at', { ascending: false });

            if (error) throw error;

            if (!drawerGrid) return;
            drawerGrid.innerHTML = '';

            for (const item of data) {
                const category = convertCoordCategory(item.category);
                if (!category) continue;

                const { data: imageData, error: imageError } =
                    await supabaseClient
                        .storage
                        .from('clothing-images')
                        .createSignedUrl(item.image_path, 3600);

                if (imageError) {
                    console.error('画像取得エラー:', imageError);
                    continue;
                }

                const card = document.createElement('div');
                card.className = 'item-card';
                card.dataset.itemId = item.id;
                card.dataset.category = category;
                card.dataset.favorite = String(item.is_favorite);
                card.dataset.imagePath = item.image_path;

                if (item.is_favorite) {
                    card.classList.add('favorited');
                }

                const imageWrapper = document.createElement('div');
                imageWrapper.className = 'image-wrapper';

                const img = document.createElement('img');
                img.src = imageData.signedUrl;
                img.alt = item.item_name || '服の画像';

                imageWrapper.appendChild(img);

                const favoriteBtn = document.createElement('button');
                favoriteBtn.type = 'button';
                favoriteBtn.className = 'favorite-btn';
                favoriteBtn.textContent = '♥';

                card.appendChild(imageWrapper);
                card.appendChild(favoriteBtn);

                drawerGrid.appendChild(card);
            }

        } catch (error) {
            console.error('コーデ画面の服取得エラー:', error);
        }
    }

    loadCoordClothingItems();


    /* ==========================================
     * 8. ボード（スロット）をクリックしたら服が戻る処理
     * ========================================== */
    const itemSlots = document.querySelectorAll('.coord-item-slot');
    itemSlots.forEach(slot => {
        slot.addEventListener('click', () => {
            slot.innerHTML = '';
            slot.classList.remove('has-item');
        });
    });


    /* ==========================================
     * 9. 服カードをクリックしたとき、対応するスロットに配置する処理
     * ========================================== */
    if (drawerGrid) {
        drawerGrid.addEventListener('click', (e) => {
            if (e.target.closest('.favorite-btn')) {
                return;
            }

            const card = e.target.closest('.item-card');
            if (!card) return;

            const category = card.dataset.category;
            const cardImg = card.querySelector('.image-wrapper img');
            if (!cardImg) return;

            const imgSrc = cardImg.src;

            const slotMap = {
                tops: '.coord-item-slot.item-top',
                outer: '.coord-item-slot.item-outer',
                bottoms: '.coord-item-slot.item-bottom',
                accessory: '.coord-item-slot.item-accessory',
                shoes: '.coord-item-slot.item-shoes'
            };

            const targetSlot = document.querySelector(slotMap[category]);
            if (!targetSlot) return;

            targetSlot.innerHTML = '';

            const selectedImg = document.createElement('img');
            selectedImg.src = imgSrc;
            selectedImg.alt = 'selected item';
            selectedImg.dataset.imagePath = card.dataset.imagePath;

            targetSlot.appendChild(selectedImg);
            targetSlot.classList.add('has-item');
        });
    }


    /* ==========================================
     * 10. Myコーデ一覧のカード管理・復元・新規作成
     * ========================================== */
    function restoreCoordBoard(savedCoord) {
        resetCoordBoard();

        const slotMap = {
            tops: '.coord-item-slot.item-top',
            outer: '.coord-item-slot.item-outer',
            bottoms: '.coord-item-slot.item-bottom',
            accessory: '.coord-item-slot.item-accessory',
            shoes: '.coord-item-slot.item-shoes'
        };

        Object.entries(slotMap).forEach(([category, selector]) => {
            const savedItem = savedCoord[category];
            if (!savedItem) return;

            const slot = document.querySelector(selector);
            if (!slot) return;

            const img = document.createElement('img');
            img.alt = category;

            if (savedItem.path) {
                img.dataset.imagePath = savedItem.path;
            }

            img.src = savedItem.src || '';

            slot.appendChild(img);
            slot.classList.add('has-item');

            if (savedItem.path) {
                supabaseClient.storage
                    .from('clothing-images')
                    .createSignedUrl(savedItem.path, 3600)
                    .then(({ data, error }) => {
                        if (!error && data?.signedUrl) {
                            img.src = data.signedUrl;
                        }
                    })
                    .catch(error => {
                        console.error('画像の再取得エラー:', error);
                    });
            }
        });
    }

    async function renderCoordCard(card, savedCoord) {
        const oldPreview = card.querySelector('.saved-coordinate-preview');
        if (oldPreview) {
            oldPreview.remove();
        }

        const preview = document.createElement('div');
        preview.className = 'saved-coordinate-preview';

        const categories = [
            'tops',
            'outer',
            'bottoms',
            'accessory',
            'shoes'
        ];

        for (const category of categories) {
            const savedItem = savedCoord[category];
            if (!savedItem) continue;

            const img = document.createElement('img');
            img.alt = category;
            preview.appendChild(img);

            if (savedItem.path) {
                const { data, error } = await supabaseClient.storage
                    .from('clothing-images')
                    .createSignedUrl(savedItem.path, 3600);

                if (!error && data?.signedUrl) {
                    img.src = data.signedUrl;
                }
            } else if (savedItem.src) {
                img.src = savedItem.src;
            }
        }

        const favoriteBtn = card.querySelector('.favorite-btn');
        if (favoriteBtn) {
            card.insertBefore(preview, favoriteBtn);
        } else {
            card.appendChild(preview);
        }

        card.classList.add('has-saved-coordinate');
    }

    function bindCardClickEvent(card) {
        if (!card || card.dataset.clickBound === 'true') return;
        card.dataset.clickBound = 'true';

        card.addEventListener('click', (e) => {
            if (e.target.closest('.favorite-btn')) return;
            if (document.body.classList.contains('is-select-mode')) return;

            selectedCoordCard = card;

            const cards = Array.from(document.querySelectorAll('.outfit-grid .coord-card'));
            const cardIndex = cards.indexOf(card);

            const savedData = JSON.parse(
                localStorage.getItem(COORD_STORAGE_KEY) || '{}'
            );

            if (cardIndex !== -1 && savedData[cardIndex]) {
                restoreCoordBoard(savedData[cardIndex]);
            } else {
                resetCoordBoard();
            }

            if (coordDrawer) {
                coordDrawer.classList.add('is-open');
            }
        });
    }

    // 0枚になっても新しく作れるカード生成関数
    function createNewCoordCard() {
        const outfitGrid = document.getElementById('outfitGrid') || document.querySelector('.outfit-grid');
        if (!outfitGrid) return null;

        const template = outfitGrid.querySelector('.coord-card');
        let card;

        if (template) {
            card = template.cloneNode(true);
            card.removeAttribute('data-fav-bound');
            card.removeAttribute('data-click-bound');
            card.querySelectorAll('[data-fav-bound]').forEach(el => el.removeAttribute('data-fav-bound'));

            const imageWrapper = card.querySelector('.image-wrapper');
            if (imageWrapper) {
                const oldImg = imageWrapper.querySelector('img');
                if (oldImg) oldImg.remove();
            }
            const oldPreview = card.querySelector('.saved-coordinate-preview');
            if (oldPreview) oldPreview.remove();
        } else {
            // カードが0枚でもゼロから作れるようにする
            card = document.createElement('div');
            card.className = 'coord-card';

            const imageWrapper = document.createElement('div');
            imageWrapper.className = 'image-wrapper';

            const favoriteBtn = document.createElement('button');
            favoriteBtn.type = 'button';
            favoriteBtn.className = 'favorite-btn';
            favoriteBtn.setAttribute('aria-label', 'お気に入り');
            favoriteBtn.innerHTML = `
                <svg class="heart-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                    <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"></path>
                </svg>
            `;

            card.appendChild(imageWrapper);
            card.appendChild(favoriteBtn);
        }

        card.classList.remove('hidden', 'favorited', 'has-saved-coordinate', 'is-selected');
        card.dataset.favorite = 'false';
        card.dataset.season = 'spring';

        bindFavoriteEvent(card);
        bindCardClickEvent(card);

        outfitGrid.appendChild(card);
        return card;
    }

    function updateCoordCount() {
        const itemCountEl = document.querySelector('.outfit-section .item-count');
        if (itemCountEl) {
            const remainingCount = document.querySelectorAll('.outfit-grid .coord-card').length;
            itemCountEl.textContent = `${remainingCount} items`;
        }
    }

    async function restoreAddedCoordCards() {
        const savedList = JSON.parse(
            localStorage.getItem('savedCoordinateList') || '[]'
        );

        for (const savedCoord of savedList) {
            const card = createNewCoordCard();
            if (card) {
                await renderCoordCard(card, savedCoord);
            }
        }
    }

    function restoreSavedCoordinates() {
        const savedData = JSON.parse(
            localStorage.getItem(COORD_STORAGE_KEY) || '{}'
        );
        const currentCards = document.querySelectorAll('.outfit-grid .coord-card');

        currentCards.forEach((card, index) => {
            if (savedData[index]) {
                renderCoordCard(card, savedData[index]);
            }
        });
    }

    document.querySelectorAll('.outfit-grid .coord-card').forEach(card => {
        bindCardClickEvent(card);
    });

    restoreSavedCoordinates();
    restoreAddedCoordCards().then(() => {
        updateCoordCount();
    });


    /* ==========================================
     * 11. コーデを保存して一覧に追加する
     * ========================================== */
    const saveButton = document.querySelector('.save-btn');

    if (saveButton) {
        saveButton.addEventListener('click', async () => {
            const currentCoord = {
                tops: null,
                outer: null,
                bottoms: null,
                accessory: null,
                shoes: null
            };

            const slotMap = {
                tops: '.coord-item-slot.item-top',
                outer: '.coord-item-slot.item-outer',
                bottoms: '.coord-item-slot.item-bottom',
                accessory: '.coord-item-slot.item-accessory',
                shoes: '.coord-item-slot.item-shoes'
            };

            Object.entries(slotMap).forEach(([category, selector]) => {
                const img = document.querySelector(`${selector} img`);
                if (!img) return;

                currentCoord[category] = {
                    path: img.dataset.imagePath || null,
                    src: img.src
                };
            });

            const hasAnyItem = Object.values(currentCoord)
                .some(item => item !== null);

            if (!hasAnyItem) {
                console.log('服が選択されていません。');
                return;
            }

            if (selectedCoordCard) {
                const cards = Array.from(
                    document.querySelectorAll('.outfit-grid .coord-card')
                );
                const cardIndex = cards.indexOf(selectedCoordCard);
                if (cardIndex === -1) return;

                const savedData = JSON.parse(
                    localStorage.getItem(COORD_STORAGE_KEY) || '{}'
                );
                savedData[cardIndex] = currentCoord;
                localStorage.setItem(COORD_STORAGE_KEY, JSON.stringify(savedData));

                await renderCoordCard(selectedCoordCard, currentCoord);
            } else {
                const newCard = createNewCoordCard();
                if (!newCard) {
                    console.error('新しいコーデカードを作成できませんでした。');
                    return;
                }

                const savedList = JSON.parse(
                    localStorage.getItem('savedCoordinateList') || '[]'
                );
                savedList.push(currentCoord);
                localStorage.setItem('savedCoordinateList', JSON.stringify(savedList));

                await renderCoordCard(newCard, currentCoord);
            }

            updateCoordCount();

            if (coordDrawer) {
                coordDrawer.classList.remove('is-open');
            }

            resetCoordBoard();
            selectedCoordCard = null;
        });
    }


    /* ==========================================
     * 12. スマホ向け：上にスライドしたときだけ服一覧を広げる
     * ========================================== */
    const drawerContent = document.querySelector('.coord-drawer-content');
    const drawerHandle = document.getElementById('drawerHandle');
    const itemDrawer = document.querySelector('.item-drawer');

    let startY = 0;
    let currentDeltaY = 0;
    let isDraggingDrawer = false;

    if (drawerHandle && drawerContent) {
        drawerHandle.addEventListener('touchstart', (e) => {
            if (window.innerWidth > 600) return;
            startY = e.touches[0].clientY;
            currentDeltaY = 0;
            isDraggingDrawer = true;
            if (itemDrawer) itemDrawer.style.transition = 'none';
        }, { passive: true });

        drawerHandle.addEventListener('touchmove', (e) => {
            if (!isDraggingDrawer || window.innerWidth > 600) return;
            currentDeltaY = e.touches[0].clientY - startY;

            if (currentDeltaY < 0 && itemDrawer) {
                const clampedDelta = Math.max(-100, currentDeltaY);
                itemDrawer.style.transform = `translateY(${clampedDelta * 0.25}px)`;
            }
        }, { passive: true });

        const finishDrawerDrag = () => {
            if (!isDraggingDrawer) return;
            isDraggingDrawer = false;
            if (itemDrawer) {
                itemDrawer.style.transition = '';
                itemDrawer.style.transform = '';
            }

            if (currentDeltaY < -35) {
                drawerContent.classList.add('is-expanded');
            } else if (currentDeltaY > 35) {
                drawerContent.classList.remove('is-expanded');
            }

            currentDeltaY = 0;
        };

        drawerHandle.addEventListener('touchend', finishDrawerDrag);
        drawerHandle.addEventListener('touchcancel', finishDrawerDrag);
    }


    /* ==========================================
     * 13. コーデカードの単体削除・一括削除
     * ========================================== */
    window.deleteCoordCard = function (card) {
        if (!card || !card.classList.contains('coord-card')) return;

        const allCards = Array.from(document.querySelectorAll('.outfit-grid .coord-card'));
        const deletedIndex = allCards.indexOf(card);

        card.remove();

        if (deletedIndex !== -1) {
            const savedData = JSON.parse(
                localStorage.getItem(COORD_STORAGE_KEY) || '{}'
            );
            const nextSavedData = {};

            Object.entries(savedData).forEach(([key, value]) => {
                const idx = Number(key);
                if (Number.isNaN(idx)) return;

                if (idx < deletedIndex) {
                    nextSavedData[idx] = value;
                } else if (idx > deletedIndex) {
                    nextSavedData[idx - 1] = value;
                }
            });

            localStorage.setItem(COORD_STORAGE_KEY, JSON.stringify(nextSavedData));
        }

        updateCoordCount();
    };

    const batchDeleteBtn = document.getElementById('batchDeleteBtn');
    if (batchDeleteBtn) {
        batchDeleteBtn.addEventListener('click', () => {
            const selectedCoordCards = Array.from(
                document.querySelectorAll('.coord-card.is-selected')
            );

            if (selectedCoordCards.length === 0) return;
            if (!confirm('選択したコーデを削除しますか？')) return;

            selectedCoordCards.forEach(card => {
                window.deleteCoordCard(card);
            });

            if (typeof window.exitSelectMode === 'function') {
                window.exitSelectMode();
            } else {
                document.body.classList.remove('is-select-mode');
                document.querySelectorAll('.is-selected').forEach(card => {
                    card.classList.remove('is-selected');
                });
            }
        });
    }
});