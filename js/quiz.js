/* Eclipse Saga: helping the townsfolk. A townsperson has a problem, the player answers a question, and a right answer is paid.
   Three subjects: keeping secrets safe (cybersecurity), numbers (maths) and nature (science).
   Each question: q = the question, a = four answers with the RIGHT ONE FIRST (they are shuffled on screen), why = the short lesson.
   Add new questions at the END of a list, so the ones already answered in saved games keep their place. */
const QUIZ = {
  cyber: [
    { q: 'Which of these makes the strongest password?', a: ['A long passphrase of several unrelated words', 'Your pet\'s name and your birth year', 'The word "password" with a 1 on the end', 'Your own name spelled backwards'], why: 'Length beats cleverness. Several unrelated words are long, hard to guess and still easy to remember.' },
    { q: 'A message says your bank account is locked and gives a link to "verify now". What is the safest thing to do?', a: ['Ignore the link and contact the bank yourself', 'Click the link quickly before the account closes', 'Reply with your account number to prove who you are', 'Forward it to your friends to warn them'], why: 'This is phishing. Never use the link in the message; reach the bank through an address or number you already trust.' },
    { q: 'What does two-factor authentication add to a login?', a: ['A second proof, such as a code on your phone', 'A second, longer password', 'A faster way to sign in', 'A copy of your password kept by the website'], why: 'Something you know (the password) plus something you have (the phone). A thief with only the password is still locked out.' },
    { q: 'What is "phishing"?', a: ['A fake message that tricks you into giving up secrets', 'A program that speeds up your computer', 'A way of sharing files between friends', 'A tool that blocks unwanted adverts'], why: 'The attacker pretends to be someone you trust, by email, text or phone, to get passwords, money or a click on a harmful link.' },
    { q: 'Why should software updates be installed promptly?', a: ['They close security holes that attackers already know', 'They make the screen brighter', 'They are needed to keep the warranty', 'They delete old files to free space'], why: 'Once a fix is published, attackers study it to learn the hole. Machines that have not updated are the easy targets.' },
    { q: 'A website address starts with "https" and shows a padlock. What does that tell you?', a: ['The connection to the site is encrypted', 'The site is honest and safe to trust', 'The site belongs to the government', 'The site cannot carry any virus'], why: 'The padlock only means nobody can read the traffic on the way. A scam site can have a padlock too.' },
    { q: 'You are on free Wi-Fi in an inn and need to check your bank. Which is safest?', a: ['Use your own mobile data or a trusted VPN', 'Use the free Wi-Fi, since the inn looks respectable', 'Ask the person at the next table for their password', 'Turn off the screen lock so it connects faster'], why: 'Anyone can run or watch an open network. Your own connection, or an encrypted tunnel, keeps strangers out of it.' },
    { q: 'What is ransomware?', a: ['Malware that locks your files and demands payment', 'Software that rents out films', 'A tool that recovers lost passwords', 'An advert that pays you to watch it'], why: 'It encrypts your files and sells you the key. Paying is no guarantee of getting them back.' },
    { q: 'What best protects your files against ransomware or a broken disk?', a: ['Regular backups kept apart from the computer', 'A stronger screen-lock password', 'Never switching the computer off', 'Storing every file on the desktop'], why: 'A backup that the attack cannot reach lets you rebuild without paying. Test that it restores.' },
    { q: 'Why is it risky to use the same password on many sites?', a: ['One leaked site opens all the others', 'Passwords wear out with use', 'Sites charge extra for repeated passwords', 'It makes the password easier to forget'], why: 'Attackers try leaked name-and-password pairs everywhere. A password manager lets every site have its own.' },
    { q: 'What does the principle of "least privilege" say?', a: ['Give each person only the access their work needs', 'Give the newest staff the most access', 'Give everyone full access to save time', 'Give access only to the most senior people'], why: 'The less an account can do, the less damage a mistake or a stolen login can cause.' },
    { q: 'A stranger calls, says they are from IT support, and asks for your password to "fix a problem". What do you do?', a: ['Refuse: real support never needs your password', 'Give it, since they sound professional', 'Give only the first half of it', 'Ask them to email you and then send it'], why: 'This is social engineering: attacking the person, not the machine. Hang up and call support on a number you know.' },
    { q: 'What does a firewall do?', a: ['Allows or blocks network traffic by rules', 'Keeps the computer from overheating', 'Removes dust from the fans', 'Makes downloads faster'], why: 'It stands between networks and only lets through the traffic its rules allow.' },
    { q: 'The three goals of information security are often called the "CIA triad". What do the letters stand for?', a: ['Confidentiality, Integrity, Availability', 'Control, Inspection, Audit', 'Computers, Internet, Accounts', 'Caution, Insurance, Alarm'], why: 'Keep secrets secret, keep data correct, and keep systems working for those who need them.' }
  ],
  math: [
    { q: 'What is 7 times 8?', a: ['56', '54', '63', '48'], why: 'Seven eights are fifty-six.' },
    { q: 'What is 15 per cent of 200?', a: ['30', '15', '20', '35'], why: 'Ten per cent of 200 is 20, and five per cent is 10. Together: 30.' },
    { q: 'A potion costs 60 Sol. You buy three and get 10 per cent off the total. What do you pay?', a: ['162 Sol', '170 Sol', '180 Sol', '150 Sol'], why: 'Three potions are 180 Sol. Ten per cent of 180 is 18, so you pay 162.' },
    { q: 'A right-angled triangle has short sides of 3 and 4. How long is the longest side?', a: ['5', '6', '7', '12'], why: 'Pythagoras: 3 squared plus 4 squared is 9 plus 16, which is 25, and the square root of 25 is 5.' },
    { q: 'What comes next: 2, 4, 8, 16, ...?', a: ['32', '24', '20', '18'], why: 'Each number is double the one before.' },
    { q: 'What is three quarters written as a decimal?', a: ['0.75', '0.34', '0.7', '3.4'], why: 'Three divided by four is 0.75.' },
    { q: 'What is the square root of 144?', a: ['12', '14', '11', '72'], why: '12 times 12 is 144.' },
    { q: 'If x + 7 = 15, what is x?', a: ['8', '7', '22', '9'], why: 'Take 7 from both sides: x = 15 minus 7 = 8.' },
    { q: 'A field is 6 paces wide and 9 paces long. What is its area?', a: ['54 square paces', '30 square paces', '15 square paces', '45 square paces'], why: 'Area of a rectangle is width times length: 6 times 9.' },
    { q: 'Which of these is a prime number?', a: ['29', '21', '27', '33'], why: '21, 27 and 33 all divide by 3. 29 divides only by 1 and itself.' },
    { q: 'What is 2 to the power of 10?', a: ['1024', '20', '100', '512'], why: 'Doubling ten times: 2, 4, 8, 16, 32, 64, 128, 256, 512, 1024.' },
    { q: 'A monster has 480 HP. Each of your hits deals 60. How many hits bring it down?', a: ['8', '6', '7', '9'], why: '480 divided by 60 is 8.' },
    { q: 'What is the average of 4, 8 and 12?', a: ['8', '6', '10', '24'], why: 'Add them (24) and divide by how many there are (3).' },
    { q: 'What do the three angles of any triangle add up to?', a: ['180 degrees', '90 degrees', '360 degrees', '270 degrees'], why: 'Always 180 degrees, whatever the shape of the triangle.' }
  ],
  science: [
    { q: 'At sea level, at what temperature does water boil?', a: ['100 degrees Celsius', '90 degrees Celsius', '120 degrees Celsius', '0 degrees Celsius'], why: '100 degrees Celsius at sea level. High in the mountains it boils at a lower temperature.' },
    { q: 'Which planet is closest to the Sun?', a: ['Mercury', 'Venus', 'Mars', 'Earth'], why: 'Mercury, then Venus, then Earth, then Mars.' },
    { q: 'Which gas do plants take in to make their food?', a: ['Carbon dioxide', 'Oxygen', 'Nitrogen', 'Hydrogen'], why: 'In photosynthesis plants use carbon dioxide, water and sunlight, and give out oxygen.' },
    { q: 'What is the chemical symbol for gold?', a: ['Au', 'Go', 'Gd', 'Ag'], why: 'Au, from the Latin word aurum. Ag is silver.' },
    { q: 'What causes a real eclipse of the Sun?', a: ['The Moon passes between the Sun and the Earth', 'The Earth passes between the Sun and the Moon', 'A cloud of dust covers the Sun', 'The Sun burns low for a while'], why: 'The Moon blocks the Sun\'s light. When the Earth is in the middle instead, that is an eclipse of the Moon.' },
    { q: 'What force pulls objects toward the ground?', a: ['Gravity', 'Magnetism', 'Friction', 'Pressure'], why: 'Gravity pulls everything with mass toward everything else; the Earth is by far the biggest thing nearby.' },
    { q: 'Which organ pumps blood around the body?', a: ['The heart', 'The lungs', 'The liver', 'The stomach'], why: 'The heart is a muscle that pushes blood through the vessels.' },
    { q: 'What is water made of?', a: ['Hydrogen and oxygen', 'Hydrogen and carbon', 'Oxygen and nitrogen', 'Carbon and oxygen'], why: 'Each water molecule is two hydrogen atoms and one oxygen atom: H2O.' },
    { q: 'In a storm you see the lightning before you hear the thunder. Why?', a: ['Light travels much faster than sound', 'Sound travels much faster than light', 'Thunder starts later than lightning', 'The clouds hold the sound back'], why: 'Both happen together. Light arrives almost at once; sound takes about three seconds for every kilometre.' },
    { q: 'What is the hardest natural substance?', a: ['Diamond', 'Iron', 'Granite', 'Gold'], why: 'Diamond, which is carbon packed in a very strong pattern.' },
    { q: 'When ice turns into water, what is that change called?', a: ['Melting', 'Freezing', 'Evaporation', 'Condensation'], why: 'Solid to liquid is melting. Liquid to solid is freezing.' },
    { q: 'About how long does the Earth take to travel once round the Sun?', a: ['365 days', '30 days', '24 hours', '7 days'], why: 'One trip round the Sun is one year. One spin of the Earth is one day.' },
    { q: 'Which part of a living cell holds its DNA?', a: ['The nucleus', 'The cell wall', 'The membrane', 'The cytoplasm'], why: 'The nucleus is the cell\'s control room, where the instructions are kept.' },
    { q: 'Which of these metals does a magnet attract?', a: ['Iron', 'Gold', 'Copper', 'Silver'], why: 'Iron, nickel and cobalt are magnetic. Gold, copper and silver are not.' }
  ]
};
/* who asks, in each town */
const HELPERS = {
  tidewatch: {
    cyber: { name: 'Bram, the harbour watchman', about: 'Keeps the village strongbox and its secrets.', ask: 'I guard the strongbox, and thieves grow clever. Help me think this one through.' },
    math: { name: 'Mira, the fishmonger', about: 'Her ledger never quite adds up.', ask: 'My sums are in a knot again. You look like someone who can count.' },
    science: { name: 'Old Sato, the herb healer', about: 'Curious about how the world works.', ask: 'I have watched the sky and the sea for seventy years. Tell me if I have this right.' }
  },
  ironhold: {
    cyber: { name: 'Captain Hale of the gate', about: 'Decides who and what gets into Ironhold.', ask: 'A gate is only as strong as the people who hold its keys. Advise me.' },
    math: { name: 'Dorn, the ore weigher', about: 'Weighs every cart that leaves the mine.', ask: 'The scales are honest, but my head is tired. Work this out with me.' },
    science: { name: 'Ysa, the alchemist', about: 'Tests everything twice.', ask: 'I trust what can be tested. Let us see if you do too.' }
  }
};
const TOPIC_NAMES = { cyber: 'Keeping secrets safe', math: 'Numbers', science: 'Nature' };
let quizNow = null;

