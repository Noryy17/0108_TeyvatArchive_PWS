// Skema OpenAPI 3.0 bersama untuk dokumentasi dan contoh respons.
const ref = name => ({ $ref: '#/components/schemas/' + name });
const object = (properties, required = []) => ({
    type: 'object', properties, ...(required.length ? { required } : {})
});
const array = items => ({ type: 'array', items });
const text = { type: 'string' };
const integer = { type: 'integer' };
const flag = { type: 'boolean' };
const id = { ...integer, minimum: 1, maximum: 2147483647 };
const rarity = { ...integer, minimum: 1, maximum: 5 };
const weapon = { ...text, enum: ['Sword', 'Claymore', 'Polearm', 'Bow', 'Catalyst'] };
const kind = { ...text, enum: ['common', 'elite', 'world_boss', 'weekly_boss'] };
const nullable = schema => ({ ...schema, nullable: true });
const identity = { id, name: text };
const source = { source_id: id, name: text };
const relation = object(identity);
const tokens = {
    accessToken: { ...text, description: 'JWT untuk Authorize.' },
    refreshToken: { ...text, description: 'Token sekali pakai untuk rotasi sesi.' },
    expiresIn: { ...integer, description: 'Sisa masa berlaku access token dalam detik.' }
};
const email = { ...text, format: 'email', maxLength: 255, example: 'traveler@example.com' };
const username = { ...text, minLength: 3, maxLength: 100, example: 'Traveler' };
const password = {
    ...text, format: 'password', writeOnly: true, minLength: 8, maxLength: 72,
    description: 'Minimal 8 karakter, maksimal 72 byte UTF-8.', example: 'GantiSandiIni123'
};
const note = nullable({ ...text, minLength: 1, maxLength: 10000 });
const image_url = nullable({ ...text, format: 'uri', maxLength: 2048, description: 'URL HTTP atau HTTPS.' });
const region_id = nullable(id);
const origin_region_id = nullable(id);
const details = { rarity, description: note, image_url };

// Kolom input dijabarkan terpisah dari ID, timestamp dan relasi hasil baca.
const catalogs = [
    { path: 'characters', tag: 'Karakter', model: 'Character', label: 'karakter',
        fields: { ...details, weapon_type: weapon, region_id: id, element_id: id, is_playable: { ...flag, default: true } },
        required: ['rarity', 'weapon_type', 'region_id', 'element_id'],
        relations: { region: relation, element: relation }, example: { name: 'Contoh karakter', rarity: 5, weapon_type: 'Bow', region_id: 1, element_id: 1 } },
    { path: 'weapons', tag: 'Senjata', model: 'Weapon', label: 'senjata',
        fields: { ...details, weapon_type: weapon, origin_region_id }, required: ['rarity', 'weapon_type'],
        relations: { originRegion: nullable(relation) }, example: { name: 'Contoh senjata', rarity: 4, weapon_type: 'Sword' } },
    { path: 'foods', tag: 'Makanan', model: 'Food', label: 'makanan',
        fields: { ...details, region_id }, required: ['rarity'], relations: { region: nullable(relation) },
        example: { name: 'Contoh makanan', rarity: 3 } },
    { path: 'artifacts', tag: 'Artefak', model: 'Artifact', label: 'artefak',
        fields: { ...details, origin_region_id, two_piece_effect: note, four_piece_effect: note,
            domain_location: nullable({ ...text, minLength: 1, maxLength: 150 }) },
        required: ['rarity'], relations: { originRegion: nullable(relation) },
        example: { name: 'Contoh artefak', rarity: 5 } },
    { path: 'regions', tag: 'Wilayah', model: 'Region', label: 'wilayah',
        fields: { description: note }, example: { name: 'Contoh wilayah' } },
    { path: 'elements', tag: 'Elemen', model: 'Element', label: 'elemen',
        fields: { description: note }, example: { name: 'Contoh elemen' } }
];

