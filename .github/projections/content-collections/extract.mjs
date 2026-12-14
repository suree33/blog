import { readFileSync } from 'node:fs';
import { request, result } from '@githubnext/projections-sdk/extractor';

if (!request.files().includes('src/content.config.ts')) {
  result({
    entities: {},
    relationships: [],
    missingInputs: ['src/content.config.ts'],
  });
} else {
  const source = readFileSync(request.root + '/src/content.config.ts', 'utf8');
  const loader = source.match(/loader:\s*(\w+)\(/)?.[1] ?? '';
  const patterns = [...source.matchAll(/'((?:src|tests)\/[^']+\.md)'/g)].map(
    (match) => match[1],
  );
  const collection = 'collection:posts';
  const entities = {
    [collection]: {
      kind: 'collection',
      label: 'posts',
      data: { loader },
      evidence: [{ kind: 'file', source: 'src/content.config.ts' }],
    },
  };
  const relationships = [];
  for (const pattern of patterns) {
    const patternId = `pattern:${pattern}`;
    entities[patternId] = {
      kind: 'content-pattern',
      label: pattern,
      evidence: [{ kind: 'file', source: 'src/content.config.ts' }],
    };
    relationships.push({
      id: `contains:${collection}->${patternId}`,
      kind: 'contains',
      from: collection,
      to: patternId,
    });
  }
  result({ entities, relationships });
}
