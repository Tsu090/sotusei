document.addEventListener('DOMContentLoaded', () => {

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
    const favoriteButtons = document.querySelectorAll('.coord-card .favorite-btn');
    favoriteButtons.forEach(button => {
        button.addEventListener('click', (e) => {
            e.stopPropagation(); 
            const card = button.closest('.coord-card');
            if (!card) return;

            const isFavorite = card.getAttribute('data-favorite') === 'true';
            if (isFavorite) {
                card.setAttribute('data-favorite', 'false');
                card.classList.remove('favorited');
            } else {
                card.setAttribute('data-favorite', 'true');
                card.classList.add('favorited');
            }
        });
    });


    /* ==========================================
     * 3. Myコーデ専用のシーズン＆お気に入りフィルター
     * ========================================== */
    const outfitFilter = document.querySelector('.outfit-title-filter select'); 
    const coordCards = document.querySelectorAll('.coord-card');

    if (outfitFilter && coordCards.length > 0) {
        const applyOutfitFilter = () => {
            const filterType = outfitFilter.value; 

            coordCards.forEach(card => {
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
        applyOutfitFilter(); // 初期表示時
    }


    /* ==========================================
     * 4. コーデ編集ドロアー内の「服のフィルター」
     * ========================================== */
    initCategoryFilter('drawerCategoryFilter', '#drawerGrid .item-card', 'all');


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
    // クローゼットの服をコーデ画面に表示　　11/30追加　250まで
    // ==========================================

    // カテゴリーを統一する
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

    // Supabaseから服を取得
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

            drawerGrid.innerHTML = '';

            for (const item of data) {

                const category = convertCoordCategory(item.category);

                // 対応していないカテゴリーは表示しない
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

                // 服カードを作成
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

            console.log('コーデ画面の服を取得しました！');

        } catch (error) {
            console.error('コーデ画面の服取得エラー:', error);
        }
    }

    // 初回読み込み
    loadCoordClothingItems();


    /* ==========================================
     * 8. ボード（スロット）をクリックしたら服が戻る（非表示になる）処理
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
    
/* ==========================================
 * 9. 服カードをクリックしたとき、対応するスロットに配置する処理
 * ========================================== */

if (drawerGrid) {

    drawerGrid.addEventListener('click', (e) => {

        // お気に入りボタンは除外
        if (e.target.closest('.favorite-btn')) {
            return;
        }

        const card = e.target.closest('.item-card');

        if (!card) return;

        const category = card.dataset.category;

        const cardImg = card.querySelector('.image-wrapper img');

        if (!cardImg) return;

        const imgSrc = cardImg.src;

        // カテゴリーに対応する固定スペースを取得
        const slotMap = {
            tops: '.coord-item-slot.item-top',
            outer: '.coord-item-slot.item-outer',
            bottoms: '.coord-item-slot.item-bottom',
            accessory: '.coord-item-slot.item-accessory',
            shoes: '.coord-item-slot.item-shoes'
        };

        const targetSlot = document.querySelector(slotMap[category]);

        if (!targetSlot) return;

        // 選択した服の画像を配置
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
     * 10. Myコーデ一覧のカードを押したら編集ドロアーを開く処理
     * ========================================== */

    // 現在編集中のカードを記録
    let selectedCoordCard = null;

    // カードごとの保存データ
    const COORD_STORAGE_KEY = 'savedCoordinatesByCard';

    // 保存した画像をボードに戻す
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

            // 保存された画像パスを記録
            if (savedItem.path) {
                img.dataset.imagePath = savedItem.path;
            }

            // 保存されたURLを仮表示
            img.src = savedItem.src || '';

            slot.appendChild(img);
            slot.classList.add('has-item');

            // Supabaseから新しい画像URLを取得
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


    // 保存したコーデをカードに表示する
    async function renderCoordCard(card, savedCoord) {

        // 古いプレビューを削除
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

        // お気に入りボタンより前に追加
        const favoriteBtn = card.querySelector('.favorite-btn');

        if (favoriteBtn) {
            card.insertBefore(preview, favoriteBtn);
        } else {
            card.appendChild(preview);
        }

        card.classList.add('has-saved-coordinate');
    }

    // 新しいコーデカードを作成
    function createNewCoordCard() {

        const outfitGrid = document.getElementById('outfitGrid');
        const template = outfitGrid?.querySelector('.coord-card');

        if (!outfitGrid || !template) return null;

        // 既存カードを複製してデザインを引き継ぐ
        const card = template.cloneNode(true);

        card.classList.remove('hidden', 'favorited', 'has-saved-coordinate');

        card.dataset.favorite = 'false';
        card.dataset.season = 'spring';

        // 以前の画像を削除
        const imageWrapper = card.querySelector('.image-wrapper');

        if (imageWrapper) {
            const oldImg = imageWrapper.querySelector('img');
            if (oldImg) oldImg.remove();
        }

        // お気に入りボタンの初期化
        const favoriteBtn = card.querySelector('.favorite-btn');

        if (favoriteBtn) {

            favoriteBtn.addEventListener('click', (e) => {

                e.stopPropagation();

                const isFavorite =
                    card.dataset.favorite === 'true';

                card.dataset.favorite = String(!isFavorite);

                card.classList.toggle('favorited', !isFavorite);

            });

        }

        // 一覧の一番最後に追加
        outfitGrid.appendChild(card);

        return card;
    }


    // 追加したコーデを再読み込み後に復元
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


    // ページ読み込み時に保存済みコーデを表示
    function restoreSavedCoordinates() {

        const savedData = JSON.parse(
            localStorage.getItem(COORD_STORAGE_KEY) || '{}'
        );

        coordCards.forEach((card, index) => {

            if (savedData[index]) {
                renderCoordCard(card, savedData[index]);
            }

        });
    }


    // カードをクリックしたときの処理
    coordCards.forEach((card, index) => {

        card.addEventListener('click', (e) => {

            if (e.target.closest('.favorite-btn')) return;

            // クリックしたカードを保存先として記録
            selectedCoordCard = card;

            const savedData = JSON.parse(
                localStorage.getItem(COORD_STORAGE_KEY) || '{}'
            );

            // 以前保存したコーデがあればボードに復元
            if (savedData[index]) {
                restoreCoordBoard(savedData[index]);
            } else {
                resetCoordBoard();
            }

            // 編集ドロアーを開く
            if (coordDrawer) {
                coordDrawer.classList.add('is-open');
            }

        });

    });


    // 保存済みデータを初期表示
    restoreSavedCoordinates();
    restoreAddedCoordCards();
    /* ==========================================
    * 11. コーデを保存して一覧に追加する
    * ========================================== */

    const saveButton = document.querySelector('.save-btn');

    if (saveButton) {

        saveButton.addEventListener('click', async () => {

            // 5つのスペースから画像を取得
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

            // 何も選択されていなければ保存しない
            const hasAnyItem = Object.values(currentCoord)
                .some(item => item !== null);

            if (!hasAnyItem) {
                console.log('服が選択されていません。');
                return;
            }

            // 既存カードを編集している場合
            if (selectedCoordCard) {

                const cards = Array.from(
                    document.querySelectorAll('.coord-card')
                );

                const cardIndex = cards.indexOf(selectedCoordCard);

                if (cardIndex === -1) return;

                const savedData = JSON.parse(
                    localStorage.getItem(COORD_STORAGE_KEY) || '{}'
                );

                savedData[cardIndex] = currentCoord;

                localStorage.setItem(
                    COORD_STORAGE_KEY,
                    JSON.stringify(savedData)
                );

                await renderCoordCard(selectedCoordCard, currentCoord);

            } else {

                // 新規コーデの場合
                const newCard = createNewCoordCard();

                if (!newCard) {
                    console.error('新しいコーデカードを作成できませんでした。');
                    return;
                }

                const savedList = JSON.parse(
                    localStorage.getItem('savedCoordinateList') || '[]'
                );

                savedList.push(currentCoord);

                localStorage.setItem(
                    'savedCoordinateList',
                    JSON.stringify(savedList)
                );

                await renderCoordCard(newCard, currentCoord);

            }

            console.log('コーデを保存しました！');

            // ドロアーを閉じる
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

            // 上に引くときだけプレビューの追従感を出す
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

            // 35px以上「上」にスライドしたときだけ開く
            if (currentDeltaY < -35) {
                drawerContent.classList.add('is-expanded');
            } else if (currentDeltaY > 35) {
                // 下にスライドしたら戻す
                drawerContent.classList.remove('is-expanded');
            }
            // ※ 35px未満の軽いタッチ・タップでは開閉しない（フィルター操作を邪魔しない）

            currentDeltaY = 0;
        };

        drawerHandle.addEventListener('touchend', finishDrawerDrag);
        drawerHandle.addEventListener('touchcancel', finishDrawerDrag);
    }
});