document.addEventListener('DOMContentLoaded', () => {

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
     * 2. お気に入りボタンの切り替え処理（.coord-card用 + DB更新）
     * ========================================== */
    async function toggleFavoriteInDB(card, nextFavorite) {
        const coordId = card?.dataset?.coordId;
        if (!coordId) return;

        const { error } = await supabaseClient
            .from('coordinates')
            .update({ is_favorite: nextFavorite })
            .eq('id', coordId);

        if (error) {
            console.error('お気に入り更新エラー:', error);
        }
    }

    function bindFavoriteEvent(card) {
        const button = card?.querySelector('.favorite-btn');
        if (!button || button.dataset.favBound === 'true') return;
        button.dataset.favBound = 'true';

        button.addEventListener('click', async (e) => {
            e.stopPropagation();

            const isFavorite = card.getAttribute('data-favorite') === 'true';
            const nextFavorite = !isFavorite;

            card.setAttribute('data-favorite', String(nextFavorite));
            card.dataset.favorite = String(nextFavorite);
            card.classList.toggle('favorited', nextFavorite);

            await toggleFavoriteInDB(card, nextFavorite);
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
            selectedCoordCard = null;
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
            selectedImg.src = cardImg.src;
            selectedImg.alt = 'selected item';
            selectedImg.dataset.imagePath = card.dataset.imagePath;

            targetSlot.appendChild(selectedImg);
            targetSlot.classList.add('has-item');
        });
    }


    /* ==========================================
     * 10. Myコーデ一覧のカード管理・DB読込・新規作成
     * ========================================== */
    function getCardCoordData(card) {
        if (!card?.dataset?.coordPaths) return null;
        try {
            return JSON.parse(card.dataset.coordPaths);
        } catch {
            return null;
        }
    }

    function restoreCoordBoard(savedCoord) {
        resetCoordBoard();
        if (!savedCoord) return;

        const slotMap = {
            tops: '.coord-item-slot.item-top',
            outer: '.coord-item-slot.item-outer',
            bottoms: '.coord-item-slot.item-bottom',
            accessory: '.coord-item-slot.item-accessory',
            shoes: '.coord-item-slot.item-shoes'
        };

        Object.entries(slotMap).forEach(([category, selector]) => {
            const savedItem = savedCoord[category];
            if (!savedItem?.path) return;

            const slot = document.querySelector(selector);
            if (!slot) return;

            const img = document.createElement('img');
            img.alt = category;
            img.dataset.imagePath = savedItem.path;

            slot.appendChild(img);
            slot.classList.add('has-item');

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
        });
    }

    async function renderCoordCard(card, savedCoord) {
        card.dataset.coordPaths = JSON.stringify(savedCoord || {});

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
            const savedItem = savedCoord?.[category];
            if (!savedItem?.path) continue;

            const img = document.createElement('img');
            img.alt = category;
            preview.appendChild(img);

            const { data, error } = await supabaseClient.storage
                .from('clothing-images')
                .createSignedUrl(savedItem.path, 3600);

            if (!error && data?.signedUrl) {
                img.src = data.signedUrl;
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

            const savedCoord = getCardCoordData(card);
            if (savedCoord) {
                restoreCoordBoard(savedCoord);
            } else {
                resetCoordBoard();
            }

            if (coordDrawer) {
                coordDrawer.classList.add('is-open');
            }
        });
    }

    function createNewCoordCard() {
        const outfitGrid = document.getElementById('outfitGrid') || document.querySelector('.outfit-grid');
        if (!outfitGrid) return null;

        const card = document.createElement('div');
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

    function rowToCoordObject(row) {
        return {
            tops: row.tops_path ? { path: row.tops_path } : null,
            outer: row.outer_path ? { path: row.outer_path } : null,
            bottoms: row.bottoms_path ? { path: row.bottoms_path } : null,
            accessory: row.accessory_path ? { path: row.accessory_path } : null,
            shoes: row.shoes_path ? { path: row.shoes_path } : null
        };
    }

    async function loadCoordinatesFromDB() {
        try {
            const { data: userData, error: userError } =
                await supabaseClient.auth.getUser();

            if (userError || !userData.user) {
                console.warn('ログイン情報が取得できません。');
                updateCoordCount();
                return;
            }

            const { data, error } = await supabaseClient
                .from('coordinates')
                .select('*')
                .eq('user_id', userData.user.id)
                .order('created_at', { ascending: true });

            if (error) {
                console.error('コーデ一覧の取得エラー:', error);
                updateCoordCount();
                return;
            }

            const outfitGrid = document.getElementById('outfitGrid') || document.querySelector('.outfit-grid');
            if (!outfitGrid) return;

            outfitGrid.innerHTML = '';

            for (const row of (data || [])) {
                const card = createNewCoordCard();
                if (!card) continue;

                const isFav = Boolean(row.is_favorite);
                card.dataset.coordId = row.id;
                card.dataset.favorite = String(isFav);
                card.setAttribute('data-favorite', String(isFav));
                card.classList.toggle('favorited', isFav);

                await renderCoordCard(card, rowToCoordObject(row));
            }

            updateCoordCount();

        } catch (error) {
            console.error('コーデ読み込み処理エラー:', error);
            updateCoordCount();
        }
    }

    loadCoordinatesFromDB();


    /* ==========================================
     * 11. コーデをDBに保存して一覧に反映する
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

                const imagePath = img.dataset.imagePath || null;
                if (!imagePath) return;

                currentCoord[category] = { path: imagePath };
            });

            const hasAnyItem = Object.values(currentCoord)
                .some(item => item !== null);

            if (!hasAnyItem) {
                console.log('服が選択されていません。');
                return;
            }

            try {
                const { data: userData, error: userError } =
                    await supabaseClient.auth.getUser();

                if (userError || !userData.user) {
                    throw new Error('ログイン情報を取得できません。');
                }

                const payload = {
                    user_id: userData.user.id,
                    tops_path: currentCoord.tops?.path || null,
                    outer_path: currentCoord.outer?.path || null,
                    bottoms_path: currentCoord.bottoms?.path || null,
                    accessory_path: currentCoord.accessory?.path || null,
                    shoes_path: currentCoord.shoes?.path || null
                };

                const existingId = selectedCoordCard?.dataset?.coordId;

                if (existingId) {
                    const { error: updateError } = await supabaseClient
                        .from('coordinates')
                        .update(payload)
                        .eq('id', existingId);

                    if (updateError) throw updateError;

                    await renderCoordCard(selectedCoordCard, currentCoord);
                } else {
                    const { data: insertedRow, error: insertError } = await supabaseClient
                        .from('coordinates')
                        .insert(payload)
                        .select()
                        .single();

                    if (insertError) throw insertError;

                    const newCard = createNewCoordCard();
                    if (!newCard) {
                        throw new Error('新しいコーデカードを作成できませんでした。');
                    }

                    const isFav = Boolean(insertedRow?.is_favorite);
                    newCard.dataset.coordId = insertedRow.id;
                    newCard.dataset.favorite = String(isFav);
                    newCard.setAttribute('data-favorite', String(isFav));
                    newCard.classList.toggle('favorited', isFav);

                    await renderCoordCard(newCard, currentCoord);
                }

                updateCoordCount();

                if (coordDrawer) {
                    coordDrawer.classList.remove('is-open');
                }

                resetCoordBoard();
                selectedCoordCard = null;

            } catch (error) {
                console.error('コーデ保存エラー:', error);
            }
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
     * 13. コーデカードの単体削除・一括削除（DB連携）
     * ========================================== */
    window.deleteCoordCard = async function (card) {
        if (!card || !card.classList.contains('coord-card')) return;

        const coordId = card.dataset.coordId;

        if (coordId) {
            const { error } = await supabaseClient
                .from('coordinates')
                .delete()
                .eq('id', coordId);

            if (error) {
                console.error('DBからのコーデ削除エラー:', error);
                return;
            }
        }

        card.remove();
        updateCoordCount();
    };

    const batchDeleteBtn = document.getElementById('batchDeleteBtn');
    if (batchDeleteBtn) {
        batchDeleteBtn.addEventListener('click', async () => {
            const selectedCoordCards = Array.from(
                document.querySelectorAll('.coord-card.is-selected')
            );

            if (selectedCoordCards.length === 0) return;
            if (!confirm('選択したコーデを削除しますか？')) return;

            for (const card of selectedCoordCards) {
                await window.deleteCoordCard(card);
            }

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