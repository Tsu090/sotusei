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

function getSituationLabel(situation = 'casual') {
    switch (situation) {
        case 'business':
            return 'きれいめ・オフィスカジュアル';
        case 'date':
            return 'デート';
        case 'active':
            return 'スポーツ・アクティブ';
        case 'relax':
            return 'お出かけ・リラックス';
        default:
            return 'カジュアル';
    }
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

function scoreSituationFit(items, situation = 'casual') {
    const validItems = items.filter(Boolean);
    if (validItems.length === 0) return 0;

    const groups = validItems.map(item => normalizeColorGroup(item.color));
    let bonus = 0;

    if (situation === 'business') {
        groups.forEach((g) => {
            if (['white', 'black', 'gray', 'navy_denim'].includes(g)) bonus += 6;
            else if (g === 'earth') bonus += 3;
            else if (isAccentGroup(g)) bonus -= 7;
        });

        validItems.forEach((item) => {
            const text = `${item.item_name || ''} ${item.category || ''}`.toLowerCase();
            if (text.includes('シャツ') || text.includes('ジャケット') || text.includes('コート') || text.includes('スラックス') || text.includes('革靴') || text.includes('ローファー')) {
                bonus += 5;
            }
            if (text.includes('パーカー') || text.includes('短パン') || text.includes('ショートパンツ')) {
                bonus -= 4;
            }
        });
    } else if (situation === 'date') {
        const knownGroups = [...new Set(groups.filter(g => g !== 'unknown'))];
        if (knownGroups.length <= 2) bonus += 6;
        if (groups.includes('white') || groups.includes('earth') || groups.includes('navy_denim')) {
            bonus += 4;
        }
        validItems.forEach((item) => {
            const text = `${item.item_name || ''} ${item.category || ''}`.toLowerCase();
            if (text.includes('ニット') || text.includes('カーディガン') || text.includes('コート') || text.includes('ジャケット')) {
                bonus += 4;
            }
        });
    } else if (situation === 'active') {
        bonus += 3;
        validItems.forEach((item) => {
            const text = `${item.item_name || ''} ${item.category || ''}`.toLowerCase();
            if (text.includes('パーカー') || text.includes('スニーカー') || text.includes('パンツ') || text.includes('tシャツ')) {
                bonus += 5;
            }
        });
    } else if (situation === 'relax') {
        if (groups.includes('earth') || groups.includes('gray') || groups.includes('white')) {
            bonus += 4;
        }
        validItems.forEach((item) => {
            const text = `${item.item_name || ''} ${item.category || ''}`.toLowerCase();
            if (text.includes('カーディガン') || text.includes('パーカー') || text.includes('スニーカー')) {
                bonus += 3;
            }
        });
    }

    return bonus;
}

function scoreOutfitCombination(items, temp, seasonInfo, situation = 'casual') {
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

    score += scoreSituationFit(validItems, situation);

    return score;
}

function formatColorSummary(items) {
    const labels = items
        .map(item => (item?.color || '').trim())
        .filter(Boolean);
    return [...new Set(labels)].slice(0, 3);
}

function shuffleArray(list) {
    const arr = [...list];
    for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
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

function createSolidBlackImageDataUrl() {
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="420" height="560" viewBox="0 0 420 560"><rect width="420" height="560" fill="#1c1917"/></svg>`;
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

function buildCoordObject({
    slots,
    colorLabels,
    temp,
    weatherLabel,
    seasonLabel,
    isRain,
    isSnow,
    hasClosetItems,
    styleMode = 'casual',
    situation = 'casual'
}) {
    const selectedItems = [slots.tops, slots.outer, slots.bottoms, slots.accessory, slots.shoes].filter(Boolean);
    const pickedNames = selectedItems
        .map(item => item.item_name || item.category)
        .slice(0, 3);

    const fallbackMainImg = 'https://placehold.co/420x560/27313d/ffffff?text=Coord';
    const mainImg = selectedItems[0]?.imageUrl || fallbackMainImg;
    const miniImg = selectedItems[0]?.imageUrl || fallbackMainImg;
    const tryOnImg = createSolidBlackImageDataUrl();

    const itemSummaryText = pickedNames.length > 0
        ? `（${pickedNames.join(' × ')}）`
        : '';
    const colorSummaryText = colorLabels.length > 0
        ? `${colorLabels.join('・')}系で色味をまとめ、`
        : '';
    const situationLabel = getSituationLabel(situation);

    let comment = '';
    let points = [];

    if (styleMode === 'tonal') {
        comment = `「${situationLabel}」向けの2つ目の提案として、${colorSummaryText}全体になじみやすい落ち着いたバランス${itemSummaryText}を組みました。`;
        points = [
            `「${situationLabel}」に合わせやすい落ち着いた構成`,
            colorLabels.length > 0 ? `「${colorLabels.join('・')}」のトーンを意識した色合わせ` : '色のトーンを揃えて統一感アップ',
            temp !== null ? `${temp}°C前後に合わせやすい着心地` : '普段使いしやすいバランス',
            isRain || isSnow ? `${weatherLabel}を考慮した足元・羽織りの調整` : '街歩きしやすいすっきりした印象'
        ];
    } else if (styleMode === 'accent') {
        comment = `「${situationLabel}」向けの3つ目の提案として、${colorSummaryText}気分を変えたい日にも使いやすい組み合わせ${itemSummaryText}にしています。`;
        points = [
            `「${situationLabel}」の中で変化をつけた組み合わせ`,
            colorLabels.length > 0 ? `「${colorLabels.join('・')}」の配色バランスを活かした構成` : '色数を抑えてごちゃつかない印象に',
            pickedNames.length > 0 ? `手持ちの「${pickedNames.join('・')}」を活かした提案` : '手持ちアイテムで組みやすい構成',
            isRain || isSnow ? `${weatherLabel}に合わせた実用性も意識` : 'お出かけしやすい軽やかなまとめ方'
        ];
    } else {
        let situationPoint = '気取らない定番のカジュアルスタイル';
        if (situation === 'business') {
            situationPoint = 'きれいめ・オフィスカジュアルに合う上品さと清潔感';
            comment = `「${situationLabel}」に合わせて、${temp !== null ? `${temp}°C・` : ''}${weatherLabel}でもきちんと見えるよう${colorSummaryText}落ち着いたコーデ${itemSummaryText}にしています。`;
        } else if (situation === 'date') {
            situationPoint = 'デート向けにまとまり感と好印象を意識したバランス';
            comment = `「${situationLabel}」向けに、${temp !== null ? `${temp}°C・` : ''}${weatherLabel}の過ごしやすさも踏まえつつ${colorSummaryText}好印象なコーデ${itemSummaryText}にまとめました。`;
        } else if (situation === 'active') {
            situationPoint = 'スポーツ・アクティブに動きたい日に合う軽快さ';
            comment = `「${situationLabel}」に合わせて、${temp !== null ? `${temp}°C・` : ''}${weatherLabel}でも動きやすいよう${colorSummaryText}軽快なコーデ${itemSummaryText}にしています。`;
        } else if (situation === 'relax') {
            situationPoint = 'お出かけ・リラックスシーンに合う気負わない着心地';
            comment = `「${situationLabel}」向けに、${temp !== null ? `${temp}°C・` : ''}${weatherLabel}に合う${colorSummaryText}リラックス感のあるコーデ${itemSummaryText}にしています。`;
        } else {
            comment = `現在${temp !== null ? `${temp}°C・` : ''}${weatherLabel}で過ごしやすいので、${colorSummaryText}定番アイテムを活かした自然体なカジュアルコーデ${itemSummaryText}にしています。`;
            if (temp !== null && temp < 10) {
                comment = `現在${temp}°Cで${weatherLabel}のため、${colorSummaryText}暖かさを優先したカジュアルコーデ${itemSummaryText}にしています。`;
                situationPoint = `${temp}°Cの冷え込みに対応した防寒カジュアル`;
            } else if (temp !== null && temp < 17) {
                comment = `現在${temp}°C（${weatherLabel}）で少し肌寒いので、${colorSummaryText}重ね着しやすいカジュアルコーデ${itemSummaryText}にまとめました。`;
                situationPoint = `${temp}°C前後に合う程よいカジュアル感`;
            } else if (temp !== null && temp >= 23) {
                comment = `現在${temp}°Cで${weatherLabel}のため、${colorSummaryText}軽さと涼しさを重視したカジュアルコーデ${itemSummaryText}にしています。`;
                situationPoint = `${temp}°Cの暖かさに合わせた涼しげなカジュアル`;
            }
        }

        points = [
            situationPoint,
            colorLabels.length > 0 ? `「${colorLabels.join('・')}」の色合わせで統一感を意識` : '全体の色数を抑えてすっきりした印象に',
            pickedNames.length > 0 ? `手持ちの「${pickedNames.join('・')}」を活用` : '手持ちアイテムで組みやすい構成',
            isRain || isSnow ? `${weatherLabel}を踏まえた足元や持ち物の調整を意識` : 'お出かけしやすい軽やかなバランス'
        ];
    }

    if (!hasClosetItems) {
        comment += ' ※クローゼットに服を登録すると、手持ちアイテムを使った提案に切り替わります。';
    }

    return {
        season: seasonLabel,
        coordImg: mainImg,
        coordAlt: 'クローゼットから選んだおすすめコーデ',
        tryOnImg,
        tryOnAlt: '着てみた画像',
        miniImg,
        slots,
        items: selectedItems,
        comment,
        points
    };
}

function pickOutfitWithExclusions(closetItems, temp, seasonInfo, usedItemIds = new Set(), preferSameColor = false, situation = 'casual') {
    const filterPreferUnused = (cat) => {
        const allInCat = closetItems.filter(item => item.normCategory === cat);
        const unused = allInCat.filter(item => !usedItemIds.has(item.id));
        if (unused.length > 0) return shuffleArray(unused);
        return shuffleArray(allInCat);
    };

    const topsList = filterPreferUnused('tops');
    const bottomsList = filterPreferUnused('bottoms');
    const outerList = filterPreferUnused('outer');
    const accessoryList = filterPreferUnused('accessory');
    const shoesList = filterPreferUnused('shoes');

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

                        let score = scoreOutfitCombination(comboItems, temp, seasonInfo, situation);

                        if (preferSameColor) {
                            const groups = comboItems.map(i => normalizeColorGroup(i.color)).filter(g => g !== 'unknown');
                            const uniqueCount = new Set(groups).size;
                            if (uniqueCount <= 2) score += 6;
                        }

                        score += Math.random() * 3.5;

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

    selectedItems.forEach((item) => {
        if (item?.id) usedItemIds.add(item.id);
    });

    return {
        slots,
        selectedItems,
        colorLabels: formatColorSummary(selectedItems)
    };
}

async function buildRecommendedCoords(temp, code, count = 7, situation = 'casual') {
    const isRain = (code >= 51 && code <= 67) || (code >= 80 && code <= 82);
    const isSnow = (code >= 71 && code <= 77) || code === 85 || code === 86;
    const weatherLabel = getWeatherLabel(code);
    const currentSeason = getCurrentSeason();
    const closetItems = await fetchClosetItemsForAI();
    const hasClosetItems = closetItems.length > 0;
    const usedItemIds = new Set();

    const styleModes = ['casual', 'tonal', 'accent'];
    const commonMeta = {
        temp,
        weatherLabel,
        seasonLabel: currentSeason.label,
        isRain,
        isSnow,
        hasClosetItems,
        situation
    };

    const coords = [];

    for (let i = 0; i < count; i++) {
        if (i > 0 && i % 3 === 0) {
            usedItemIds.clear();
        }

        const styleMode = styleModes[i % styleModes.length];
        const preferSameColor = styleMode === 'tonal';
        const picked = pickOutfitWithExclusions(
            closetItems,
            temp,
            currentSeason,
            usedItemIds,
            preferSameColor,
            situation
        );

        coords.push(
            buildCoordObject({
                slots: picked.slots,
                colorLabels: picked.colorLabels,
                ...commonMeta,
                styleMode
            })
        );
    }

    return coords;
}

async function suggestCoordByTextWithGemini(userPrompt, options = {}) {
    const {
        apiKey = '',
        model = 'gemini-2.5-flash',
        temp = null,
        weatherCode = 0,
        situation = 'casual'
    } = options;

    const closetItems = await fetchClosetItemsForAI();
    const seasonInfo = getCurrentSeason();

    try {
        if (!apiKey || apiKey === 'YOUR_GEMINI_API_KEY') {
            throw new Error('Gemini APIキーが設定されていません。');
        }

        const compactItems = closetItems.map((item) => ({
            id: item.id,
            item_name: item.item_name || '',
            category: item.normCategory || item.category || '',
            color: item.color || '',
            seasons: Array.isArray(item.seasons) ? item.seasons : []
        }));

        const promptText = [
            'あなたはファッションコーディネーターです。',
            'ユーザーの要望と現在の天気・気温を踏まえ、手持ちクローゼット一覧の中から最適な5枠（tops, outer, bottoms, accessory, shoes）のコーディネートを1つ選んでください。',
            '各枠には必ずクローゼット一覧に存在する id を選ぶか、該当する服がない場合は null を指定してください。',
            '返答は必ず次のJSON形式のみで出力してください（Markdownの ```json などは不要）:',
            '{"slots":{"tops":null,"outer":null,"bottoms":null,"accessory":null,"shoes":null},"comment":"提案理由の短いコメント"}',
            `ユーザーの要望: ${userPrompt}`,
            `現在の天気情報: ${JSON.stringify({ temp, code: weatherCode })}`,
            `手持ちクローゼット一覧: ${JSON.stringify(compactItems)}`
        ].join('\n');

        const endpoint = 'https://generativelanguage.googleapis.com/v1beta/models/' + model + ':generateContent?key=' + encodeURIComponent(apiKey);

        const response = await fetch(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
                contents: [{ parts: [{ text: promptText }] }],
                generationConfig: { responseMimeType: 'application/json' }
            })
        });

        if (!response.ok) {
            const errText = await response.text();
            throw new Error(`Gemini APIエラー (${response.status}): ${errText}`);
        }

        const data = await response.json();
        const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
        const cleanedText = rawText.replace(/^```json\s*/i, '').replace(/\s*```$/i, '').trim();
        const parsed = JSON.parse(cleanedText);

        const itemMap = new Map(closetItems.map((item) => [String(item.id), item]));
        const resolveSlot = (idVal) => (idVal ? itemMap.get(String(idVal)) || null : null);

        const rawSlots = parsed?.slots || {};
        const resolvedSlots = {
            tops: resolveSlot(rawSlots.tops),
            outer: resolveSlot(rawSlots.outer),
            bottoms: resolveSlot(rawSlots.bottoms),
            accessory: resolveSlot(rawSlots.accessory),
            shoes: resolveSlot(rawSlots.shoes)
        };

        if (!Object.values(resolvedSlots).some(Boolean)) {
            throw new Error('有効なアイテムIDが返されませんでした。');
        }

        return {
            slots: resolvedSlots,
            comment: typeof parsed?.comment === 'string' && parsed.comment.trim()
                ? parsed.comment.trim()
                : '入力内容と現在の天気に合わせてコーデを選びました。',
            usedFallback: false
        };
    } catch (error) {
        console.warn('Gemini提案エラー（フォールバックを実行）:', error);

        const picked = pickOutfitWithExclusions(
            closetItems,
            temp,
            seasonInfo,
            new Set(),
            false,
            situation
        );

        return {
            slots: picked.slots,
            comment: '条件に合わせて、手持ちアイテムからおすすめの組み合わせを提案しました。',
            usedFallback: true
        };
    }
}

