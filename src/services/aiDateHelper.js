import { getAI, getGenerativeModel, GoogleAIBackend, Schema } from 'firebase/ai';
import { app, isFirebaseConfigured } from '../lib/firebase';

const LOCAL_PRESETS = [
  {
    keywords: ['грузин', 'хинкал', 'хачапур', 'тбилис'],
    result: {
      subtitle: 'Ароматные хинкали, горячий хачапури и тёплые грузинские тосты',
      category: 'food',
      budget: 2,
      setting: 'out',
      duration: 'Вечер',
      description:
        'Уютный ужин с грузинским гостеприимством: заказываем хинкали, хачапури по-аджарски и бокал саперави, делимся блюдами и не спеша болтаем.',
      secretTouch:
        'Сказать первый тост за ваше следующее совместное путешествие и выбрать столик в тихом углу.',
    },
  },
  {
    keywords: ['суши', 'ролл', 'япон', 'рамен', 'том ям', 'ази'],
    result: {
      subtitle: 'Нежные роллы, согревающий рамен и уютный вечер в азиатском стиле',
      category: 'food',
      budget: 2,
      setting: 'out',
      duration: '2 ч',
      description:
        'Заказываем большой сет любимых роллов, пробуем новые соусы и наслаждаемся спокойной атмосферой без спешки.',
      secretTouch:
        'Взять на двоих моти или матча-десерт и загадать желание, разламывая палочки.',
    },
  },
  {
    keywords: ['итал', 'паст', 'пицц', 'тирамису', 'вино'],
    result: {
      subtitle: 'Свежая паста, хрустящая пицца из печи и бокал вина при свечах',
      category: 'food',
      budget: 2,
      setting: 'out',
      duration: 'Вечер',
      description:
        'Маленькая Италия на один вечер: тёплый свет, аромат базилика, любимая паста и долгий разговор за десертом.',
      secretTouch:
        'Заказать один тирамису и две ложки — классика романтичного вечера.',
    },
  },
  {
    keywords: ['мальдив', 'море', 'океан', 'пляж', 'остров', 'отпуск', 'полет', 'путешеств'],
    result: {
      subtitle: 'Бирюзовая вода, тёплый песок и закат только для двоих',
      category: 'romantic',
      budget: 3,
      setting: 'out',
      duration: 'Отпуск',
      description:
        'Мечтаем по-крупному: шум волн, солёный ветер, плавание в прозрачной воде и неспешные вечера под звёздным небом.',
      secretTouch:
        'Сделать совместное фото на закате и сохранить билеты на память в вашу коллекцию.',
    },
  },
  {
    keywords: ['коньк', 'каток', 'лёд', 'лед', 'хоккей', 'фигур'],
    result: {
      subtitle: 'Искры льда, тёплые руки и горячий какао после круга',
      category: 'adventure',
      budget: 2,
      setting: 'out',
      duration: '2 ч',
      description:
        'Катаемся под вечерними огнями, держимся за руки на поворотах и устраиваем небольшой перерыв у бортика с горячим чаем.',
      secretTouch:
        'Захватить запасные тёплые носки, варежки и после льда согреться имбирным рафом.',
    },
  },
  {
    keywords: ['кино', 'фильм', 'театр', 'спектакль', 'концерт', 'стендап'],
    result: {
      subtitle: 'Билеты в последний ряд, обсуждение после титров и ночной променад',
      category: 'art',
      budget: 2,
      setting: 'out',
      duration: '2.5–3 ч',
      description:
        'Выбираем камерный зал или вечерний показ, отключаем телефоны и полностью погружаемся в историю, а потом делимся впечатлениями за ужином.',
      secretTouch:
        'Заранее заказать места и взять небольшой сюрприз — любимый десерт или записку в карман.',
    },
  },
  {
    keywords: ['кофе', 'кафе', 'завтрак', 'бранч', 'пекар', 'десерт', 'морожен'],
    result: {
      subtitle: 'Аромат свежего эспрессо, хрустящая выпечка и неспешный разговор',
      category: 'food',
      budget: 1,
      setting: 'out',
      duration: '1.5–2 ч',
      description:
        'Находим уютное место с мягким светом у окна, заказываем разные позиции, чтобы делиться, и просто наслаждаемся моментом без спешки.',
      secretTouch:
        'Выбрать столик у окна и принести одну маленькую открытку без повода.',
    },
  },
  {
    keywords: ['ужин', 'ресторан', 'суши', 'ролл', 'пицц', 'стейк', 'паста', 'бар'],
    result: {
      subtitle: 'Приглушённый свет, любимые блюда в стол и долгие тосты',
      category: 'food',
      budget: 3,
      setting: 'out',
      duration: 'Вечер',
      description:
        'Красивый вечер, когда можно нарядиться чуть эффектнее обычного, попробовать новые вкусы и никуда не торопиться.',
      secretTouch:
        'Забронировать самый укромный столик и договориться убрать телефоны на весь ужин.',
    },
  },
  {
    keywords: ['парк', 'прогул', 'закат', 'пикник', 'набереж', 'озер', 'велосипед', 'самокат'],
    result: {
      subtitle: 'Золотой час, лёгкий ветер и маршрут без чёткого плана',
      category: 'romantic',
      budget: 1,
      setting: 'out',
      duration: '2–3 ч',
      description:
        'Идём туда, где много воздуха и красивого света, делаем пару тёплых снимков на память и просто гуляем рука об руку.',
      secretTouch:
        'Собрать небольшой плейлист для дороги и взять с собой плед на случай прохлады.',
    },
  },
  {
    keywords: ['гор', 'природ', 'поход', 'водопад', 'лес', 'загород', 'пикник'],
    result: {
      subtitle: 'Чистый воздух, панорамные виды и термос с чаем на вершине',
      category: 'adventure',
      budget: 2,
      setting: 'out',
      duration: 'Полдня',
      description:
        'Выбираемся подальше от городской суеты, дышим свежим воздухом и ловим ощущение маленького совместного путешествия.',
      secretTouch:
        'Взять термос с ароматным чаем, сэндвичи и сделать общее фото на самой красивой точке.',
    },
  },
  {
    keywords: ['боулинг', 'бильярд', 'картинг', 'квадро', 'тир', 'квест', 'теннис', 'батут'],
    result: {
      subtitle: 'Лёгкий азарт, смех и честная игра на доброе желание',
      category: 'adventure',
      budget: 2,
      setting: 'out',
      duration: '2 ч',
      description:
        'Соревнуемся с улыбкой, поддерживаем друг друга и превращаем обычный вечер в динамичное приключение.',
      secretTouch:
        'Перед стартом загадать шуточный приз победителю — например, массаж или выбор следующего свидания.',
    },
  },
  {
    keywords: ['спа', 'массаж', 'баня', 'хаммам', 'сауна', 'релакс', 'ванн'],
    result: {
      subtitle: 'Тёплая тишина, ароматы эфирных масел и полное восстановление',
      category: 'romantic',
      budget: 3,
      setting: 'out',
      duration: '2–3 ч',
      description:
        'Отключаемся от всех дел и дедлайнов, чтобы вдвоём перезагрузиться в спокойной и заботливой атмосфере.',
      secretTouch:
        'После процедур никуда не спешить и сразу заказать тёплый травяной чай или лёгкий ужин.',
    },
  },
  {
    keywords: ['дом', 'настол', 'готов', 'пижам', 'свеч', 'рисован', 'лепк', 'глина', 'мастер'],
    result: {
      subtitle: 'Тёплый свет гирлянд, смех и время, которое принадлежит только вам',
      category: 'home',
      budget: 1,
      setting: 'in',
      duration: '2 ч',
      description:
        'Устраиваем уютное пространство без лишнего шума, включаем любимый фоновый плейлист и полностью фокусируемся друг на друге.',
      secretTouch:
        'Зажечь ароматическую свечу и заранее подготовить маленькие вкусности к чаю.',
    },
  },
];

