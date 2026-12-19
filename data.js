// Complete Japanese Kana dataset with Hepburn Romaji, rows, categories, and confusable groups
window.KANA_DATA = (function () {
  // Each entry: { id, hira, kata, romaji, altRomaji?, row, group }
  // group: 'seion' | 'dakuon' | 'yoon'
  const entries = [
    // ===== 清音 Seion (46) =====
    // あ行
    { id: 'a', hira: 'あ', kata: 'ア', romaji: 'a', row: 'a', group: 'seion' },
    { id: 'i', hira: 'い', kata: 'イ', romaji: 'i', row: 'a', group: 'seion' },
    { id: 'u', hira: 'う', kata: 'ウ', romaji: 'u', row: 'a', group: 'seion' },
    { id: 'e', hira: 'え', kata: 'エ', romaji: 'e', row: 'a', group: 'seion' },
    { id: 'o', hira: 'お', kata: 'オ', romaji: 'o', row: 'a', group: 'seion' },
    // か行
    { id: 'ka', hira: 'か', kata: 'カ', romaji: 'ka', row: 'ka', group: 'seion' },
    { id: 'ki', hira: 'き', kata: 'キ', romaji: 'ki', row: 'ka', group: 'seion' },
    { id: 'ku', hira: 'く', kata: 'ク', romaji: 'ku', row: 'ka', group: 'seion' },
    { id: 'ke', hira: 'け', kata: 'ケ', romaji: 'ke', row: 'ka', group: 'seion' },
    { id: 'ko', hira: 'こ', kata: 'コ', romaji: 'ko', row: 'ka', group: 'seion' },
    // さ行
    { id: 'sa', hira: 'さ', kata: 'サ', romaji: 'sa', row: 'sa', group: 'seion' },
    { id: 'shi', hira: 'し', kata: 'シ', romaji: 'shi', row: 'sa', group: 'seion' },
    { id: 'su', hira: 'す', kata: 'ス', romaji: 'su', row: 'sa', group: 'seion' },
    { id: 'se', hira: 'せ', kata: 'セ', romaji: 'se', row: 'sa', group: 'seion' },
    { id: 'so', hira: 'そ', kata: 'ソ', romaji: 'so', row: 'sa', group: 'seion' },
    // た行
    { id: 'ta', hira: 'た', kata: 'タ', romaji: 'ta', row: 'ta', group: 'seion' },
    { id: 'chi', hira: 'ち', kata: 'チ', romaji: 'chi', row: 'ta', group: 'seion' },
    { id: 'tsu', hira: 'つ', kata: 'ツ', romaji: 'tsu', row: 'ta', group: 'seion' },
    { id: 'te', hira: 'て', kata: 'テ', romaji: 'te', row: 'ta', group: 'seion' },
    { id: 'to', hira: 'と', kata: 'ト', romaji: 'to', row: 'ta', group: 'seion' },
    // な行
    { id: 'na', hira: 'な', kata: 'ナ', romaji: 'na', row: 'na', group: 'seion' },
    { id: 'ni', hira: 'に', kata: 'ニ', romaji: 'ni', row: 'na', group: 'seion' },
    { id: 'nu', hira: 'ぬ', kata: 'ヌ', romaji: 'nu', row: 'na', group: 'seion' },
    { id: 'ne', hira: 'ね', kata: 'ネ', romaji: 'ne', row: 'na', group: 'seion' },
    { id: 'no', hira: 'の', kata: 'ノ', romaji: 'no', row: 'na', group: 'seion' },
    // は行
    { id: 'ha', hira: 'は', kata: 'ハ', romaji: 'ha', row: 'ha', group: 'seion' },
    { id: 'hi', hira: 'ひ', kata: 'ヒ', romaji: 'hi', row: 'ha', group: 'seion' },
    { id: 'fu', hira: 'ふ', kata: 'フ', romaji: 'fu', row: 'ha', group: 'seion' },
    { id: 'he', hira: 'へ', kata: 'ヘ', romaji: 'he', row: 'ha', group: 'seion' },
    { id: 'ho', hira: 'ほ', kata: 'ホ', romaji: 'ho', row: 'ha', group: 'seion' },
    // ま行
    { id: 'ma', hira: 'ま', kata: 'マ', romaji: 'ma', row: 'ma', group: 'seion' },
    { id: 'mi', hira: 'み', kata: 'ミ', romaji: 'mi', row: 'ma', group: 'seion' },
    { id: 'mu', hira: 'む', kata: 'ム', romaji: 'mu', row: 'ma', group: 'seion' },
    { id: 'me', hira: 'め', kata: 'メ', romaji: 'me', row: 'ma', group: 'seion' },
    { id: 'mo', hira: 'も', kata: 'モ', romaji: 'mo', row: 'ma', group: 'seion' },
    // や行
    { id: 'ya', hira: 'や', kata: 'ヤ', romaji: 'ya', row: 'ya', group: 'seion' },
    { id: 'yu', hira: 'ゆ', kata: 'ユ', romaji: 'yu', row: 'ya', group: 'seion' },
    { id: 'yo', hira: 'よ', kata: 'ヨ', romaji: 'yo', row: 'ya', group: 'seion' },
    // ら行
    { id: 'ra', hira: 'ら', kata: 'ラ', romaji: 'ra', row: 'ra', group: 'seion' },
    { id: 'ri', hira: 'り', kata: 'リ', romaji: 'ri', row: 'ra', group: 'seion' },
    { id: 'ru', hira: 'る', kata: 'ル', romaji: 'ru', row: 'ra', group: 'seion' },
    { id: 're', hira: 'れ', kata: 'レ', romaji: 're', row: 'ra', group: 'seion' },
    { id: 'ro', hira: 'ろ', kata: 'ロ', romaji: 'ro', row: 'ra', group: 'seion' },
    // わ行 + ん
    { id: 'wa', hira: 'わ', kata: 'ワ', romaji: 'wa', row: 'wa', group: 'seion' },
    { id: 'wo', hira: 'を', kata: 'ヲ', romaji: 'wo', row: 'wa', group: 'seion', note: '作助词时读 o' },
    { id: 'n', hira: 'ん', kata: 'ン', romaji: 'n', row: 'wa', group: 'seion' },

    // ===== 浊音・半浊音 Dakuon / Handakuon (25) =====
    // が行
    { id: 'ga', hira: 'が', kata: 'ガ', romaji: 'ga', row: 'ga', group: 'dakuon' },
    { id: 'gi', hira: 'ぎ', kata: 'ギ', romaji: 'gi', row: 'ga', group: 'dakuon' },
    { id: 'gu', hira: 'ぐ', kata: 'グ', romaji: 'gu', row: 'ga', group: 'dakuon' },
    { id: 'ge', hira: 'げ', kata: 'ゲ', romaji: 'ge', row: 'ga', group: 'dakuon' },
    { id: 'go', hira: 'ご', kata: 'ゴ', romaji: 'go', row: 'ga', group: 'dakuon' },
    // ざ行
    { id: 'za', hira: 'ざ', kata: 'ザ', romaji: 'za', row: 'za', group: 'dakuon' },
    { id: 'ji', hira: 'じ', kata: 'ジ', romaji: 'ji', row: 'za', group: 'dakuon' },
    { id: 'zu', hira: 'ず', kata: 'ズ', romaji: 'zu', row: 'za', group: 'dakuon' },
    { id: 'ze', hira: 'ぜ', kata: 'ゼ', romaji: 'ze', row: 'za', group: 'dakuon' },
    { id: 'zo', hira: 'ぞ', kata: 'ゾ', romaji: 'zo', row: 'za', group: 'dakuon' },
    // だ行
    { id: 'da', hira: 'だ', kata: 'ダ', romaji: 'da', row: 'da', group: 'dakuon' },
    { id: 'dji', hira: 'ぢ', kata: 'ヂ', romaji: 'ji (di)', row: 'da', group: 'dakuon', note: '多读 ji，少见' },
    { id: 'dzu', hira: 'づ', kata: 'ヅ', romaji: 'zu (du)', row: 'da', group: 'dakuon', note: '多读 zu' },
    { id: 'de', hira: 'で', kata: 'デ', romaji: 'de', row: 'da', group: 'dakuon' },
    { id: 'do', hira: 'ど', kata: 'ド', romaji: 'do', row: 'da', group: 'dakuon' },
    // ば行
    { id: 'ba', hira: 'ば', kata: 'バ', romaji: 'ba', row: 'ba', group: 'dakuon' },
    { id: 'bi', hira: 'び', kata: 'ビ', romaji: 'bi', row: 'ba', group: 'dakuon' },
    { id: 'bu', hira: 'ぶ', kata: 'ブ', romaji: 'bu', row: 'ba', group: 'dakuon' },
    { id: 'be', hira: 'べ', kata: 'ベ', romaji: 'be', row: 'ba', group: 'dakuon' },
    { id: 'bo', hira: 'ぼ', kata: 'ボ', romaji: 'bo', row: 'ba', group: 'dakuon' },
    // ぱ行
    { id: 'pa', hira: 'ぱ', kata: 'パ', romaji: 'pa', row: 'pa', group: 'dakuon' },
    { id: 'pi', hira: 'ぴ', kata: 'ピ', romaji: 'pi', row: 'pa', group: 'dakuon' },
    { id: 'pu', hira: 'ぷ', kata: 'プ', romaji: 'pu', row: 'pa', group: 'dakuon' },
    { id: 'pe', hira: 'ぺ', kata: 'ペ', romaji: 'pe', row: 'pa', group: 'dakuon' },
    { id: 'po', hira: 'ぽ', kata: 'ポ', romaji: 'po', row: 'pa', group: 'dakuon' },

    // ===== 拗音 Yoon (33) =====
    { id: 'kya', hira: 'きゃ', kata: 'キャ', romaji: 'kya', row: 'kya', group: 'yoon' },
    { id: 'kyu', hira: 'きゅ', kata: 'キュ', romaji: 'kyu', row: 'kya', group: 'yoon' },
    { id: 'kyo', hira: 'きょ', kata: 'キョ', romaji: 'kyo', row: 'kya', group: 'yoon' },

    { id: 'sha', hira: 'しゃ', kata: 'シャ', romaji: 'sha', row: 'sha', group: 'yoon' },
    { id: 'shu', hira: 'しゅ', kata: 'シュ', romaji: 'shu', row: 'sha', group: 'yoon' },
    { id: 'sho', hira: 'しょ', kata: 'ショ', romaji: 'sho', row: 'sha', group: 'yoon' },

    { id: 'cha', hira: 'ちゃ', kata: 'チャ', romaji: 'cha', row: 'cha', group: 'yoon' },
    { id: 'chu', hira: 'ちゅ', kata: 'チュ', romaji: 'chu', row: 'cha', group: 'yoon' },
    { id: 'cho', hira: 'ちょ', kata: 'チョ', romaji: 'cho', row: 'cha', group: 'yoon' },

    { id: 'nya', hira: 'にゃ', kata: 'ニャ', romaji: 'nya', row: 'nya', group: 'yoon' },
    { id: 'nyu', hira: 'にゅ', kata: 'ニュ', romaji: 'nyu', row: 'nya', group: 'yoon' },
    { id: 'nyo', hira: 'にょ', kata: 'ニョ', romaji: 'nyo', row: 'nya', group: 'yoon' },

    { id: 'hya', hira: 'ひゃ', kata: 'ヒャ', romaji: 'hya', row: 'hya', group: 'yoon' },
    { id: 'hyu', hira: 'ひゅ', kata: 'ヒュ', romaji: 'hyu', row: 'hya', group: 'yoon' },
    { id: 'hyo', hira: 'ひょ', kata: 'ヒョ', romaji: 'hyo', row: 'hya', group: 'yoon' },

    { id: 'mya', hira: 'みゃ', kata: 'ミャ', romaji: 'mya', row: 'mya', group: 'yoon' },
    { id: 'myu', hira: 'みゅ', kata: 'ミュ', romaji: 'myu', row: 'mya', group: 'yoon' },
    { id: 'myo', hira: 'みょ', kata: 'ミョ', romaji: 'myo', row: 'mya', group: 'yoon' },

    { id: 'rya', hira: 'りゃ', kata: 'リャ', romaji: 'rya', row: 'rya', group: 'yoon' },
    { id: 'ryu', hira: 'りゅ', kata: 'リュ', romaji: 'ryu', row: 'rya', group: 'yoon' },
    { id: 'ryo', hira: 'りょ', kata: 'リョ', romaji: 'ryo', row: 'rya', group: 'yoon' },

    { id: 'gya', hira: 'ぎゃ', kata: 'ギャ', romaji: 'gya', row: 'gya', group: 'yoon' },
    { id: 'gyu', hira: 'ぎゅ', kata: 'ギュ', romaji: 'gyu', row: 'gya', group: 'yoon' },
    { id: 'gyo', hira: 'ぎょ', kata: 'ギョ', romaji: 'gyo', row: 'gya', group: 'yoon' },

    { id: 'ja', hira: 'じゃ', kata: 'ジャ', romaji: 'ja', row: 'ja', group: 'yoon' },
    { id: 'ju', hira: 'じゅ', kata: 'ジュ', romaji: 'ju', row: 'ja', group: 'yoon' },
    { id: 'jo', hira: 'じょ', kata: 'ジョ', romaji: 'jo', row: 'ja', group: 'yoon' },

    { id: 'bya', hira: 'びゃ', kata: 'ビャ', romaji: 'bya', row: 'bya', group: 'yoon' },
    { id: 'byu', hira: 'びゅ', kata: 'ビュ', romaji: 'byu', row: 'bya', group: 'yoon' },
    { id: 'byo', hira: 'びょ', kata: 'ビョ', romaji: 'byo', row: 'bya', group: 'yoon' },

    { id: 'pya', hira: 'ぴゃ', kata: 'ピャ', romaji: 'pya', row: 'pya', group: 'yoon' },
    { id: 'pyu', hira: 'ぴゅ', kata: 'ピュ', romaji: 'pyu', row: 'pya', group: 'yoon' },
    { id: 'pyo', hira: 'ぴょ', kata: 'ピョ', romaji: 'pyo', row: 'pya', group: 'yoon' },
  ];

  // Visually/phonetically confusable groups for smart distractors & targeted drilling
  const confusableGroups = [
    // Katakana classics
    ['shi', 'tsu', 'so', 'n', 'no'],
    ['a', 'ma', 'mu', 'ya'],
    ['u', 'wa', 'fu', 'ra', 'wo'],
    ['ku', 'ke', 'ta', 'da'],
    ['ko', 'yu', 'yo', 'ro', 'e'],
    ['na', 'me', 'chi', 'te', 'su'],
    ['nu', 'su', 'ne', 'ho'],
    ['ri', 'ru', 're', 'i'],
    ['sa', 'se', 'ki', 'to'],
    ['o', 'ho', 'a'],
    ['ha', 'pa', 'ba'],
    // Hiragana classics
    ['nu', 'me', 'no', 'a', 'o'],
    ['wa', 're', 'ne'],
    ['ru', 'ro'],
    ['sa', 'chi', 'ki'],
    ['ha', 'ho', 'ma'],
    ['ta', 'na', 'ni', 'ka'],
    ['tsu', 'u', 'shi', 'su'],
    ['i', 'ri', 'ko', 'ni'],
    // Phonetically similar
    ['shi', 'ji', 'chi'],
    ['zu', 'dzu', 'su', 'tsu'],
    ['ji', 'dji', 'chi', 'shi'],
    ['za', 'sa', 'da', 'ta'],
    ['ga', 'ka', 'ba', 'pa', 'ha'],
    ['gi', 'ki', 'bi', 'pi', 'hi'],
    ['gu', 'ku', 'bu', 'pu', 'fu'],
    ['ge', 'ke', 'be', 'pe', 'he'],
    ['go', 'ko', 'bo', 'po', 'ho'],
    // Yoon pairs
    ['sha', 'cha', 'ja', 'kya'],
    ['shu', 'chu', 'ju', 'kyu'],
    ['sho', 'cho', 'jo', 'kyo'],
    ['nya', 'mya', 'hya', 'rya'],
    ['nyu', 'myu', 'hyu', 'ryu'],
    ['nyo', 'myo', 'hyo', 'ryo'],
    ['bya', 'pya', 'hya', 'gya'],
    ['byu', 'pyu', 'hyu', 'gyu'],
    ['byo', 'pyo', 'hyo', 'gyo'],
  ];

  // Build quick lookup of confusable IDs per kana
  const confusableMap = {};
  const validIds = new Set(entries.map((e) => e.id));
  entries.forEach((e) => {
    confusableMap[e.id] = new Set();
  });
  confusableGroups.forEach((grp) => {
    const filtered = grp.filter((id) => validIds.has(id));
    filtered.forEach((a) => {
      filtered.forEach((b) => {
        if (a !== b) confusableMap[a].add(b);
      });
    });
  });

  // Curated "易混精选" preset IDs
  const confusablePresetIds = [
    'shi', 'tsu', 'so', 'n',
    'nu', 'me', 'wa', 're', 'ne',
    'ru', 'ro', 'sa', 'chi',
    'ku', 'ke', 'ta', 'u',
    'a', 'o', 'ha', 'ho', 'ma',
    'no', 'ko', 'yu', 'yo', 'ra', 'fu', 'wo',
  ];

  const rows = [
    { id: 'a', label: 'あ行', group: 'seion', slots: ['a', 'i', 'u', 'e', 'o'] },
    { id: 'ka', label: 'か行', group: 'seion', slots: ['ka', 'ki', 'ku', 'ke', 'ko'] },
    { id: 'sa', label: 'さ行', group: 'seion', slots: ['sa', 'shi', 'su', 'se', 'so'] },
    { id: 'ta', label: 'た行', group: 'seion', slots: ['ta', 'chi', 'tsu', 'te', 'to'] },
    { id: 'na', label: 'な行', group: 'seion', slots: ['na', 'ni', 'nu', 'ne', 'no'] },
    { id: 'ha', label: 'は行', group: 'seion', slots: ['ha', 'hi', 'fu', 'he', 'ho'] },
    { id: 'ma', label: 'ま行', group: 'seion', slots: ['ma', 'mi', 'mu', 'me', 'mo'] },
    { id: 'ya', label: 'や行', group: 'seion', slots: ['ya', null, 'yu', null, 'yo'] },
    { id: 'ra', label: 'ら行', group: 'seion', slots: ['ra', 'ri', 'ru', 're', 'ro'] },
    { id: 'wa', label: 'わ行', group: 'seion', slots: ['wa', null, null, null, 'wo'] },
    { id: 'n_row', label: 'ん', group: 'seion', slots: ['n', null, null, null, null], chartOnly: true },

    { id: 'ga', label: 'が行', group: 'dakuon', slots: ['ga', 'gi', 'gu', 'ge', 'go'] },
    { id: 'za', label: 'ざ行', group: 'dakuon', slots: ['za', 'ji', 'zu', 'ze', 'zo'] },
    { id: 'da', label: 'だ行', group: 'dakuon', slots: ['da', 'dji', 'dzu', 'de', 'do'] },
    { id: 'ba', label: 'ば行', group: 'dakuon', slots: ['ba', 'bi', 'bu', 'be', 'bo'] },
    { id: 'pa', label: 'ぱ行', group: 'dakuon', slots: ['pa', 'pi', 'pu', 'pe', 'po'] },

    { id: 'kya', label: 'きゃ行', group: 'yoon', slots: ['kya', 'kyu', 'kyo'] },
    { id: 'sha', label: 'しゃ行', group: 'yoon', slots: ['sha', 'shu', 'sho'] },
    { id: 'cha', label: 'ちゃ行', group: 'yoon', slots: ['cha', 'chu', 'cho'] },
    { id: 'nya', label: 'にゃ行', group: 'yoon', slots: ['nya', 'nyu', 'nyo'] },
    { id: 'hya', label: 'ひゃ行', group: 'yoon', slots: ['hya', 'hyu', 'hyo'] },
    { id: 'mya', label: 'みゃ行', group: 'yoon', slots: ['mya', 'myu', 'myo'] },
    { id: 'rya', label: 'りゃ行', group: 'yoon', slots: ['rya', 'ryu', 'ryo'] },
    { id: 'gya', label: 'ぎゃ行', group: 'yoon', slots: ['gya', 'gyu', 'gyo'] },
    { id: 'ja', label: 'じゃ行', group: 'yoon', slots: ['ja', 'ju', 'jo'] },
    { id: 'bya', label: 'びゃ行', group: 'yoon', slots: ['bya', 'byu', 'byo'] },
    { id: 'pya', label: 'ぴゃ行', group: 'yoon', slots: ['pya', 'pyu', 'pyo'] },
  ];

  const byId = {};
  entries.forEach((e) => {
    byId[e.id] = e;
  });

  // Example words for every single kana (hiragana & katakana)
  const kanaExamples = {
    a: { hira: ['あさ', 'asa', '早上'], kata: ['アイス', 'aisu', '冰淇淋'] },
    i: { hira: ['いぬ', 'inu', '狗'], kata: ['インク', 'inku', '墨水'] },
    u: { hira: ['うみ', 'umi', '大海'], kata: ['ウェブ', 'webu', '网页'] },
    e: { hira: ['えき', 'eki', '车站'], kata: ['エアコン', 'eakon', '空调'] },
    o: { hira: ['おちゃ', 'ocha', '茶'], kata: ['オフィス', 'ofisu', '办公室'] },

    ka: { hira: ['かさ', 'kasa', '雨伞'], kata: ['カメラ', 'kamera', '相机'] },
    ki: { hira: ['きって', 'kitte', '邮票'], kata: ['キッチン', 'kitchin', '厨房'] },
    ku: { hira: ['くつ', 'kutsu', '鞋子'], kata: ['クラス', 'kurasu', '班级'] },
    ke: { hira: ['けさ', 'kesa', '今天早上'], kata: ['ケーキ', 'kēki', '蛋糕'] },
    ko: { hira: ['こえ', 'koe', '声音'], kata: ['コーヒー', 'kōhī', '咖啡'] },

    sa: { hira: ['さくら', 'sakura', '樱花'], kata: ['サラダ', 'sarada', '沙拉'] },
    shi: { hira: ['しごと', 'shigoto', '工作'], kata: ['シャツ', 'shatsu', '衬衫'] },
    su: { hira: ['すし', 'sushi', '寿司'], kata: ['スマホ', 'sumaho', '智能手机'] },
    se: { hira: ['せんせい', 'sensei', '老师'], kata: ['セット', 'setto', '套餐/组合'] },
    so: { hira: ['そら', 'sora', '天空'], kata: ['ソフト', 'sofuto', '软件/软的'] },

    ta: { hira: ['たべる', 'taberu', '吃'], kata: ['タクシー', 'takushī', '出租车'] },
    chi: { hira: ['ちず', 'chizu', '地图'], kata: ['チェック', 'chekku', '检查'] },
    tsu: { hira: ['つき', 'tsuki', '月亮'], kata: ['ツアー', 'tsuā', '旅行团'] },
    te: { hira: ['てがみ', 'tegami', '信'], kata: ['テレビ', 'terebi', '电视'] },
    to: { hira: ['とけい', 'tokei', '手表/时钟'], kata: ['トイレ', 'toire', '洗手间'] },

    na: { hira: ['なつ', 'natsu', '夏天'], kata: ['ナイフ', 'naifu', '刀子'] },
    ni: { hira: ['にほん', 'nihon', '日本'], kata: ['ニュース', 'nyūsu', '新闻'] },
    nu: { hira: ['ぬの', 'nuno', '布'], kata: ['ヌードル', 'nūdoru', '面条'] },
    ne: { hira: ['ねこ', 'neko', '猫'], kata: ['ネット', 'netto', '网络'] },
    no: { hira: ['のみもの', 'nomimono', '饮料'], kata: ['ノート', 'nōto', '笔记本'] },

    ha: { hira: ['はな', 'hana', '花'], kata: ['ハンカチ', 'hankachi', '手帕'] },
    hi: { hira: ['ひと', 'hito', '人'], kata: ['ヒント', 'hinto', '提示'] },
    fu: { hira: ['ふゆ', 'fuyu', '冬天'], kata: ['ファイル', 'fairu', '文件'] },
    he: { hira: ['へや', 'heya', '房间'], kata: ['ヘルメット', 'herumetto', '头盔'] },
    ho: { hira: ['ほん', 'hon', '书'], kata: ['ホテル', 'hoteru', '酒店'] },

    ma: { hira: ['まど', 'mado', '窗户'], kata: ['マスク', 'masuku', '口罩'] },
    mi: { hira: ['みず', 'mizu', '水'], kata: ['ミルク', 'miruku', '牛奶'] },
    mu: { hira: ['むし', 'mushi', '虫子'], kata: ['ムード', 'mūdo', '氛围'] },
    me: { hira: ['めがね', 'megane', '眼镜'], kata: ['メール', 'mēru', '邮件'] },
    mo: { hira: ['もり', 'mori', '森林'], kata: ['メモ', 'memo', '备忘录'] },

    ya: { hira: ['やま', 'yama', '山'], kata: ['ヤード', 'yādo', '码'] },
    yu: { hira: ['ゆき', 'yuki', '雪'], kata: ['ユーザー', 'yūzā', '用户'] },
    yo: { hira: ['よる', 'yoru', '夜晚'], kata: ['ヨーグルト', 'yōguruto', '酸奶'] },

    ra: { hira: ['らいねん', 'rainen', '明年'], kata: ['ラーメン', 'rāmen', '拉面'] },
    ri: { hira: ['りんご', 'ringo', '苹果'], kata: ['リンク', 'rinku', '链接'] },
    ru: { hira: ['るす', 'rusu', '不在家'], kata: ['ルール', 'rūru', '规则'] },
    re: { hira: ['れきし', 'rekishi', '历史'], kata: ['レシート', 'reshīto', '小票'] },
    ro: { hira: ['ろく', 'roku', '六'], kata: ['ログイン', 'roguin', '登录'] },

    wa: { hira: ['わたし', 'watashi', '我'], kata: ['ワイン', 'wain', '红酒'] },
    wo: { hira: ['みずをのむ', 'mizu o nomu', '喝水(助词)'], kata: ['ヲタク', 'wotaku', '御宅(少用)'] },
    n: { hira: ['てんき', 'tenki', '天气'], kata: ['パソコン', 'pasokon', '电脑'] },

    ga: { hira: ['がっこう', 'gakkō', '学校'], kata: ['ガラス', 'garasu', '玻璃'] },
    gi: { hira: ['ぎんこう', 'ginkō', '银行'], kata: ['ギター', 'gitā', '吉他'] },
    gu: { hira: ['ぐあい', 'guai', '身体状况'], kata: ['グループ', 'gurūpu', '小组'] },
    ge: { hira: ['げんき', 'genki', '精神好'], kata: ['ゲーム', 'gēmu', '游戏'] },
    go: { hira: ['ごはん', 'gohan', '米饭/饭'], kata: ['ゴール', 'gōru', '目标/终点'] },

    za: { hira: ['ざっし', 'zasshi', '杂志'], kata: ['デザート', 'dezāto', '甜点'] },
    ji: { hira: ['じかん', 'jikan', '时间'], kata: ['ジュース', 'jūsu', '果汁'] },
    zu: { hira: ['ずっと', 'zutto', '一直'], kata: ['チーズ', 'chīzu', '奶酪'] },
    ze: { hira: ['ぜんぶ', 'zenbu', '全部'], kata: ['ゼロ', 'zero', '零'] },
    zo: { hira: ['ぞう', 'zō', '大象'], kata: ['ゾンビ', 'zonbi', '丧尸'] },

    da: { hira: ['だいじょうぶ', 'daijōbu', '没关系'], kata: ['ダンス', 'dansu', '舞蹈'] },
    dji: { hira: ['はなぢ', 'hanaji', '鼻血'], kata: ['ヂャンボ', 'janbo', '旧拼写少见'] },
    dzu: { hira: ['つづく', 'tsuzuku', '继续'], kata: ['ヅカ', 'zuka', '宝塚简称'] },
    de: { hira: ['でんしゃ', 'densha', '电车'], kata: ['データ', 'dēta', '数据'] },
    do: { hira: ['どこ', 'doko', '哪里'], kata: ['ドア', 'doa', '门'] },

    ba: { hira: ['ばしょ', 'basho', '地点'], kata: ['バス', 'basu', '公交车'] },
    bi: { hira: ['びょういん', 'byōin', '医院'], kata: ['ビール', 'bīru', '啤酒'] },
    bu: { hira: ['ぶどう', 'budō', '葡萄'], kata: ['ブログ', 'burogu', '博客'] },
    be: { hira: ['べんきょう', 'benkyō', '学习'], kata: ['ベッド', 'beddo', '床'] },
    bo: { hira: ['ぼうし', 'bōshi', '帽子'], kata: ['ボタン', 'botan', '按钮'] },

    pa: { hira: ['ぱっと', 'patto', '一下子'], kata: ['パン', 'pan', '面包'] },
    pi: { hira: ['ぴかぴか', 'pikapika', '闪亮'], kata: ['ピアノ', 'piano', '钢琴'] },
    pu: { hira: ['ぷるぷる', 'purupuru', 'Q弹发抖'], kata: ['アプリ', 'apuri', 'App应用'] },
    pe: { hira: ['ぺこぺこ', 'pekopeko', '肚子饿扁'], kata: ['ページ', 'pēji', '页面'] },
    po: { hira: ['ぽかぽか', 'pokapoka', '暖洋洋'], kata: ['ポスト', 'posuto', '邮箱/帖子'] },

    kya: { hira: ['きゃく', 'kyaku', '客人'], kata: ['キャンプ', 'kyanpu', '露营'] },
    kyu: { hira: ['きゅうに', 'kyūni', '突然'], kata: ['キュート', 'kyūto', '可爱'] },
    kyo: { hira: ['きょう', 'kyō', '今天'], kata: ['キョトン', 'kyoton', '愣住的样子'] },

    sha: { hira: ['しゃしん', 'shashin', '照片'], kata: ['シャワー', 'shawā', '淋浴'] },
    shu: { hira: ['しゅくだい', 'shukudai', '作业'], kata: ['シュガー', 'shugā', '白糖'] },
    sho: { hira: ['しょうらい', 'shōrai', '将来'], kata: ['ショップ', 'shoppu', '商店'] },

    cha: { hira: ['ちゃいろ', 'chairo', '茶色'], kata: ['チャット', 'chatto', '聊天'] },
    chu: { hira: ['ちゅうごく', 'chūgoku', '中国'], kata: ['チューブ', 'chūbu', '管子'] },
    cho: { hira: ['ちょっと', 'chotto', '稍微/等下'], kata: ['チョコ', 'choko', '巧克力'] },

    nya: { hira: ['にゃんこ', 'nyanko', '小猫咪'], kata: ['ニャン', 'nyan', '喵'] },
    nyu: { hira: ['にゅうりょく', 'nyūryoku', '输入'], kata: ['ニュース', 'nyūsu', '新闻'] },
    nyo: { hira: ['にょうぼう', 'nyōbō', '妻子'], kata: ['ニョッキ', 'nyokki', '意式面疙瘩'] },

    hya: { hira: ['ひゃく', 'hyaku', '一百'], kata: ['ヒャッホウ', 'hyahhō', '耶呼'] },
    hyu: { hira: ['ひゅうが', 'hyūga', '日向(地名)'], kata: ['ヒューマン', 'hyūman', '人类'] },
    hyo: { hira: ['ひょう', 'hyō', '表格/豹'], kata: ['ヒョウモン', 'hyōmon', '豹纹'] },

    mya: { hira: ['みゃく', 'myaku', '脉搏'], kata: ['ミャンマー', 'myanmā', '缅甸'] },
    myu: { hira: ['みゅーじっく', 'myūjikku', '音乐'], kata: ['ミュージック', 'myūjikku', '音乐'] },
    myo: { hira: ['みょうじ', 'myōji', '姓氏'], kata: ['ミョウバン', 'myōban', '明矾'] },

    rya: { hira: ['りゃく', 'ryaku', '简称'], kata: ['リャマ', 'ryama', '羊驼'] },
    ryu: { hira: ['りゅう', 'ryū', '龙'], kata: ['リュック', 'ryukku', '双肩包'] },
    ryo: { hira: ['りょこう', 'ryokō', '旅行'], kata: ['リョウガ', 'ryōga', '凌驾'] },

    gya: { hira: ['ぎゃく', 'gyaku', '相反'], kata: ['ギャグ', 'gyagu', '段子/笑话'] },
    gyu: { hira: ['ぎゅうにく', 'gyūniku', '牛肉'], kata: ['ギュッと', 'gyutto', '紧紧地'] },
    gyo: { hira: ['ぎょうざ', 'gyōza', '饺子'], kata: ['ギョッ', 'gyo', '吓一跳'] },

    ja: { hira: ['じゃあね', 'jāne', '再见'], kata: ['ジャム', 'jamu', '果酱'] },
    ju: { hira: ['じゅうしょ', 'jūsho', '住址'], kata: ['ジュース', 'jūsu', '果汁'] },
    jo: { hira: ['じょうず', 'jōzu', '擅长'], kata: ['ジョーク', 'jōku', '笑话'] },

    bya: { hira: ['びゃくや', 'byakuya', '白夜'], kata: ['ビャンビャン', 'byanbyan', 'biangbiang面'] },
    byu: { hira: ['びゅうびゅう', 'byūbyū', '呼呼(风声)'], kata: ['ビュー', 'byū', '视图/风景'] },
    byo: { hira: ['びょういん', 'byōin', '医院'], kata: ['ビョウブ', 'byōbu', '屏风'] },

    pya: { hira: ['ろっぴゃく', 'roppyaku', '六百'], kata: ['ピャー', 'pyā', '拟声词'] },
    pyu: { hira: ['ぴゅっと', 'pyutto', '嗖地'], kata: ['コンピューター', 'konpyūtā', '计算机'] },
    pyo: { hira: ['ぴょんと', 'pyonto', '蹦地'], kata: ['ピョンピョン', 'pyonpyon', '蹦蹦跳跳'] },
  };

  // Curated words & short phrases bank
  // cat: 'hira' | 'kata' | 'rule' | 'sent'
  const phrases = [
    // ===== 平假名高频词 (26) =====
    { id: 'p_ohayo', cat: 'hira', text: 'おはよう', romaji: 'ohayō', meaning: '早上好' },
    { id: 'p_arigato', cat: 'hira', text: 'ありがとう', romaji: 'arigatō', meaning: '谢谢' },
    { id: 'p_ashite', cat: 'hira', text: 'あした', romaji: 'ashita', meaning: '明天' },
    { id: 'p_kino', cat: 'hira', text: 'きのう', romaji: 'kinō', meaning: '昨天' },
    { id: 'p_kyo', cat: 'hira', text: 'きょう', romaji: 'kyō', meaning: '今天' },
    { id: 'p_shigoto', cat: 'hira', text: 'しごと', romaji: 'shigoto', meaning: '工作' },
    { id: 'p_kaisha', cat: 'hira', text: 'かいしゃ', romaji: 'kaisha', meaning: '公司' },
    { id: 'p_tomodachi', cat: 'hira', text: 'ともだち', romaji: 'tomodachi', meaning: '朋友' },
    { id: 'p_tabemono', cat: 'hira', text: 'たべもの', romaji: 'tabemono', meaning: '食物' },
    { id: 'p_nomimono', cat: 'hira', text: 'のみもの', romaji: 'nomimono', meaning: '饮料' },
    { id: 'p_jikan', cat: 'hira', text: 'じかん', romaji: 'jikan', meaning: '时间' },
    { id: 'p_tenki', cat: 'hira', text: 'てんき', romaji: 'tenki', meaning: '天气' },
    { id: 'p_densha', cat: 'hira', text: 'でんしゃ', romaji: 'densha', meaning: '电车' },
    { id: 'p_byoin', cat: 'hira', text: 'びょういん', romaji: 'byōin', meaning: '医院' },
    { id: 'p_benkyo', cat: 'hira', text: 'べんきょう', romaji: 'benkyō', meaning: '学习' },
    { id: 'p_ryoko', cat: 'hira', text: 'りょこう', romaji: 'ryokō', meaning: '旅行' },
    { id: 'p_shashin', cat: 'hira', text: 'しゃしん', romaji: 'shashin', meaning: '照片' },
    { id: 'p_reizo', cat: 'hira', text: 'れいぞうこ', romaji: 'reizōko', meaning: '冰箱' },
    { id: 'p_megane', cat: 'hira', text: 'めがね', romaji: 'megane', meaning: '眼镜' },
    { id: 'p_sakura', cat: 'hira', text: 'さくら', romaji: 'sakura', meaning: '樱花' },
    { id: 'p_neko', cat: 'hira', text: 'ねこ', romaji: 'neko', meaning: '猫' },
    { id: 'p_inu', cat: 'hira', text: 'いぬ', romaji: 'inu', meaning: '狗' },
    { id: 'p_mizu', cat: 'hira', text: 'みず', romaji: 'mizu', meaning: '水' },
    { id: 'p_namae', cat: 'hira', text: 'なまえ', romaji: 'namae', meaning: '名字' },
    { id: 'p_shumi', cat: 'hira', text: 'しゅみ', romaji: 'shumi', meaning: '兴趣爱好' },
    { id: 'p_daijobu', cat: 'hira', text: 'だいじょうぶ', romaji: 'daijōbu', meaning: '没关系' },

    // ===== 片假名外来语 (26) =====
    { id: 'p_kohi', cat: 'kata', text: 'コーヒー', romaji: 'kōhī', meaning: '咖啡' },
    { id: 'p_sumaho', cat: 'kata', text: 'スマホ', romaji: 'sumaho', meaning: '智能手机' },
    { id: 'p_apuri', cat: 'kata', text: 'アプリ', romaji: 'apuri', meaning: 'App 应用' },
    { id: 'p_konbini', cat: 'kata', text: 'コンビニ', romaji: 'konbini', meaning: '便利店' },
    { id: 'p_meru', cat: 'kata', text: 'メール', romaji: 'mēru', meaning: '电子邮件' },
    { id: 'p_pasokon', cat: 'kata', text: 'パソコン', romaji: 'pasokon', meaning: '电脑' },
    { id: 'p_eakon', cat: 'kata', text: 'エアコン', romaji: 'eakon', meaning: '空调' },
    { id: 'p_ramen', cat: 'kata', text: 'ラーメン', romaji: 'rāmen', meaning: '拉面' },
    { id: 'p_biru', cat: 'kata', text: 'ビール', romaji: 'bīru', meaning: '啤酒' },
    { id: 'p_hoteru', cat: 'kata', text: 'ホテル', romaji: 'hoteru', meaning: '酒店' },
    { id: 'p_takushi', cat: 'kata', text: 'タクシー', romaji: 'takushī', meaning: '出租车' },
    { id: 'p_supa', cat: 'kata', text: 'スーパー', romaji: 'sūpā', meaning: '超市' },
    { id: 'p_terebi', cat: 'kata', text: 'テレビ', romaji: 'terebi', meaning: '电视' },
    { id: 'p_kamera', cat: 'kata', text: 'カメラ', romaji: 'kamera', meaning: '相机' },
    { id: 'p_netto', cat: 'kata', text: 'ネット', romaji: 'netto', meaning: '网络' },
    { id: 'p_memo', cat: 'kata', text: 'メモ', romaji: 'memo', meaning: '备忘录' },
    { id: 'p_chekku', cat: 'kata', text: 'チェック', romaji: 'chekku', meaning: '检查/勾选' },
    { id: 'p_fairu', cat: 'kata', text: 'ファイル', romaji: 'fairu', meaning: '文件' },
    { id: 'p_chimu', cat: 'kata', text: 'チーム', romaji: 'chīmu', meaning: '团队' },
    { id: 'p_tesuto', cat: 'kata', text: 'テスト', romaji: 'tesuto', meaning: '测试/考试' },
    { id: 'p_aisu', cat: 'kata', text: 'アイス', romaji: 'aisu', meaning: '冰淇淋' },
    { id: 'p_shatsu', cat: 'kata', text: 'シャツ', romaji: 'shatsu', meaning: '衬衫' },
    { id: 'p_pan', cat: 'kata', text: 'パン', romaji: 'pan', meaning: '面包' },
    { id: 'p_choko', cat: 'kata', text: 'チョコ', romaji: 'choko', meaning: '巧克力' },
    { id: 'p_keki', cat: 'kata', text: 'ケーキ', romaji: 'kēki', meaning: '蛋糕' },
    { id: 'p_gemu', cat: 'kata', text: 'ゲーム', romaji: 'gēmu', meaning: '游戏' },

    // ===== 长音・促音・助词 (18) =====
    { id: 'p_kitte', cat: 'rule', text: 'きって', romaji: 'kitte', meaning: '邮票', note: '促音 っ 停顿一拍' },
    { id: 'p_zasshi', cat: 'rule', text: 'ざっし', romaji: 'zasshi', meaning: '杂志', note: '促音 っ 双写 s' },
    { id: 'p_gakko', cat: 'rule', text: 'がっこう', romaji: 'gakkō', meaning: '学校', note: '促音 っ + 长音 う' },
    { id: 'p_chotto', cat: 'rule', text: 'ちょっと', romaji: 'chotto', meaning: '稍微/等一下', note: '拗音 + 促音' },
    { id: 'p_yukkuri', cat: 'rule', text: 'ゆっくり', romaji: 'yukkuri', meaning: '慢慢地', note: '促音 っ 停顿一拍' },
    { id: 'p_okasan', cat: 'rule', text: 'おかあさん', romaji: 'okāsan', meaning: '妈妈', note: '长音 あ' },
    { id: 'p_onisan', cat: 'rule', text: 'おにいさん', romaji: 'onīsan', meaning: '哥哥', note: '长音 い' },
    { id: 'p_sensei', cat: 'rule', text: 'せんせい', romaji: 'sensei', meaning: '老师', note: 'え段 + い 读长音 ē' },
    { id: 'p_eiga', cat: 'rule', text: 'えいが', romaji: 'eiga', meaning: '电影', note: 'え段 + い 读长音 ē' },
    { id: 'p_kuko', cat: 'rule', text: 'くうこう', romaji: 'kūkō', meaning: '机场', note: '长音 う + お段う' },
    { id: 'p_baggu', cat: 'rule', text: 'バッグ', romaji: 'baggu', meaning: '包/手提包', note: '片假名促音 ッ' },
    { id: 'p_beddo', cat: 'rule', text: 'ベッド', romaji: 'beddo', meaning: '床', note: '片假名促音 ッ' },
    { id: 'p_chiketto', cat: 'rule', text: 'チケット', romaji: 'chiketto', meaning: '票/门票', note: '片假名促音 ッ' },
    { id: 'p_watashiwa', cat: 'rule', text: 'わたしは', romaji: 'watashi wa', meaning: '我是/我…', note: '助词 は 读 wa' },
    { id: 'p_ekie', cat: 'rule', text: 'えきへ', romaji: 'eki e', meaning: '去车站', note: '助词 へ 读 e' },
    { id: 'p_mizuo', cat: 'rule', text: 'みずを', romaji: 'mizu o', meaning: '把水/喝水', note: '助词 を 读 o' },
    { id: 'p_tsuzuku', cat: 'rule', text: 'つづく', romaji: 'tsuzuku', meaning: '继续/未完', note: 'づ 通常读 zu' },
    { id: 'p_hanaji', cat: 'rule', text: 'はなぢ', romaji: 'hanaji', meaning: '鼻血', note: 'ぢ 通常读 ji' },

    // ===== 实用短句 (20) =====
    { id: 'p_konnichiwa', cat: 'sent', text: 'こんにちは', romaji: 'konnichiwa', meaning: '你好', note: '末尾 は 读 wa' },
    { id: 'p_konbanwa', cat: 'sent', text: 'こんばんは', romaji: 'konbanwa', meaning: '晚上好', note: '末尾 は 读 wa' },
    { id: 'p_sumimasen', cat: 'sent', text: 'すみません', romaji: 'sumimasen', meaning: '不好意思/打扰了' },
    { id: 'p_onegaishimasu', cat: 'sent', text: 'おねがいします', romaji: 'onegai shimasu', meaning: '拜托了/请' },
    { id: 'p_wakarimashita', cat: 'sent', text: 'わかりました', romaji: 'wakarimashita', meaning: '明白了' },
    { id: 'p_wakarimasen', cat: 'sent', text: 'わかりません', romaji: 'wakarimasen', meaning: '不明白' },
    { id: 'p_daijobudesu', cat: 'sent', text: 'だいじょうぶです', romaji: 'daijōbu desu', meaning: '没关系/可以的' },
    { id: 'p_otsukare', cat: 'sent', text: 'おつかれさま', romaji: 'otsukaresama', meaning: '辛苦了' },
    { id: 'p_itadakimasu', cat: 'sent', text: 'いただきます', romaji: 'itadakimasu', meaning: '我开动了' },
    { id: 'p_gochisosama', cat: 'sent', text: 'ごちそうさま', romaji: 'gochisōsama', meaning: '多谢款待' },
    { id: 'p_mataashita', cat: 'sent', text: 'また あした', romaji: 'mata ashita', meaning: '明天见' },
    { id: 'p_chottomatte', cat: 'sent', text: 'ちょっと まって', romaji: 'chotto matte', meaning: '等一下', note: '双促音 っ' },
    { id: 'p_kiotsukete', cat: 'sent', text: 'きを つけて', romaji: 'ki o tsukete', meaning: '路上小心', note: '助词 を 读 o' },
    { id: 'p_moichido', cat: 'sent', text: 'もう いちど', romaji: 'mō ichido', meaning: '再一次' },
    { id: 'p_ima_nanji', cat: 'sent', text: 'いま なんじですか', romaji: 'ima nanji desu ka', meaning: '现在几点？' },
    { id: 'p_kore_nan', cat: 'sent', text: 'これは なんですか', romaji: 'kore wa nan desu ka', meaning: '这是什么？', note: '助词 は 读 wa' },
    { id: 'p_ii_tenki', cat: 'sent', text: 'いい てんきですね', romaji: 'ii tenki desu ne', meaning: '天气真好啊' },
    { id: 'p_toire_doko', cat: 'sent', text: 'トイレは どこですか', romaji: 'toire wa doko desu ka', meaning: '洗手间在哪？' },
    { id: 'p_yoroshiku', cat: 'sent', text: 'よろしく おねがいします', romaji: 'yoroshiku onegai shimasu', meaning: '请多关照' },
    { id: 'p_nihongo_suki', cat: 'sent', text: 'にほんごが すきです', romaji: 'nihongo ga suki desu', meaning: '我喜欢日语' },
  ];

  const phraseById = {};
  phrases.forEach((p) => {
    phraseById[p.id] = p;
  });

  return {
    entries,
    byId,
    rows,
    confusableMap,
    confusablePresetIds,
    kanaExamples,
    phrases,
    phraseById,
  };
})();