document.addEventListener('DOMContentLoaded', () => {
    const openBtn = document.getElementById('textSuggestBtn');
    const closeBtn = document.getElementById('closeTextSuggestBtn');
    const saveBtn = document.getElementById('suggestSaveBtn');
    const favCheckbox = document.getElementById('suggestFavCheckbox');
    const overlay = document.getElementById('textSuggestOverlay');
    const submitBtn = document.getElementById('submitTextSuggestBtn');
    const promptInput = document.getElementById('suggestPromptInput');
    const errorMsg = document.getElementById('suggestErrorMessage');
    const coordItems = document.getElementById('suggestCoordItems');
    const tryOnBox = document.getElementById('suggestTryOnBox');

    // 【テスト用】あとでSupabase Edge Functions等に移すまではGitに上げないよう注意
    const GEMINI_API_KEY = '';
    const GEMINI_MODEL = 'gemini-3.5-flash-lite';

    let currentSuggestedSlots = null;
    let hasSuggested = false;

    function updateSaveButtonState(enabled) {
        hasSuggested = enabled;
        if (saveBtn) {
            saveBtn.disabled = !enabled;
        }
    }

    function clearSuggestError() {
        if (promptInput) {
            promptInput.classList.remove('is-error');
        }
        if (errorMsg) {
            errorMsg.textContent = '';
            errorMsg.style.display = 'none';
        }
    }

    function showSuggestError(message) {
        if (promptInput) {
            promptInput.classList.add('is-error');
            promptInput.focus();
        }
        if (errorMsg) {
            errorMsg.textContent = message;
            errorMsg.style.display = 'block';
        }
    }

    function resetDrawerState() {
        currentSuggestedSlots = null;
        if (coordItems) coordItems.innerHTML = '';
        if (tryOnBox) tryOnBox.innerHTML = '';
        if (promptInput) promptInput.value = '';
        if (favCheckbox) favCheckbox.checked = false;
        clearSuggestError();
        updateSaveButtonState(false);
    }

    function renderSuggestedCoord(slots, commentText = '') {
        currentSuggestedSlots = slots;

        if (coordItems) {
            coordItems.innerHTML = '';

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

                const item = slots?.[key];
                if (item && item.imageUrl) {
                    const img = document.createElement('img');
                    img.src = item.imageUrl;
                    img.alt = item.item_name || label;
                    slotEl.appendChild(img);
                }

                grid.appendChild(slotEl);
            });

            coordItems.appendChild(grid);
        }

        if (tryOnBox) {
            tryOnBox.innerHTML = '';
            const commentBox = document.createElement('div');
            commentBox.className = 'suggest-ai-comment';
            commentBox.textContent = commentText || '入力内容と現在の天気に合わせてコーデを選びました。';
            tryOnBox.appendChild(commentBox);
        }
    }

    if (openBtn && overlay) {
        openBtn.addEventListener('click', () => {
            resetDrawerState();
            overlay.classList.add('is-active');
        });
    }

    if (closeBtn && overlay) {
        closeBtn.addEventListener('click', () => {
            overlay.classList.remove('is-active');
        });
    }

    if (overlay) {
        overlay.addEventListener('click', (e) => {
            if (e.target === overlay) {
                overlay.classList.remove('is-active');
            }
        });
    }

    if (promptInput) {
        promptInput.addEventListener('input', () => {
            if (promptInput.value.trim() !== '') {
                clearSuggestError();
            }
        });
    }

    if (submitBtn) {
        submitBtn.addEventListener('click', async () => {
            const text = promptInput ? promptInput.value.trim() : '';

            if (text === '') {
                showSuggestError('提案してほしいコーデの内容やイメージを入力してください。');
                return;
            }

            if (typeof suggestCoordByTextWithGemini !== 'function') {
                showSuggestError('提案ロジックが読み込まれていません。');
                return;
            }

            clearSuggestError();
            updateSaveButtonState(false);
            submitBtn.disabled = true;
            const originalBtnText = submitBtn.textContent;
            submitBtn.textContent = 'AIが提案中...';

            if (tryOnBox) {
                tryOnBox.innerHTML = '<div class="suggest-ai-comment">クローゼットから最適な組み合わせを考えています...</div>';
            }

            try {
                const result = await suggestCoordByTextWithGemini(text, {
                    apiKey: GEMINI_API_KEY,
                    model: GEMINI_MODEL,
                    temp: currentWeatherState?.temp ?? null,
                    weatherCode: currentWeatherState?.code ?? 0,
                    situation: currentSituation
                });

                renderSuggestedCoord(result.slots, result.comment);
                updateSaveButtonState(true);
            } catch (error) {
                console.error('文章提案の実行エラー:', error);
                showSuggestError('提案の生成に失敗しました。時間をおいて再度お試しください。');
            } finally {
                submitBtn.disabled = false;
                submitBtn.textContent = originalBtnText;
            }
        });
    }

    if (saveBtn && overlay) {
        saveBtn.addEventListener('click', async () => {
            if (!hasSuggested || !currentSuggestedSlots) return;

            const payload = {
                tops_path: currentSuggestedSlots.tops?.image_path || null,
                outer_path: currentSuggestedSlots.outer?.image_path || null,
                bottoms_path: currentSuggestedSlots.bottoms?.image_path || null,
                accessory_path: currentSuggestedSlots.accessory?.image_path || null,
                shoes_path: currentSuggestedSlots.shoes?.image_path || null,
                is_favorite: Boolean(favCheckbox?.checked)
            };

            const hasAnyPath = Object.values(payload).some(
                (val, idx) => idx < 5 && Boolean(val)
            );

            if (!hasAnyPath) {
                showSuggestError('保存できる服がありません。');
                return;
            }

            if (typeof supabaseClient === 'undefined' || !supabaseClient?.auth) {
                showSuggestError('データベース接続が見つかりません。');
                return;
            }

            try {
                saveBtn.disabled = true;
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

                if (typeof window.refreshRecommendedCoords === 'function') {
                    window.refreshRecommendedCoords();
                }

                overlay.classList.remove('is-active');
            } catch (error) {
                console.error('文章提案コーデの保存エラー:', error);
                showSuggestError('コーデの保存に失敗しました。');
                saveBtn.disabled = false;
            }
        });
    }
});