function buildLocalRecommendation(title, city) {
  const cleanTitle = title.trim();
  const lower = cleanTitle.toLowerCase();
  const matched = LOCAL_PRESETS.find((preset) =>
    preset.keywords.some((kw) => lower.includes(kw))
  );

  if (matched) {
    return {
      ...matched.result,
      source: 'smart',
    };
  }

  const citySuffix = city ? ` в ритме города ${city}` : '';
  const subtitleVariants = [
    `«${cleanTitle}» — особенный повод провести время вдвоём${citySuffix}`,
    `Тёплая атмосфера и новые эмоции: ${cleanTitle.toLowerCase()}`,
    `Вечер, который запомнится надолго — ${cleanTitle.toLowerCase()}`,
  ];
  const touchVariants = [
    'Добавить неожиданную мелочь: маленькую записку, любимый напиток с собой или общий трек по дороге.',
    'Сделать пару живых фото на плёнку или телефон и убрать уведомления на всё время встречи.',
    'Придумать маленький секретный ритуал именно для этого свидания.',
  ];
  const idx = Math.floor(Math.random() * subtitleVariants.length);

  return {
    subtitle: subtitleVariants[idx],
    category: 'romantic',
    budget: 2,
    setting: 'out',
    duration: '2 ч',
    description: `Красивый и неспешный формат для идеи «${cleanTitle}»: минимум суеты, максимум внимания друг к другу и тёплая атмосфера.`,
    secretTouch: touchVariants[idx],
    source: 'smart',
  };
}