const amount = { material_id: id, name: text, quantity: integer };
const total = { mora: integer, materials: array(object(amount)) };
const range = { from: integer, to: integer };
const section = { ...range, ...total, steps: array(object({ level: integer, ...total })) };
const costs = { ...identity, available: flag, skill_set_id: nullable(id) };
const enemy = { ...source, kind, introduced_in: text };
const enemyInfo = { ...enemy, drops_available: flag };
const challenge = { ...source, introduced_in: text, days_of_week: nullable(array(text)),
    recommended_level: integer, unlock_rank: integer };
const domain = { ...source, region_name: text, category: text };
const rewards = object({
    materials: array(object({ material_id: id, name: text, rarity: nullable(rarity), type: text })),
    artifacts: array(object({ artifact_id: id, name: text, rarity }))
});
const schemas = {
    Error: object({ success: { ...flag, example: false }, message: text, fields: array(text) }, ['success', 'message']),
    Pagination: object({ page: id, limit: id, total: integer, totalPages: integer }),
    Register: object({ username, email, password }, ['username', 'email', 'password']),
    Login: object({ email, password }, ['email', 'password']),
    Refresh: object({ refreshToken: { ...text, pattern: '^[a-f0-9]{64}$' } }, ['refreshToken']),
    Profile: object({ id, username, email, role: { ...text, enum: ['user', 'admin'] } }),
    Session: object({ ...tokens, user: ref('Profile') }),
    Tokens: object(tokens),
    ChatQuestion: { ...object({
        message: { ...text, minLength: 1, maxLength: 500 },
        history: { ...array(object({ role: { ...text, enum: ['user', 'assistant'] }, text: { ...text, maxLength: 6000 } }, ['role', 'text'])),
            maxItems: 6, description: 'Boleh dikosongkan. Berisi obrolan sebelumnya supaya chatbot paham pertanyaan lanjutan.' }
    }, ['message']), example: { message: 'Bahan apa saja untuk ascension Xiao?' } },
    ChatAnswer: object({ reply: text, sources: { ...array(text), example: ['/api/characters/109/farming?talent_to=1'] },
        model: { ...text, description: 'Model AI yang menyusun jawaban.' } }),
    Skills: object({ ...identity, skill_sets: array(object({
        source_id: id, element_name: text,
        skills: { type: 'object', additionalProperties: text },
        constellations: { type: 'object', additionalProperties: text }
    })) }),
    Material: object({ ...source, introduced_in: text, type: text, rarity: nullable(rarity), sources: array(text) }),
    Enemy: object(enemyInfo),
    EnemyDetail: object({ ...enemyInfo, drops: nullable(rewards) }),
    Domain: object({ ...domain, challenges: array(object(challenge)) }),
    DomainDetail: object({ ...domain, challenges: array(object({ ...challenge, rewards })) }),
    Costs: object({ ...costs, ascension: object(section), talent: object({ ...section, count: integer }),
        total: nullable(object(total)) }),
    Farming: object({ ...costs, ascension: object(range), talent: object({ ...range, count: integer }),
        total: nullable(object({
            mora: integer,
            materials: array(object({ ...amount, sources: array(text), domains: array(ref('Domain')),
                enemies: array(object({ ...source, kind })) }))
        })) })
};

for (const { model, fields, required = [], relations, example } of catalogs) {
    const name = { ...text, minLength: 1, maxLength: model === 'Element' ? 50 : 100 };
    const input = { name, ...fields };
    const timestamps = { ...text, format: 'date-time' };
    const mapping = fields.rarity ? { source_id: nullable(id) } : {};
    schemas[model] = object({ id, ...mapping, ...input, ...relations, createdAt: timestamps, updatedAt: timestamps });
    schemas[model + 'Input'] = { ...object(input, ['name', ...required]), additionalProperties: false, example };
    schemas[model + 'Patch'] = { ...object(input), minProperties: 1, additionalProperties: false,
        example: { description: 'Deskripsi baru' } };
}

module.exports = { schemas, catalogs, ref, object, array, text, integer, id, rarity, weapon, kind };
