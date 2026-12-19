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

  return {
    entries,
    byId,
    rows,
    confusableMap,
    confusablePresetIds,
  };
})();
