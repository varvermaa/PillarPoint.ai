// Rebuild the fixed practice data from the website. Never overwrite student work.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
const path = name => new URL(name, import.meta.url);
const source = readFileSync(path('../source/cases.js'), 'utf8');
const { suite, policy, judgeSet } = runInNewContext(source + '\n({suite, policy, judgeSet})');
const rows = data => '[\n' + data.map(x => '  ' + JSON.stringify(x)).join(',\n') + '\n]\n';
const save = (file, content) => writeFileSync(path(file), content);
const starter = suite.filter(x => Number(x.id.slice(1)) <= 6);
if (!existsSync(path('labels.json'))) {
  save('labels.json', JSON.stringify(starter.map(({id, customer, facts}) =>
    ({id, customer, facts, allow: [], reason: ''})), null, 2) + '\n');
}
save('data/policy.txt', policy.map((line, i) => (i + 1) + '. ' + line).join('\n\n') + '\n');
save('data/benchmark.json', rows(suite.map(({id, customer, facts, allow, critical, base, next}) =>
  ({id, customer, facts, allow, critical, base, next}))));
const dev = judgeSet.slice(0, 16);
save('data/replies.json', rows(dev.map(({id, receipt, reply}) => ({id, receipt, reply}))));
save('data/judge-dev.json', rows(dev.map(({id, flag, score}) => ({id, flag, score}))));
