/* ==========================================
 * AIおすすめコーデ生成（現在季節の内部利用・5枠・色合わせスコア版）
 * ========================================== */

function getCurrentSeason() {
    const month = new Date().getMonth() + 1;

    if (month >= 3 && month <= 5) {
        return { label: '春', keys: ['春', 'spring'] };
    }
    if (month >= 6 && month <= 8) {
        return { label: '夏', keys: ['夏', 'summer'] };
    }
    if (month >= 9 && month <= 11) {
        return { label: '秋', keys: ['秋', 'autumn', 'fall'] };
    }
    return { label: '冬', keys: ['冬', 'winter'] };
}

function getWeatherLabel(code) {
    if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) return '雨';
    if ((code >= 71 && code <= 77) || code === 85 || code === 86) return '雪';
    if (code === 3) return 'くもり';
    if (code === 1 || code === 2) return '晴れ時々くもり';
    if (code === 45 || code === 48) return '霧';
    return '晴れ';
}

function normalizeRecommendCategory(category) {
    const val = (category || '').trim().toLowerCase();
    if (
        val === 'トップス' || val === 'tops' || val === 'top' ||
        val === 'シャツ' || val === 'tシャツ' || val === 'ニット' || val === 'パーカー'
    ) {
        return 'tops';
    }
    if (
        val === 'ボトムス' || val === 'ボトムズ' || val === 'bottoms' || val === 'bottom' ||
        val === 'パンツ' || val === 'スカート' || val === 'デニム'
    ) {
        return 'bottoms';
    }
    if (
        val === 'アウター' || val === 'outer' || val === 'outerwear' ||
        val === 'coat' || val === 'ジャケット' || val === 'コート' || val === 'カーディガン'
    ) {
        return 'outer';
    }
    if (
        val === 'アクセサリー' || val === 'アクセ' || val === 'accessory' || val === 'accessories' ||
        val === '時計' || val === 'ウォッチ' || val === 'watch' || val === 'ジュエリー'
    ) {
        return 'accessory';
    }
    if (
        val === 'シューズ' || val === 'shoes' || val === 'shoe' ||
        val === '靴' || val === 'スニーカー' || val === 'ブーツ' || val === '革靴'
    ) {
        return 'shoes';
    }
    return 'other';
}

function normalizeColorGroup(rawColor) {
    const c = (rawColor || '').trim().toLowerCase();
    if (!c) return 'unknown';

    if (c.includes('白') || c.includes('ホワイト') || c.includes('white') || c.includes('アイボリー') || c.includes('ivory') || c.includes('生成り') || c.includes('#fff')) {
        return 'white';
    }
    if (c.includes('黒') || c.includes('ブラック') || c.includes('black') || c.includes('#000') || c.includes('チャコール') || c.includes('charcoal')) {
        return 'black';
    }
    if (c.includes('グレー') || c.includes('灰') || c.includes('gray') || c.includes('grey')) {
        return 'gray';
    }
    if (c.includes('ベージュ') || c.includes('beige') || c.includes('キャメル') || c.includes('camel') || c.includes('ブラウン') || c.includes('茶') || c.includes('brown')) {
        return 'earth';
    }
    if (c.includes('ネイビー') || c.includes('紺') || c.includes('navy') || c.includes('デニム') || c.includes('denim') || c.includes('インディゴ')) {
        return 'navy_denim';
    }
    if (c.includes('赤') || c.includes('レッド') || c.includes('red') || c.includes('ワイン') || c.includes('ボルドー')) {
        return 'accent_red';
    }
    if (c.includes('青') || c.includes('ブルー') || c.includes('blue') || c.includes('水色') || c.includes('ライトブルー')) {
        return 'accent_blue';
    }
    if (c.includes('緑') || c.includes('グリーン') || c.includes('green') || c.includes('カーキ') || c.includes('khaki') || c.includes('オリーブ')) {
        return 'accent_green';
    }
    if (c.includes('黄') || c.includes('イエロー') || c.includes('yellow') || c.includes('オレンジ') || c.includes('orange')) {
        return 'accent_warm';
    }
    if (c.includes('紫') || c.includes('パープル') || c.includes('purple') || c.includes('ピンク') || c.includes('pink')) {
        return 'accent_vivid';
    }
    return 'other';
}

