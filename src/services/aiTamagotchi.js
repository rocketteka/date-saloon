import { getAI, getGenerativeModel, GoogleAIBackend, Schema } from 'firebase/ai';
import { app, isFirebaseConfigured } from '../lib/firebase';

const VALID_SPECIES = ['cat', 'bunny', 'bear', 'dog', 'fox', 'panda', 'cloud'];
const VALID_ACCESSORIES = ['none', 'crown', 'beret', 'bow', 'glasses', 'scarf', 'halo', 'headphones'];

const COLOR_MAP = [
  { kw: ['бел', 'снеж', 'молоч', 'крем'], body: '#FFF8FA', accent: '#FFD2E0' },
  { kw: ['розов', 'малинов', 'клубнич', 'пудр'], body: '#FFD1E3', accent: '#F48FB1' },
  { kw: ['рыж', 'оранж', 'персик', 'лис'], body: '#FFCBA4', accent: '#F28B50' },
  { kw: ['голуб', 'син', 'неб'], body: '#CFE8FF', accent: '#7AB8F5' },
  { kw: ['фиолет', 'лаванд', 'сирен'], body: '#E5D4FF', accent: '#B388FF' },
  { kw: ['мят', 'зелен', 'фисташ'], body: '#CFF5E7', accent: '#6BD4B1' },
  { kw: ['желт', 'жёлт', 'золот', 'солн'], body: '#FFF0B8', accent: '#F5C242' },
  { kw: ['коричн', 'шоколад', 'какао', 'бурый'], body: '#DFC1A7', accent: '#A87C5B' },
  { kw: ['черн', 'чёрн', 'темн', 'тёмн'], body: '#4A3F47', accent: '#F48FB1' },
  { kw: ['сер', 'дымч'], body: '#E2DFE6', accent: '#B8AEBF' },
];

function parsePromptLocally(promptText) {
  const lower = (promptText || '').toLowerCase();

  let species = 'cat';
  if (/(крол|зай|bunny|rabbit)/.test(lower)) species = 'bunny';
  else if (/(миш|медвед|bear)/.test(lower)) species = 'bear';
  else if (/(собак|корги|пёс|пес|щен|dog|corgi)/.test(lower)) species = 'dog';
  else if (/(лис|fox)/.test(lower)) species = 'fox';
  else if (/(панд|panda)/.test(lower)) species = 'panda';
  else if (/(облак|туч|звезд|cloud)/.test(lower)) species = 'cloud';

  let bodyColor = species === 'fox' ? '#FFCBA4' : species === 'bear' ? '#E5C6AC' : '#FFF6F9';
  let accentColor = species === 'fox' ? '#E87A48' : '#F48FB1';
  const colorMatch = COLOR_MAP.find((c) => c.kw.some((k) => lower.includes(k)));
  if (colorMatch) {
    bodyColor = colorMatch.body;
    accentColor = colorMatch.accent;
  }

  let accessory = 'none';
  if (/(корон|принц|crown)/.test(lower)) accessory = 'crown';
  else if (/(берет|шляп|шапк|beret|hat)/.test(lower)) accessory = 'beret';
  else if (/(бант|лент|bow)/.test(lower)) accessory = 'bow';
  else if (/(очк|glass)/.test(lower)) accessory = 'glasses';
  else if (/(шарф|scarf)/.test(lower)) accessory = 'scarf';
  else if (/(нимб|ангел|halo)/.test(lower)) accessory = 'halo';
  else if (/(наушник|музык|headphone)/.test(lower)) accessory = 'headphones';

  const defaultNames = {
    cat: 'Моти',
    bunny: 'Пушик',
    bear: 'Тедди',
    dog: 'Коржик',
    fox: 'Фокси',
    panda: 'Бамбу',
    cloud: 'Зефирка',
  };

  return {
    species,
    name: defaultNames[species],
    bodyColor,
    accentColor,
    accessory,
    prompt: promptText.trim(),
    vibe: 'Создан по твоему промпту ✨',
    source: 'smart',
  };
}

const PET_SCHEMA = Schema.object({
  properties: {
    species: Schema.enumString({ enum: VALID_SPECIES }),
    name: Schema.string({ description: 'Милое короткое имя питомца на русском (1 слово).' }),
    bodyColor: Schema.string({ description: 'HEX-цвет тела, например #FFD1E3.' }),
    accentColor: Schema.string({ description: 'HEX-цвет акцентов (щёчки/ушки), например #E85A87.' }),
    accessory: Schema.enumString({ enum: VALID_ACCESSORIES }),
    vibe: Schema.string({ description: 'Короткое милое описание характера (3–5 слов на русском).' }),
  },
});

export async function generateTamagotchiFromPrompt(promptText) {
  const clean = (promptText || '').trim();
  if (!clean) return null;

  if (isFirebaseConfigured && app) {
    const ai = getAI(app, { backend: new GoogleAIBackend() });
    const prompt = `Создай милого персонажа-тамагочи для влюблённой пары по описанию пользователя: "${clean}".
Выбери наиболее подходящий вид (species: ${VALID_SPECIES.join(', ')}), пастельные/уютные HEX-цвета (bodyColor, accentColor), аксессуар (accessory: ${VALID_ACCESSORIES.join(', ')}), короткое имя и вайб на русском.`;

    for (const modelName of ['gemini-2.5-flash', 'gemini-2.0-flash']) {
      try {
        const model = getGenerativeModel(ai, {
          model: modelName,
          generationConfig: {
            temperature: 0.85,
            maxOutputTokens: 2048,
            responseMimeType: 'application/json',
            responseSchema: PET_SCHEMA,
          },
        });

        const res = await model.generateContent(prompt);
        const rawText = res?.response?.text?.() || '';
        const jsonMatch = rawText.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          const parsed = JSON.parse(jsonMatch[0]);
          const isHex = (v) => typeof v === 'string' && /^#[0-9A-Fa-f]{6}$/.test(v.trim());
          return {
            species: VALID_SPECIES.includes(parsed.species) ? parsed.species : 'cat',
            name: String(parsed.name || 'Моти').slice(0, 24),
            bodyColor: isHex(parsed.bodyColor) ? parsed.bodyColor : '#FFF6F9',
            accentColor: isHex(parsed.accentColor) ? parsed.accentColor : '#F48FB1',
            accessory: VALID_ACCESSORIES.includes(parsed.accessory) ? parsed.accessory : 'none',
            prompt: clean,
            vibe: String(parsed.vibe || 'Твой личный тамагочи').slice(0, 80),
            source: 'gemini',
          };
        }
      } catch (err) {
        console.warn(`Gemini (${modelName}) tamagotchi generation failed:`, err);
      }
    }
  }

  return parsePromptLocally(clean);
}
