/* trovino.io/pitch · tocar no mascote troca a fala. */
(() => {
  document.querySelectorAll('.guide').forEach(g => {
    const pic = g.querySelector('.g-pic'), say = g.querySelector('.g-say');
    const name = say.querySelector('b').outerHTML;
    const lines = [say.innerHTML.replace(name, '').trim(), ...(g.dataset.alt || '').split('|').filter(Boolean)];
    let i = 0;
    pic.addEventListener('click', () => {
      i = (i + 1) % lines.length;
      say.innerHTML = name + ' ' + lines[i];
      pic.classList.remove('hop'); say.classList.remove('pop'); void pic.offsetWidth;
      pic.classList.add('hop'); say.classList.add('pop');
      setTimeout(() => say.classList.remove('pop'), 250);
    });
    pic.addEventListener('animationend', e => { if (e.animationName === 'hop') pic.classList.remove('hop'); });
  });
})();