function isNeutralGroup(group) {
    return ['white', 'black', 'gray', 'earth', 'navy_denim'].includes(group);
}

function isAccentGroup(group) {
    return group.startsWith('accent_');
}

function getColorPairScore(g1, g2) {
    if (g1 === 'unknown' || g2 === 'unknown') return 0;
    if (g1 === g2) return 6;

    if (isNeutralGroup(g1) && isNeutralGroup(g2)) {
        if ((g1 === 'white' && g2 === 'navy_denim') || (g2 === 'white' && g1 === 'navy_denim')) return 12;
        if ((g1 === 'white' && g2 === 'black') || (g2 === 'white' && g1 === 'black')) return 11;
        if ((g1 === 'white' && g2 === 'earth') || (g2 === 'white' && g1 === 'earth')) return 11;
        if ((g1 === 'black' && g2 === 'earth') || (g2 === 'black' && g1 === 'earth')) return 10;
        if ((g1 === 'gray' && g2 === 'navy_denim') || (g2 === 'gray' && g1 === 'navy_denim')) return 9;
        return 8;
    }

    if ((isNeutralGroup(g1) && isAccentGroup(g2)) || (isAccentGroup(g1) && isNeutralGroup(g2))) {
        return 9;
    }

    if (isAccentGroup(g1) && isAccentGroup(g2)) {
        return -8;
    }

    return 2;
}

function matchesSeason(item, seasonInfo) {
    const seasons = Array.isArray(item?.seasons) ? item.seasons : [];
    const normalized = seasons.map(s => String(s).trim().toLowerCase());
    return seasonInfo.keys.some(k => normalized.includes(k.toLowerCase()));
}

function scoreOutfitCombination(items, temp, seasonInfo) {
    const validItems = items.filter(Boolean);
    if (validItems.length === 0) return -999;

    const groups = validItems.map(item => normalizeColorGroup(item.color));
    let score = 0;

    for (let i = 0; i < groups.length; i++) {
        for (let j = i + 1; j < groups.length; j++) {
            score += getColorPairScore(groups[i], groups[j]);
        }
    }

    const knownUniqueGroups = [...new Set(groups.filter(g => g !== 'unknown'))];
    if (knownUniqueGroups.length <= 2) {
        score += 8;
    } else if (knownUniqueGroups.length === 3) {
        score += 5;
    } else if (knownUniqueGroups.length >= 4) {
        score -= (knownUniqueGroups.length - 3) * 6;
    }

    validItems.forEach((item) => {
        if (matchesSeason(item, seasonInfo)) {
            score += 8;
        }
    });

    if (temp !== null) {
        if (temp < 10 && seasonInfo.label === '冬') score += 4;
        else if (temp >= 23 && seasonInfo.label === '夏') score += 4;
    }

    return score;
}

function formatColorSummary(items) {
    const labels = items
        .map(item => (item?.color || '').trim())
        .filter(Boolean);
    return [...new Set(labels)].slice(0, 3);
}

async function fetchClosetItemsForAI() {
    if (typeof supabaseClient === 'undefined') return [];

    try {
        const { data: userData, error: userError } = await supabaseClient.auth.getUser();
        if (userError || !userData?.user) return [];

        const { data, error } = await supabaseClient
            .from('clothing_items')
            .select('*')
            .eq('user_id', userData.user.id)
            .order('created_at', { ascending: false });

        if (error || !data) return [];

        const itemsWithUrl = await Promise.all(
            data.map(async (item) => {
                let imageUrl = '';
                if (item.image_path) {
                    const { data: signedData } = await supabaseClient
                        .storage
                        .from('clothing-images')
                        .createSignedUrl(item.image_path, 3600);
                    imageUrl = signedData?.signedUrl || '';
                }
                return {
                    ...item,
                    normCategory: normalizeRecommendCategory(item.category),
                    imageUrl
                };
            })
        );

        return itemsWithUrl.filter(item => item.imageUrl);
    } catch (err) {
        console.error('AI用クローゼット取得エラー:', err);
        return [];
    }
}

