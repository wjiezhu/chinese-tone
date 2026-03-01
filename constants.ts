import { Language, Sentence } from './types';

// Helper to generate pitch segments
const generateCurve = (type: 'falling' | 'rising' | 'flat' | 'bouncing' | 'wave', points: number = 100): number[] => {
  const arr = [];
  for (let i = 0; i < points; i++) {
    const t = i / points;
    if (type === 'falling') arr.push(80 - 60 * t);
    else if (type === 'rising') arr.push(30 + 50 * t);
    else if (type === 'flat') arr.push(70);
    else if (type === 'bouncing') arr.push(40 - 20 * Math.sin(t * Math.PI));
    else if (type === 'wave') arr.push(50 + 20 * Math.sin(t * 4 * Math.PI));
  }
  return arr;
};

// Build contour based on length (approx 10 points per char)
const buildContour = (charLength: number) => {
    // Minimum 50 points, usually charLength * 10
    const targetPoints = Math.max(50, charLength * 10);
    const segments = Math.ceil(targetPoints / 100);
    let result: number[] = [];
    const types: ('falling' | 'rising' | 'flat' | 'bouncing' | 'wave')[] = ['flat', 'falling', 'rising', 'bouncing', 'wave'];
    
    for (let i = 0; i < segments; i++) {
        const type = types[Math.floor(Math.random() * types.length)];
        result = result.concat(generateCurve(type, 100));
    }
    // Simple resampling/trimming would happen in mathUtils, here we just return the block
    return result; 
};

// Raw Speeches
const SPEECH_MENG = `尊敬的评委，各位老师、同学：大家好！
我常在想：世界到底有多大？它由数百个国家、数千种文化组成，广阔无垠；但如果我们从太空中俯瞰，地球其实只是一颗蓝色的星球。这样看来，世界更像是一个紧密相连的大家庭。虽然我们来自不同的角落，说着不同的语言，但我们同呼吸、共命运，正如人们常说“天下一家”。
这种“世界大同”的思想，在中国文化中源远流长。两千多年前孔子提出“仁爱”，强调人与人要互相关心；墨子提出“兼爱”，主张不分彼此地对待他人。这些思想告诉我们，爱不仅是个人的情感，也是社会的责任。正如古人所说“四海之内皆兄弟”，人和人本应像家人一样相处。
我也曾亲身感受过这种“家”的温暖。第一次与中国朋友见面时，由于语言不通，我们很难交流。虽然他友善的微笑让我感到温暖，但在那一刻，我也感到了遗憾。我想关心他的家人，想听听他的故事，却只能保持沉默。我意识到，虽然爱和理解可以产生联系，但如果没有语言，这种联系是孤独的、脆弱的。
正是因为这种孤独，我才渴望学习汉语。语言让我走近朋友的心灵，听懂他们的故事，也表达自己的感受。语言让爱不再孤单，而是回应。
也正是在学习语言的过程中，我逐渐学会倾听他人的世界。在那个过程中，我逐渐明白：语言不仅改变了我与他人的关系，也改变了我看待世界的方式。当交流变得可能，陌生便不再令人恐惧，不同也不再意味着隔阂。每一个新词、每一句表达，都是一次靠近。陌生因此减少，理解因此加深，人与人之间的距离，也在悄然缩短。
大家有没有过这样的经历：置身异国他乡，满目陌生，却渴望一句熟悉的语言带来安慰？语言不仅是沟通的工具，它让交流更顺畅；语言更是心灵的桥梁，它让爱走得更远，成为连接世界的纽带。
从汉字中，我们也能看到爱的真谛。繁体字“愛”中间有一颗“心”。这说明，真正的爱需要用心去感受，更需要用心去表达。而语言，就是让这颗“心”跳动在每一个人之间的关键。只有用心交流，世界大家庭才能更加和谐。
那么，我们该如何实现“天下一家”呢？我认为，首先要尊重和理解彼此的文化；其次要跨越语言障碍，让交流可能；最后要用心关怀。朋友们，只要心中有爱，手中有桥，“天下一家”就不再只是遥远的理想，而是我们正在共同创造的现实！
谢谢大家！`;