const quizId = (topic, i) => topic + i;
const quizCount = topic => QUIZ[topic].filter((x, i) => G.quiz.done[quizId(topic, i)]).length;
function showHelpBoard(id) {
  const who = HELPERS[id]; if (!who) return;
  let h = '<h2>Help the townsfolk</h2><p class="small">Someone in town has a problem. Answer their question and they pay you for the help. A wrong answer costs nothing, and you learn the right one. Each question pays in full the first time you solve it.</p><table class="list">';
  Object.keys(who).forEach(t => {
    h += '<tr><td><b>' + esc(who[t].name) + '</b><br><small>' + esc(who[t].about) + '</small></td><td>' + TOPIC_NAMES[t] + '<br><small>' + quizCount(t) + ' of ' + QUIZ[t].length + ' solved</small></td>' +
      '<td class="btns"><button data-t="' + t + '" onclick="askQuiz(\'' + id + '\', this.dataset.t)">Help</button></td></tr>';
  });
  openModal(h + '</table>');
}
function askQuiz(id, topic) {
  const list = QUIZ[topic], who = HELPERS[id] && HELPERS[id][topic]; if (!list || !who) return;
  const open = list.map((x, i) => i).filter(i => !G.quiz.done[quizId(topic, i)]), pool = open.length ? open : list.map((x, i) => i);
  let i = pickOne(pool); if (quizNow && quizNow.topic === topic && quizNow.i === i && pool.length > 1) i = pickOne(pool.filter(n => n !== i));
  const order = [0, 1, 2, 3].sort(() => Math.random() - 0.5);
  quizNow = { id, topic, i, order, answered: false };
  const x = list[i];
  openModal('<h2>' + esc(who.name) + '</h2><p><i>"' + esc(who.ask) + '"</i></p><h3>' + esc(x.q) + '</h3><div class="answers">' +
    order.map((n, k) => '<button data-k="' + k + '" onclick="answerQuiz(this.dataset.k)">' + esc(x.a[n]) + '</button>').join('') + '</div>' +
    '<p class="btns"><button class="inline" data-id="' + id + '" onclick="showHelpBoard(this.dataset.id)">Not now</button></p>');
}
function quizPay(first, missed) {
  const full = 20 + 10 * chapterNow();
  return !first ? 5 : missed ? Math.round(full / 2) : full;
}
/* settle one answer: pays for a right one, remembers a wrong one. Returns { gil, extra, first } */
function quizReward(topic, i, right) {
  const key = quizId(topic, i);
  if (!right) { G.quiz.missed[key] = true; return { gil: 0, extra: '', first: false }; }
  const first = !G.quiz.done[key], gil = quizPay(first, G.quiz.missed[key]);
  G.gil += gil; G.quiz.done[key] = true; delete G.quiz.missed[key];
  let extra = ''; const solved = Object.keys(G.quiz.done).length;
  if (first && solved % 4 === 0) { const gift = solved % 8 === 0 ? 'ether' : 'potion'; if (G.items[gift] < ITEMS[gift].max) { G.items[gift]++; extra = ' and a ' + ITEMS[gift].name; } }
  else if (first && solved % 3 === 0) { const mat = pickOne(chapterNow() >= 3 ? ['thorn', 'core', 'feather', 'plate'] : ['ember', 'shell', 'thorn', 'core']); G.mats[mat] = Math.min(99, (G.mats[mat] || 0) + 1); extra = ' and gives you 1 ' + MATS[mat] + ' for the forge'; }
  return { gil, extra, first };
}
function answerQuiz(k) {
  const n = quizNow; if (!n || n.answered) return; n.answered = true;
  const x = QUIZ[n.topic][n.i], key = quizId(n.topic, n.i), right = n.order[Number(k)] === 0;
  let h = '<h2>' + (right ? '<span class="weak">Correct</span>' : '<span class="resist">Not quite</span>') + '</h2><p><b>' + esc(x.q) + '</b></p><p>The answer: <b>' + esc(x.a[0]) + '</b></p><p>' + esc(x.why) + '</p>';
  if (right) {
    const pay = quizReward(n.topic, n.i, true), first = pay.first, gil = pay.gil, extra = pay.extra;
    h += '<p class="gold">' + esc(HELPERS[n.id][n.topic].name.split(',')[0]) + ' pays you ' + gil + ' Sol' + extra + '.' + (first ? '' : ' <small>(You had solved this one before, so it pays little.)</small>') + '</p>';
    sound('buy');
  } else { G.quiz.missed[key] = true; h += '<p class="small">Nothing lost. The question will come round again, and it will still pay.</p>'; sound('click'); }
  autosave(); showTown(n.id);
  openModal(h + '<p class="btns"><button class="inline" data-t="' + n.topic + '" onclick="askQuiz(\'' + n.id + '\', this.dataset.t)">Another question</button><button class="inline" data-id="' + n.id + '" onclick="showHelpBoard(this.dataset.id)">Back</button></p>');
}
