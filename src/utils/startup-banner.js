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

function pillar(row, top) {
    if (row > 9) return ' '.repeat(15);
    if (row === 9) return '──╯         ╰──';
    if (row === 8) return '  ╭──╨─┴─╨──╮  ';
    if (row > top) return '     ║ │ ║     ';
    if (row === top) return '   ══╤═╧═╤══   ';
    if (row === top - 1) return '       ◇       ';
    return ' '.repeat(15);
}

function startupBanner(port, columns, color) {
    const width = columns || 80;
    const center = line => ' '.repeat(Math.max(0, Math.floor((width - line.length) / 2))) + line;
    const paint = (code, line) => color && line ? `\x1b[${code}m${line}\x1b[0m` : line;
    const gold = line => paint('1;93', line);
    const sky = line => paint('96', line);
    const lines = [''];

    if (width >= 26) {
        const margin = width >= 62 ? 0 : 18;
        // Add matching pairs from the door outwards, reserving one column to avoid wrapping.
        const tops = [4, 2, 1].slice(0, Math.max(0, Math.floor((width - 62) / 30)));
        const indent = ' '.repeat(Math.floor((width - 61) / 2) + margin - 15 * tops.length);
        for (const [row, line] of gate.entries()) {
            const sides = tops.map(top => pillar(row, top));
            const left = sides.slice().reverse().join('');
            const right = sides.join('');
            const middle = line.padEnd(61);
            lines.push(indent + sky(left + middle.slice(margin, 21)) + gold(middle.slice(21, 40))
                + sky((middle.slice(40, 61 - margin) + right).trimEnd()));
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