const SPEECH_LI = `尊敬的各位评委，老师、同学们：大家好！
大家知道，摩洛哥人和家人团聚时，必不可少的是什么吗？没错，就是一杯热腾腾的薄荷茶。当清甜的茶香飘散，整个家瞬间变得温暖亲切。在中国，茶同样是重要的情感纽带。无论是在安静的茶室里，还是在团圆的餐桌旁，那淡淡的茶香，总能让人们的心紧紧相连。摩洛哥与中国的茶，仪式虽然不同，但传递的感情却如出一辙——那就是真诚的分享与交流。
“天下一家”这个词自带温暖。它让我们意识到，虽然我们来自不同国度，说着不同语言，拥有不同背景，但我们都生活在同一个地球村。就像一家人住在同一屋檐下，同呼吸、共命运，这种自然的联系跨越了国界，把我们织成一张命运交织的网。
中国文化中，“天下一家”思想源远流长。儒家主张“和而不同”，认为差异不是隔阂，而是互补；道家强调“天人合一”，提醒我们要与自然和谐。这些智慧让我们学会包容。中国的春节不仅是家庭聚会，更是文化共享。无论身处何地，人们通过美食与问候彼此致意，让世界真的变成了一个大家庭。
我的家乡摩洛哥，同样充满温暖。我们的待客之道举世闻名：无论你来自哪里，摩洛哥人都会为你奉上一杯薄荷茶。从阿拉伯语与阿马齐格语的动人诗歌，到安达卢斯音乐的悠扬旋律，再到库斯库斯的丰盛餐桌，摩洛哥文化一直在向世界诉说：多样性绝不是障碍，而是人类共同的财富。
语言是打开文化大门的钥匙。没学汉语前，我只觉得中国文化很美；学了汉语后，我才读懂“和而不同”背后的智慧。我告诉中国朋友，摩洛哥的库斯库斯也要全家人聚在一起吃，就像你们吃火锅一样，那一刻，大家哈哈大笑。我发现：我们的胃口或许不同，但对“团圆”的热爱是相通的。
正是在这样的交流中，我逐渐意识到，文化的距离并没有想象中那么遥远。一次问候、一顿饭、一杯茶，都是人与人之间最真诚的语言。当我们愿意分享，也愿意倾听，陌生便会慢慢变成熟悉，世界也因此更加亲近。
汉语让我从旁观者变成了大家庭的一员。
它让我明白，中国与摩洛哥虽远隔万里，心却贴得很近。
天下一家，因为我们呼吸着同样的空气，我们共享着美的艺术；
天下一家，更因为我们正在用汉语，搭建起这座通往彼此心里的桥。
谢谢大家！`;

const SPEECH_ANYA = `尊敬的评委，各位老师、同学：大家好！
大家有没有发现，现在的世界正变得越来越“小”？只要打开网络，时空的距离便瞬间消失。这种紧密的纽带，让中国古代的一个智慧理念在今天愈发闪耀，那就是——“天下一家”。
我学习汉语的过程，正是我亲身体验“天下一家”的旅程。起初，这门语言对我而言如同一座大山：复杂的汉字、微妙的四个声调，常常让我不知所措。我曾分不清“妈”与“马”的区别，也曾搞混“上”与“下”的含义。
每当我陷入沮丧，甚至想要放弃时，我的中国老师和朋友总会伸出温暖的手。他们耐心地教我逐字逐句地发音，用风趣的方式拆解汉字。这让我真切地感到自己不再是孤独的跋涉者，因为身边有这么多人的支持，我感到了家一般的温暖。
随着时间推移，我慢慢掌握了发音与书写。我发现，当我能用汉语交流时，自信心大大增强。我和中国朋友分享彼此的故事，通过语言，我更能理解他们的生活。这种共鸣让我感受到“天下一家”的真正含义：我们虽然来自不同地方，但心灵是相通的。
正是在一次次真实的交流中，我意识到，语言不仅是沟通的工具，更是拉近人心的桥梁。当我用汉语说出一句简单的问候，收到的往往是微笑与鼓励。那一刻，我感受到的不只是语言的力量，更是一种被接纳、被理解的温暖。
正是这些看似平凡的瞬间，让我慢慢明白：真正的交流，不在于语言是否完美，而在于是否愿意走近彼此。
在飞速发展的今天，学习汉语也为我带来了更多机会。掌握汉语的人越来越受欢迎，它不仅能帮我在未来工作中获得机遇，更能让我与世界建立联系。无论在旅游、商业还是文化交流中，汉语都是一把打开世界的钥匙。
“天下一家”的理念也体现在我们如何对待社会中的每一个人。我们都是大家庭的一员，在困难时刻齐心协力、互相帮助。这种团结，正是“家”的体现。
未来，我希望能够用汉语连接更多的朋友，讲述更多的故事。我相信“天下一家”的理念在我的生活中会一直延续。通过自己的努力，传递爱与理解，让更多的人走到一起。
“天下一家”告诉我们：文化不同，但内心相通。让我们一起努力，用心理解彼此，创建一个更美好的世界。无论身在何处，让我们共同祝愿大家幸福快乐，让“天下一家”成为现实。谢谢大家！`;