function pickBestColorMatchedOutfit(closetItems, temp, seasonInfo) {
    const topsList = closetItems.filter(item => item.normCategory === 'tops');
    const bottomsList = closetItems.filter(item => item.normCategory === 'bottoms');
    const outerList = closetItems.filter(item => item.normCategory === 'outer');
    const accessoryList = closetItems.filter(item => item.normCategory === 'accessory');
    const shoesList = closetItems.filter(item => item.normCategory === 'shoes');

    const topCandidates = topsList.length > 0 ? topsList.slice(0, 6) : [null];
    const bottomCandidates = bottomsList.length > 0 ? bottomsList.slice(0, 6) : [null];
    const outerCandidates = outerList.length > 0 ? outerList.slice(0, 4) : [null];
    const accessoryCandidates = accessoryList.length > 0 ? accessoryList.slice(0, 4) : [null];
    const shoesCandidates = shoesList.length > 0 ? shoesList.slice(0, 4) : [null];

    let bestCombo = {
        outer: null,
        top: null,
        bottom: null,
        accessory: null,
        shoes: null,
        score: -999
    };

    for (const outer of outerCandidates) {
        for (const top of topCandidates) {
            for (const bottom of bottomCandidates) {
                for (const accessory of accessoryCandidates) {
                    for (const shoes of shoesCandidates) {
                        const comboItems = [outer, top, bottom, accessory, shoes].filter(Boolean);
                        if (comboItems.length === 0) continue;

                        const score = scoreOutfitCombination(comboItems, temp, seasonInfo);
                        if (score > bestCombo.score) {
                            bestCombo = { outer, top, bottom, accessory, shoes, score };
                        }
                    }
                }
            }
        }
    }

    const slots = {
        tops: bestCombo.top || null,
        outer: bestCombo.outer || null,
        bottoms: bestCombo.bottom || null,
        accessory: bestCombo.accessory || null,
        shoes: bestCombo.shoes || null
    };

    const selectedItems = [slots.tops, slots.outer, slots.bottoms, slots.accessory, slots.shoes].filter(Boolean);

    if (selectedItems.length === 0 && closetItems.length > 0) {
        const fallbackTop = closetItems[0] || null;
        return {
            slots: {
                tops: fallbackTop,
                outer: null,
                bottoms: null,
                accessory: null,
                shoes: null
            },
            selectedItems: fallbackTop ? [fallbackTop] : [],
            colorLabels: formatColorSummary(fallbackTop ? [fallbackTop] : [])
        };
    }

    return {
        slots,
        selectedItems,
        colorLabels: formatColorSummary(selectedItems)
    };
}

