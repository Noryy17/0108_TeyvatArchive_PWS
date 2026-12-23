// Each glyph takes one terminal column. Trim the outer pillars on narrow screens.
const gate = `                              ✦
           ·              ╭───◇───╮              ·
   ═╤═══╤═       ✧      ╭─╯  ╱ ╲  ╰─╮      ✧       ═╤═══╤═
    ║ │ ║    ╤═══╤     ╔╧═══╱═✦═╲═══╧╗     ╤═══╤    ║ │ ║
    ║ │ ║    ║ │ ║     ║ │╲   │   ╱│ ║     ║ │ ║    ║ │ ║
    ║ │ ║    ║ │ ║     ║ │ ╲  ◇  ╱ │ ║     ║ │ ║    ║ │ ║
  · ║ │ ║    ║ │ ║     ║ │  ╲╱ ╲╱  │ ║     ║ │ ║    ║ │ ║ ·
    ║ │ ║    ║ │ ║     ║ │   ╲✦╱   │ ║     ║ │ ║    ║ │ ║
  ╭─╨─┴─╨─╮  ║ │ ║     ║ │  ╱ │ ╲  │ ║     ║ │ ║  ╭─╨─┴─╨─╮
──╯       ╰──╨─┴─╨─────╨─┴────┴────┴─╨─────╨─┴─╨──╯       ╰──
                     ╱─────────────────╲
                  ╱───────────────────────╲`.split('\n');

function startupBanner(port, columns, color) {
    const width = Math.min(columns || 80, 81);
    const center = line => ' '.repeat(Math.max(0, Math.floor((width - line.length) / 2))) + line;
    const paint = (code, line) => color && line ? `\x1b[${code}m${line}\x1b[0m` : line;
    const gold = line => paint('1;93', line);
    const sky = line => paint('96', line);
    const lines = [''];

    if (width >= 26) {
        const margin = width >= 62 ? 0 : 18;
        const indent = ' '.repeat(Math.floor((width - 61) / 2) + margin);
        for (const line of gate) {
            lines.push(indent + sky(line.slice(margin, 21)) + gold(line.slice(21, 40))
                + sky(line.slice(40, 61 - margin)));
        }
    }

    lines.push(
        gold(center('✦  TEYVAT ARCHIVE  ✦')),
        center('Welcome, Traveler!'),
        '',
        paint('92', center(width >= 36 ? 'PostgreSQL connected  ·  API online' : 'API online')),
        sky(center(`http://localhost:${port}/api-docs/`)),
        ''
    );
    return lines.join('\n');
}

module.exports = startupBanner;
