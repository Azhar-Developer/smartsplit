import fs from 'fs';
const files = [
  'src/components/groups/InviteFriendsModal.tsx',
  'src/components/groups/CreateGroupModal.tsx',
];
for (const file of files) {
  let s = fs.readFileSync(file, 'utf8');
  const lines = s.split(/\r?\n/);
  const stack = [];
  for (let i = 0; i < lines.length; i++) {
    const openDiv = lines[i].match(/<div(\s|>)/);
    const closeDiv = lines[i].includes('</div>');
    const openMotion = lines[i].match(/<motion\.motion\.div(\s|>)/);
    const closeMotion = lines[i].match(/<\/motion\.div>/);
    if (openDiv) stack.push('div');
    if (openMotion) stack.push('motion');
    if (closeMotion && stack[stack.length - 1] === 'div') {
      lines[i] = lines[i].replace('</motion.div>', '</div>');
      stack.pop();
    } else if (closeMotion && stack[stack.length - 1] === 'motion') {
      stack.pop();
    } else if (closeDiv && stack[stack.length - 1] === 'div') {
      stack.pop();
    }
  }
  fs.writeFileSync(file, lines.join('\n'));
  console.log('fixed', file);
}
