document.addEventListener('DOMContentLoaded', () => {

    // 保存されている服のデータと、現在編集中のアイテムID
    let clothingItems = [];
    let editingItemId = null;
    window.getEditingClothingItemId = () => editingItemId;
    window.setEditingClothingItemId = (id) => { editingItemId = id; };

    /* ==========================================
     * 1. ホイール操作を横スクロールに変換
     * ========================================== */
    const closetGrids = document.querySelectorAll('.closet-grid');

    closetGrids.forEach(grid => {
        grid.addEventListener('wheel', (e) => {
            if (e.deltaY !== 0) {
                e.preventDefault();
                grid.scrollLeft += e.deltaY;
            }
        }, { passive: false });
    });


    /* ==========================================
     * 2. カテゴリーをフィルター用の値に変換
     * ========================================== */
    function convertCategory(category) {
        const val = (category || '').trim().toLowerCase();
        if (val === 'トップス' || val === 'tops' || val === 'top') return 'tops';
        if (val === 'ボトムス' || val === 'ボトムズ' || val === 'bottoms' || val === 'bottom') return 'bottoms';
        if (val === 'アウター' || val === 'outer' || val === 'outerwear' || val === 'coat') return 'outer';
        if (val === 'アクセサリー' || val === 'アクセ' || val === 'accessory' || val === 'accessories') return 'accessory';
        if (val === 'シューズ' || val === 'shoes' || val === 'shoe' || val === '靴') return 'shoes';
        return category;
    }


    /* ==========================================
     * 2-2. フィルター後の表示件数を更新
     * ========================================== */
    function updateFilteredCounts() {
        const filterConfigs = [
            { selectId: 'closetFilter', gridId: 'closetGrid' },
            { selectId: 'favoritesFilter', gridId: 'favoritesGrid' }
        ];

        filterConfigs.forEach(({ selectId, gridId }) => {
            const grid = document.getElementById(gridId);
            if (!grid) return;

            const section = grid.closest('.closet-section');
            const countEl = section?.querySelector('.item-count');
            if (!countEl) return;

            const visibleCards = grid.querySelectorAll('.item-card:not(.hidden)');
            countEl.textContent = `${visibleCards.length} items`;
        });
    }


    /* ==========================================
     * 3. 服のカードを作成
     * ========================================== */
    function createClothingCard(item) {

        const card = document.createElement('div');

        card.dataset.itemId = item.id;
        card.dataset.imagePath = item.image_path;
        card.className = 'item-card';
        card.setAttribute('data-id', item.id);
        card.setAttribute('data-category', convertCategory(item.category));
        card.setAttribute('data-favorite', String(item.is_favorite));

        if (item.is_favorite) {
            card.classList.add('favorited');
        }

        const imageWrapper = document.createElement('div');
        imageWrapper.className = 'image-wrapper';

        const img = document.createElement('img');
        img.src = item.imageUrl;
        img.alt = item.item_name || '服の画像';

        imageWrapper.appendChild(img);

        const favoriteBtn = document.createElement('button');
        favoriteBtn.className = 'favorite-btn';
        favoriteBtn.type = 'button';
        favoriteBtn.setAttribute('aria-label', 'お気に入り');

        favoriteBtn.innerHTML = `
            <svg class="heart-icon"
                viewBox="0 0 24 24"
                width="18"
                height="18"
                stroke="currentColor"
                stroke-width="2"
                fill="none">
                <path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z">
                </path>
            </svg>
        `;

        card.appendChild(imageWrapper);
        card.appendChild(favoriteBtn);

        return card;
    }


    /* ==========================================
     * 4. 服を画面に表示
     * ========================================== */
    function renderClothingItems() {

        const closetGrid = document.getElementById('closetGrid');
        const favoritesGrid = document.getElementById('favoritesGrid');

        if (!closetGrid || !favoritesGrid) return;

        closetGrid.innerHTML = '';
        favoritesGrid.innerHTML = '';

        clothingItems.forEach(item => {

            const card = createClothingCard(item);
            closetGrid.appendChild(card);

            if (item.is_favorite) {
                const favoriteCard = createClothingCard(item);
                favoritesGrid.appendChild(favoriteCard);
            }
        });

        document.getElementById('closetFilter')?.dispatchEvent(new Event('change'));
        document.getElementById('favoritesFilter')?.dispatchEvent(new Event('change'));
        updateFilteredCounts();
    }


    /* ==========================================
     * 5. Supabaseから服を取得
     * ========================================== */
    async function loadClothingItems() {

        try {

            const { data: userData, error: userError } =
                await supabaseClient.auth.getUser();

            if (userError || !userData.user) {
                throw new Error('ログイン情報を取得できません。');
            }

            const user = userData.user;

            const { data, error } = await supabaseClient
                .from('clothing_items')
                .select('*')
                .eq('user_id', user.id)
                .order('created_at', { ascending: false });

            if (error) throw error;

            clothingItems = await Promise.all(
                data.map(async (item) => {

                    const { data: imageData, error: imageError } =
                        await supabaseClient
                            .storage
                            .from('clothing-images')
                            .createSignedUrl(item.image_path, 3600);

                    if (imageError) {
                        console.error('画像取得エラー:', imageError);
                    }

                    return {
                        ...item,
                        imageUrl: imageData?.signedUrl || ''
                    };
                })
            );

            renderClothingItems();

        } catch (error) {
            console.error('服の取得エラー:', error);
        }
    }
    window.loadClothingItems = loadClothingItems;


    /* ==========================================
     * 6. お気に入りボタンの切り替え
     * ========================================== */
    document.addEventListener('click', async (e) => {

        const favoriteBtn = e.target.closest('.favorite-btn');

        if (!favoriteBtn) return;

        e.stopPropagation();

        const card = favoriteBtn.closest('.item-card');
        if (!card) return;

        const itemId = card.getAttribute('data-id');

        const item = clothingItems.find(item => item.id === itemId);
        if (!item) return;

        const newFavorite = !item.is_favorite;

        try {

            const { error } = await supabaseClient
                .from('clothing_items')
                .update({ is_favorite: newFavorite })
                .eq('id', itemId);

            if (error) throw error;

            item.is_favorite = newFavorite;

            renderClothingItems();

        } catch (error) {

            console.error('お気に入り更新エラー:', error);

        }
    });


    /* ==========================================
     * 7. フィルター処理
     * ========================================== */
    initCategoryFilter('closetFilter', '#closetGrid .item-card', 'all');
    initCategoryFilter('favoritesFilter', '#favoritesGrid .item-card', 'favorite');

    document.getElementById('closetFilter')?.addEventListener('change', updateFilteredCounts);
    document.getElementById('favoritesFilter')?.addEventListener('change', updateFilteredCounts);


    /* ==========================================
     * 8. 詳細モーダルを開く（編集モード）＆閉じる処理
     * ========================================== */
    const detailModal = document.querySelector('.item-detail-modal-overlay');
    const previewImage = document.getElementById('previewImage');
    const modalTitle = document.getElementById('modalTitle');
    const cancelBtn = document.getElementById('modalCancelBtn');

    function openEditModalForItem(item) {
        if (!detailModal || !item) return;

        if (typeof window.resetItemDetailForm === 'function') {
            window.resetItemDetailForm();
        }

        editingItemId = item.id;

        if (modalTitle) {
            modalTitle.textContent = 'アイテムを編集';
        }

        if (previewImage) {
            if (item.imageUrl) {
                previewImage.src = item.imageUrl;
            } else {
                previewImage.removeAttribute('src');
            }
        }

        const textInputs = detailModal.querySelectorAll('input[type="text"]');
        if (textInputs[0]) {
            textInputs[0].value = item.item_name || '';
        }
        if (textInputs[1]) {
            textInputs[1].value = item.brand || '';
        }

        const categorySelect = document.getElementById('categorySelect');
        const categoryInput = document.getElementById('categoryInput');
        const targetCategoryName = document.getElementById('targetCategoryName');

        if (categorySelect && categoryInput) {
            const categoryOptions = Array.from(categorySelect.options)
                .map(option => option.value);

            if (categoryOptions.includes(item.category)) {
                categorySelect.value = item.category;
                categoryInput.value = '';
                if (targetCategoryName) targetCategoryName.textContent = item.category;
            } else {
                categorySelect.value = '';
                categoryInput.value = item.category || '';
                if (targetCategoryName) targetCategoryName.textContent = item.category || 'トップス';
            }
        }

        const selectedColorName = document.getElementById('selectedColorName');
        const customColorInput = document.getElementById('customColorInput');
        if (selectedColorName) {
            selectedColorName.textContent = item.color || 'ホワイト';
        }
        if (customColorInput) {
            customColorInput.value = '';
        }
        document.querySelectorAll('#colorPalette .color-dot').forEach(dot => {
            const isMatch = dot.getAttribute('data-color') === item.color;
            dot.style.border = isMatch ? '2px solid #1c1917' : 'none';
        });

        document.querySelectorAll('#seasonPicker .season-btn').forEach(btn => {
            btn.classList.toggle(
                'is-active',
                (item.seasons || []).includes(btn.dataset.season)
            );
        });

        const favoriteBtn = document.getElementById('favoriteBtn');
        const heartSvg = favoriteBtn ? favoriteBtn.querySelector('svg') : null;
        if (favoriteBtn) {
            favoriteBtn.classList.toggle('is-active', Boolean(item.is_favorite));
        }
        if (heartSvg) {
            if (item.is_favorite) {
                heartSvg.setAttribute('fill', '#e74c3c');
                heartSvg.setAttribute('stroke', '#e74c3c');
            } else {
                heartSvg.setAttribute('fill', 'none');
                heartSvg.setAttribute('stroke', '#ccc');
            }
        }

        detailModal.classList.add('is-active');
    }

    window.openEditClothingItemModal = function (itemId) {
        const item = clothingItems.find(clothing => String(clothing.id) === String(itemId));
        if (item) {
            openEditModalForItem(item);
        }
    };

    document.addEventListener('click', (e) => {
        if (e.target.closest('.favorite-btn')) {
            return;
        }

        const itemCard = e.target.closest('.item-card');
        if (!itemCard) return;

        const item = clothingItems.find(
            clothing => String(clothing.id) === String(itemCard.dataset.itemId)
        );
        if (!item) return;

        openEditModalForItem(item);
    });

    function closeDetailModal() {
        if (detailModal) {
            detailModal.classList.remove('is-active');
        }
        editingItemId = null;
        if (typeof window.resetItemDetailForm === 'function') {
            window.resetItemDetailForm();
        }
    }

    if (cancelBtn) {
        cancelBtn.addEventListener('click', closeDetailModal);
    }

    if (detailModal && typeof window.setupOverlayBackdropClose === 'function') {
        window.setupOverlayBackdropClose(detailModal, closeDetailModal);
    }


    /* ==========================================
     * 8-2. 編集中のアイテムをSupabaseに保存
     * ========================================== */
    window.saveEditedClothingItem = async function (newFile) {
        if (!editingItemId || !detailModal) return false;

        const targetItem = clothingItems.find(
            clothing => String(clothing.id) === String(editingItemId)
        );
        if (!targetItem) return false;

        const { data: userData, error: userError } = await supabaseClient.auth.getUser();
        if (userError || !userData.user) {
            throw new Error('ログイン情報を取得できません。');
        }

        let imagePath = targetItem.image_path;

        if (newFile) {
            const fileExt = newFile.name.split('.').pop().toLowerCase();
            const newPath = `${userData.user.id}/${crypto.randomUUID()}.${fileExt}`;

            const { error: uploadError } = await supabaseClient
                .storage
                .from('clothing-images')
                .upload(newPath, newFile, {
                    contentType: newFile.type
                });

            if (uploadError) throw uploadError;
            imagePath = newPath;
        }

        const textInputs = detailModal.querySelectorAll('input[type="text"]');
        const itemName = textInputs[0]?.value.trim() || '';
        const brand = textInputs[1]?.value.trim() || '';

        const categorySelect = document.getElementById('categorySelect');
        const categoryInput = document.getElementById('categoryInput');
        const category =
            categoryInput?.value.trim() ||
            categorySelect?.value || '';

        const color =
            document.getElementById('selectedColorName')?.textContent || '';

        const seasons = Array.from(
            document.querySelectorAll('#seasonPicker .season-btn.is-active')
        ).map(btn => btn.textContent.trim());

        const isFavorite =
            document.getElementById('favoriteBtn')?.classList.contains('is-active') || false;

        const { error: updateError } = await supabaseClient
            .from('clothing_items')
            .update({
                image_path: imagePath,
                item_name: itemName,
                brand: brand,
                category: category,
                color: color,
                seasons: seasons,
                is_favorite: isFavorite
            })
            .eq('id', editingItemId);

        if (updateError) throw updateError;

        editingItemId = null;
        return true;
    };


    /* ==========================================
     * 9. 初回読み込み
     * ========================================== */
    loadClothingItems();
    window.loadClothingItems = loadClothingItems;

});