// Helper: Automatic Segmentation
const parseSpeechToSentences = (speaker: string, rawText: string): Sentence[] => {
    // 1. Split by major punctuation and newlines
    // Regex matches: comma, period, colon, question mark, exclamation, semicolon, newline
    const segments = rawText.split(/([，。：？！；\n])/).filter(s => s.trim().length > 0);
    
    const sentences: Sentence[] = [];
    let buffer = "";

    // Reassemble into chunks of approx 8-15 chars or natural pauses
    for (let i = 0; i < segments.length; i++) {
        const part = segments[i];
        
        // If it's punctuation, append to buffer and flush if buffer is long enough
        if (/^[，。：？！；\n]$/.test(part)) {
            buffer += part;
            // Flush condition: buffer has content
            if (buffer.trim().length > 0) {
                 sentences.push(createSentence(speaker, sentences.length, buffer));
                 buffer = "";
            }
        } else {
            // It's text
            if (buffer.length + part.length > 18) {
                // If adding this makes it too long, flush current buffer first (if not empty)
                if (buffer.length > 0) {
                    sentences.push(createSentence(speaker, sentences.length, buffer));
                    buffer = "";
                }
            }
            buffer += part;
        }
    }
    // Flush remaining
    if (buffer.trim().length > 0) {
        sentences.push(createSentence(speaker, sentences.length, buffer));
    }

    return sentences;
};

const createSentence = (speaker: string, index: number, text: string): Sentence => {
    const cleanText = text.replace(/\n/g, '');
    return {
        id: `${speaker}_${index}`,
        speaker: speaker,
        characters: cleanText,
        // NOTE: In a real app, this would use a Pinyin library. 
        // For this prototype, we use a placeholder or the text itself to indicate "Read Aloud".
        pinyin: `[Pinyin Practice]`, 
        translation: {
            [Language.ZH]: cleanText,
            [Language.EN]: 'Translation unavailable in prototype mode.',
            [Language.FR]: 'Traduction non disponible en mode prototype.',
            [Language.AR]: 'الترجمة غير متوفرة في النموذج الأولي.'
        },
        ref_f0_sequence: buildContour(cleanText.length)
    };
};

// Generate Corpus
const corpusMeng = parseSpeechToSentences('Meng Xueer', SPEECH_MENG);
const corpusLi = parseSpeechToSentences('Xiao Li', SPEECH_LI);
const corpusAnya = parseSpeechToSentences('An Ya', SPEECH_ANYA);

// Manual Pinyin Fix for the first sentence of each to show polish
if (corpusMeng.length > 0) corpusMeng[0].pinyin = "Zūnjìng de píngwěi, gèwèi lǎoshī, tóngxué:";
if (corpusLi.length > 0) corpusLi[0].pinyin = "Zūnjìng de gèwèi píngwěi, lǎoshī, tóngxuémen:";
if (corpusAnya.length > 0) corpusAnya[0].pinyin = "Tiānxià yījiā";

export const CORPUS: Sentence[] = [
    ...corpusMeng,
    ...corpusLi,
    ...corpusAnya
];

export const UI_TEXT: Record<Language, Record<string, string>> = {
  [Language.ZH]: {
    title: 'SCD-Tone Vision Pro',
    start: '开始录音',
    stop: '停止录音',
    next: '下一段',
    score: '相似度得分',
    feedback_fr: '注意！句末不要上扬。',
    feedback_en: '避免重音干扰，跟随声调曲线！',
    feedback_ar: '保持声调连贯，不要断裂。',
    good_job: '太棒了！',
    try_again: '再试一次',
    export: '导出科研数据 (CSV)',
    select_speaker: '选择选手'
  },
  [Language.EN]: {
    title: 'SCD-Tone Vision Pro',
    start: 'Start Recording',
    stop: 'Stop Recording',
    next: 'Next Segment',
    score: 'Similarity Score',
    feedback_fr: 'Attention! Do not raise pitch at the end.',
    feedback_en: 'Avoid stress; follow the pitch contour!',
    feedback_ar: 'Keep the tone continuous.',
    good_job: 'Excellent!',
    try_again: 'Try Again',
    export: 'Export Research Data (CSV)',
    select_speaker: 'Select Speaker'
  },
  [Language.FR]: {
    title: 'SCD-Tone Vision Pro',
    start: 'Commencer',
    stop: 'Arrêter',
    next: 'Suivant',
    score: 'Score de Similitude',
    feedback_fr: 'Attention ! Ne montez pas le ton à la fin.',
    feedback_en: 'Évitez l\'accent tonique ; suivez la courbe !',
    feedback_ar: 'Gardez le ton continu.',
    good_job: 'Excellent !',
    try_again: 'Réessayer',
    export: 'Exporter Données (CSV)',
    select_speaker: 'Choisir le Candidat'
  },
  [Language.AR]: {
    title: 'SCD-Tone Vision Pro',
    start: 'بدء التسجيل',
    stop: 'إيقاف التسجيل',
    next: 'التالي',
    score: 'درجة التشابه',
    feedback_fr: 'انتبه! لا ترفع النغمة في النهاية.',
    feedback_en: 'تجنب النبر؛ اتبع منحنى النغمة!',
    feedback_ar: 'حافظ على سلاسة النغمة',
    good_job: 'ممتاز!',
    try_again: 'حاول مرة أخرى',
    export: 'تصدير بيانات البحث (CSV)',
    select_speaker: 'اختر المتحدث'
  }
};