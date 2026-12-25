/* Writes every quiz question as one readable HTML page.
   Run from the game folder:  node tools/export_quiz.js > questions.html */
const fs = require('fs'), path = require('path'), vm = require('vm');
const box = {}; vm.createContext(box);
vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'js', 'quiz.js'), 'utf8').split('\nconst HELPERS')[0] + '\nthis.QUIZ = QUIZ;', box);
const QUIZ = box.QUIZ, esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const NAMES = { cyber: 'Cybersecurity', math: 'Maths', science: 'Science' };
let h = '<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>Eclipse Saga: all the questions</title><style>' +
  'body{margin:0;background:#0b1030;color:#e8ecff;font:16px/1.5 "Segoe UI",Arial,sans-serif}main{max-width:900px;margin:0 auto;padding:24px 22px 60px}' +
  'h1,h2{color:#ffe14a}h2{border-top:1px solid #33407a;padding-top:20px;margin-top:30px}.c{background:#141c4a;border:1px solid #33407a;border-radius:8px;padding:10px 16px;margin:12px 0}' +
  '.n{color:#ffe14a;font-weight:bold}.r{color:#7dff9a;font-weight:bold}ul{margin:6px 0}small{color:#a9b6e6}</style></head><body><main>' +
  '<h1>Eclipse Saga: all the questions</h1><p>Every question in the game. The right answer is in green. In the game the four answers are shuffled.</p><p>' +
  Object.keys(QUIZ).map(t => '<a style="color:#bcd0ff" href="#' + t + '">' + NAMES[t] + ' (' + QUIZ[t].length + ')</a>').join(' &nbsp;|&nbsp; ') + '</p>';
Object.keys(QUIZ).forEach(t => {
  h += '<h2 id="' + t + '">' + NAMES[t] + '</h2>';
  QUIZ[t].forEach((q, i) => {
    h += '<div class="c"><span class="n">' + NAMES[t] + ' ' + (i + 1) + '.</span> ' + esc(q.q) + '<ul>' + q.a.map((a, k) => '<li' + (k === 0 ? ' class="r"' : '') + '>' + esc(a) + (k === 0 ? ' &nbsp;(right)' : '') + '</li>').join('') +
      '</ul><small>Shown after the answer: ' + esc(q.why) + '</small></div>';
  });
});
process.stdout.write(h + '</main></body></html>');