document.addEventListener('DOMContentLoaded', () => {
    const batchDeleteBtn = document.getElementById('batchDeleteBtn');

    if (batchDeleteBtn) {
        batchDeleteBtn.addEventListener('click', async () => {
            const selectedCards = Array.from(
                document.querySelectorAll('.item-card.is-selected[data-item-id]')
            );

            if (selectedCards.length === 0) {
                return;
            }

            batchDeleteBtn.disabled = true;

            try {
                const items = [
                    ...new Map(
                        selectedCards.map(card => [
                            card.dataset.itemId,
                            card.dataset.imagePath
                        ])
                    )
                ];

                const ids = items.map(item => item[0]);
                const imagePaths = items.map(item => item[1]);

                const { error: deleteError } = await supabaseClient
                    .from('clothing_items')
                    .delete()
                    .in('id', ids);

                if (deleteError) throw deleteError;

                const validPaths = imagePaths.filter(path => path);

                if (validPaths.length > 0) {
                    const { error: storageError } = await supabaseClient
                        .storage
                        .from('clothing-images')
                        .remove(validPaths);

                    if (storageError) {
                        console.error('画像削除エラー:', storageError);
                    }
                }

                if (typeof window.loadClothingItems === 'function') {
                    await window.loadClothingItems();
                }

                const batchCancelBtn = document.getElementById('batchCancelBtn');
                if (batchCancelBtn) {
                    batchCancelBtn.click();
                } else {
                    document.body.classList.remove('is-select-mode');
                    document.querySelectorAll('.is-selected').forEach(card => {
                        card.classList.remove('is-selected');
                    });
                }

            } catch (error) {
                console.error('服の削除エラー:', error);

            } finally {
                batchDeleteBtn.disabled = false;
            }
        });
    }
});

window.deleteClothingItemCard = async function (card) {
    if (!card) return;

    const itemId = card.dataset.itemId || card.getAttribute('data-id');
    const imagePath = card.dataset.imagePath;

    if (!itemId) {
        card.remove();
        return;
    }

    try {
        const { error: deleteError } = await supabaseClient
            .from('clothing_items')
            .delete()
            .eq('id', itemId);

        if (deleteError) throw deleteError;

        if (imagePath) {
            const { error: storageError } = await supabaseClient
                .storage
                .from('clothing-images')
                .remove([imagePath]);

            if (storageError) {
                console.error('画像削除エラー:', storageError);
            }
        }

        if (typeof window.loadClothingItems === 'function') {
            await window.loadClothingItems();
        } else {
            card.remove();
        }

    } catch (error) {
        console.error('服の削除エラー:', error);
    }
};