async function buildCasualFirstCoord(temp, code) {
    const isRain = (code >= 51 && code <= 67) || (code >= 80 && code <= 82);
    const isSnow = (code >= 71 && code <= 77) || code === 85 || code === 86;
    const weatherLabel = getWeatherLabel(code);
    const currentSeason = getCurrentSeason();

    const closetItems = await fetchClosetItemsForAI();
    const { slots, selectedItems, colorLabels } = pickBestColorMatchedOutfit(closetItems, temp, currentSeason);

    const pickedNames = selectedItems
        .map(item => item.item_name || item.category)
        .slice(0, 3);

    const fallbackMainImg = 'https://placehold.co/420x560/27313d/ffffff?text=Casual+1';
    const fallbackTryOnImg = 'https://placehold.co/420x560/27313d/ffffff?text=Try-On+Casual+1';
    const mainImg = selectedItems[0]?.imageUrl || fallbackMainImg;
    const miniImg = selectedItems[0]?.imageUrl || fallbackMainImg;

    const itemSummaryText = pickedNames.length > 0
        ? `（${pickedNames.join(' × ')}）`
        : '';
    const colorSummaryText = colorLabels.length > 0
        ? `${colorLabels.join('・')}系で色味をまとめ、`
        : '';

    let comment = `現在${temp !== null ? `${temp}°C・` : ''}${weatherLabel}で過ごしやすいので、${colorSummaryText}定番アイテムを活かした自然体なカジュアルコーデ${itemSummaryText}にしています。`;
    let tempPoint = '気取らない定番のカジュアルスタイル';

    if (temp !== null && temp < 10) {
        comment = `現在${temp}°Cで${weatherLabel}のため、${colorSummaryText}暖かさを優先したカジュアルコーデ${itemSummaryText}にしています。`;
        tempPoint = `${temp}°Cの冷え込みに対応した防寒カジュアル`;
    } else if (temp !== null && temp < 17) {
        comment = `現在${temp}°C（${weatherLabel}）で少し肌寒いので、${colorSummaryText}重ね着しやすいカジュアルコーデ${itemSummaryText}にまとめました。`;
        tempPoint = `${temp}°C前後に合う程よいカジュアル感`;
    } else if (temp !== null && temp >= 23) {
        comment = `現在${temp}°Cで${weatherLabel}のため、${colorSummaryText}軽さと涼しさを重視したカジュアルコーデ${itemSummaryText}にしています。`;
        tempPoint = `${temp}°Cの暖かさに合わせた涼しげなカジュアル`;
    }

    if (closetItems.length === 0) {
        comment += ' ※クローゼットに服を登録すると、手持ちアイテムを使った提案に切り替わります。';
    }

    return {
        season: currentSeason.label,
        coordImg: mainImg,
        coordAlt: 'クローゼットから選んだカジュアルコーデ',
        tryOnImg: fallbackTryOnImg,
        tryOnAlt: '着てみた画像',
        miniImg,
        slots,
        items: selectedItems,
        comment,
        points: [
            tempPoint,
            colorLabels.length > 0 ? `「${colorLabels.join('・')}」の色合わせで統一感を意識` : '全体の色数を抑えてすっきりした印象に',
            pickedNames.length > 0 ? `手持ちの「${pickedNames.join('・')}」を活用` : '手持ちアイテムで組みやすい構成',
            isRain || isSnow ? `${weatherLabel}を踏まえた足元や持ち物の調整を意識` : 'お出かけしやすい軽やかなバランス'
        ]
    };
}

const secondaryCoords = [
    {
        season: getCurrentSeason().label,
        coordImg: 'https://placehold.co/420x560/44403c/ffffff?text=Coord+2',
        coordAlt: 'AI提案コーデ 2',
        tryOnImg: 'https://placehold.co/420x560/292524/ffffff?text=Try-On+2',
        tryOnAlt: '着てみた画像 2',
        miniImg: 'https://placehold.co/70x90/44403c/ffffff?text=2',
        slots: null,
        items: [],
        comment: '少し肌寒いので、羽織りものを足して温度調節しやすい組み合わせにしています。',
        points: [
            '脱ぎ着しやすいレイヤード構成',
            '落ち着いた色味で大人っぽく',
            '街歩きにもなじむシルエット',
            '重くなりすぎない軽快なバランス'
        ]
    },
    {
        season: getCurrentSeason().label,
        coordImg: 'https://placehold.co/420x560/3f3f46/ffffff?text=Coord+3',
        coordAlt: 'AI提案コーデ 3',
        tryOnImg: 'https://placehold.co/420x560/27272a/ffffff?text=Try-On+3',
        tryOnAlt: '着てみた画像 3',
        miniImg: 'https://placehold.co/70x90/3f3f46/ffffff?text=3',
        slots: null,
        items: [],
        comment: 'リラックス感を重視しつつ、足元をまとめてだらしなく見えないように整えました。',
        points: [
            '長時間でも疲れにくい着心地',
            '色のトーンを揃えて統一感アップ',
            '写真映えするすっきりしたライン',
            '休日のお出かけにぴったり'
        ]
    }
];