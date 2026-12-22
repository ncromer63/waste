import fs from 'node:fs';
const f = 'backend/tests/output-contract.test.ts';
let s = fs.readFileSync(f, 'utf8');
s = s.replace("    expect(JSON.stringify(errorSpy.mock.calls, Object.getOwnPropertyNames)).not.toContain('gizli-deger-123');",
`    const logged = errorSpy.mock.calls
      .flat()
      .map((arg) => (arg instanceof Error ? \`\${arg.message} \${arg.stack ?? ''}\` : String(arg)))
      .join(' ');
    expect(logged).toContain('output contract violated');
    expect(logged).not.toContain('gizli-deger-123');`);
fs.writeFileSync(f, s);
