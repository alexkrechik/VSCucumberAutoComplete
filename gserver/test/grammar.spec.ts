import { readFileSync } from 'fs';
import { resolve } from 'path';

const extensionRoot = resolve(__dirname, '../..');
const manifest = JSON.parse(readFileSync(resolve(extensionRoot, 'package.json'), 'utf8'));
const contribution = manifest.contributes.grammars.find(
  (entry: { language?: string }) => entry.language === 'feature'
);
const grammar = JSON.parse(readFileSync(resolve(extensionRoot, contribution.path), 'utf8'));

// Australian headers from cucumber/gherkin's gherkin-languages.json (en-au).
const australianHeaders = [
  { keyword: 'Pretty much', rule: 'feature_keyword' },
  { keyword: 'First off', rule: 'feature_element_keyword' },
  { keyword: 'Awww, look mate', rule: 'feature_element_keyword' },
  { keyword: "Reckon it's like", rule: 'feature_element_keyword' },
  { keyword: "You'll wanna", rule: 'feature_element_keyword' },
];

describe('contributed Gherkin grammar', () => {
  it('detects an Australian feature on the first line', () => {
    expect('Pretty much: Buying a coffee').toMatch(new RegExp(grammar.firstLineMatch));
  });

  it.each([
    ...australianHeaders,
    { keyword: 'Feature', rule: 'feature_keyword' },
    { keyword: 'Fonctionnalité', rule: 'feature_keyword' },
    { keyword: 'Scenario', rule: 'feature_element_keyword' },
    { keyword: 'Scenario Outline', rule: 'feature_element_keyword' },
    { keyword: 'Examples', rule: 'feature_element_keyword' },
    { keyword: 'Scénario', rule: 'feature_element_keyword' },
  ])('captures the keyword and title for $keyword', ({ keyword, rule }) => {
    const match = new RegExp(grammar.repository[rule].match).exec(`  ${keyword}: Buying a coffee`);

    expect(match?.slice(1)).toEqual([keyword, ' Buying a coffee']);
    expect(grammar.repository[rule].captures['1'].name).toBe(
      rule === 'feature_keyword'
        ? 'keyword.language.gherkin.feature'
        : 'keyword.language.gherkin.feature.scenario'
    );
  });

  it.each(australianHeaders.slice(1))('starts folding at $keyword', ({ keyword }) => {
    const match = new RegExp(grammar.foldingStartMarker).exec(`\t${keyword}: Buying a coffee`);
    expect(match?.[1]).toBe(keyword);
  });

  it.each(australianHeaders)('does not highlight $keyword in non-header text', ({ keyword, rule }) => {
    const pattern = new RegExp(grammar.repository[rule].match);

    expect(`# ${keyword}: A comment`).not.toMatch(pattern);
    expect(`Given ${keyword}: A step`).not.toMatch(pattern);
    expect(`${keyword} without a colon`).not.toMatch(pattern);
    expect(`${keyword} extra: A different phrase`).not.toMatch(pattern);
  });

  it('does not accept the misspelled scenario keyword from the original PR', () => {
    expect('Aww, look mate: Buying a coffee').not.toMatch(
      new RegExp(grammar.repository.feature_element_keyword.match)
    );
  });
});