const DATE_SCHEMA = Schema.object({
  properties: {
    subtitle: Schema.string({
      description: 'Короткий романтичный или атмосферный слоган (до 80 символов) на русском.',
    }),
    category: Schema.enumString({
      enum: ['romantic', 'food', 'art', 'adventure', 'home'],
    }),
    budget: Schema.integer({
      description: '1 = Лёгкий/недорого, 2 = Средний, 3 = Особый повод',
    }),
    setting: Schema.enumString({
      enum: ['out', 'in'],
    }),
    duration: Schema.string({
      description: 'Например: 1.5–2 ч, 2 ч, Вечер, Полдня',
    }),
    description: Schema.string({
      description: 'Тёплое живое описание свидания (2 предложения) на русском.',
    }),
    secretTouch: Schema.string({
      description: 'Практичный маленький штрих, который сделает свидание запоминающимся, на русском.',
    }),
  },
});

export async function suggestDateDetailsWithAI(title, city = '') {
  const cleanTitle = (title || '').trim();
  if (!cleanTitle) return null;

  if (isFirebaseConfigured && app) {
    const ai = getAI(app, { backend: new GoogleAIBackend() });
    const cityHint = city ? ` Город пары: ${city}.` : '';
    const prompt = `Ты — заботливый и стильный ассистент по свиданиям для пары в приложении Asyla.${cityHint}
Пользователь ввёл название идеи свидания: "${cleanTitle}".
Заполни остальные поля карточки естественно, тепло и на хорошем русском языке (без банальных штампов).
Верни ТОЛЬКО валидный JSON-объект со следующими ключами:
- subtitle: короткий романтичный или атмосферный слоган (до 80 символов)
- category: одно из "romantic", "food", "art", "adventure", "home"
- budget: число 1 (лёгкий), 2 (средний) или 3 (особый повод)
- setting: "out" (куда-то пойти) или "in" (дома)
- duration: строка, например "2 ч", "Вечер", "Полдня", "Отпуск"
- description: тёплое живое описание именно для "${cleanTitle}" (2 предложения)
- secretTouch: практичный маленький штрих именно для "${cleanTitle}"`;

    for (const modelName of ['gemini-2.5-flash', 'gemini-2.0-flash']) {
      try {
        const model = getGenerativeModel(ai, {
          model: modelName,
          generationConfig: {
            temperature: 0.85,
            maxOutputTokens: 2048,
            responseMimeType: 'application/json',
            responseSchema: DATE_SCHEMA,
          },
        });

        const response = await model.generateContent(prompt);
        const rawText = response?.response?.text?.() || '';
        const jsonMatch = rawText.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          const parsed = JSON.parse(jsonMatch[0]);
          const validCategories = ['romantic', 'food', 'art', 'adventure', 'home'];
          const budgetNum = [1, 2, 3].includes(Number(parsed.budget))
            ? Number(parsed.budget)
            : 2;
          return {
            subtitle: String(parsed.subtitle || '').slice(0, 180),
            category: validCategories.includes(parsed.category) ? parsed.category : 'romantic',
            budget: budgetNum,
            setting: parsed.setting === 'in' ? 'in' : 'out',
            duration: String(parsed.duration || '2 ч').slice(0, 32),
            description: String(parsed.description || '').slice(0, 800),
            secretTouch: String(parsed.secretTouch || '').slice(0, 400),
            source: 'gemini',
          };
        }
      } catch (err) {
        console.warn(`Gemini (${modelName}) date autofill failed:`, err);
      }
    }
  }

  return buildLocalRecommendation(cleanTitle, city);
}
