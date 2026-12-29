(() => {
  const menu = document.getElementById('menu');
  const nav = document.getElementById('nav');
  const mobile = matchMedia('(max-width: 760px)');

  function setOpen(open) {
    menu.setAttribute('aria-expanded', String(open));
    nav.classList.toggle('open', open);
  }

  function arrangeNav() {
    // Keep keyboard order consistent with the layout at either size.
    setOpen(false);
    if (mobile.matches) menu.after(nav);
    else document.querySelector('.contact-link').before(nav);
  }
  arrangeNav();
  mobile.addEventListener('change', arrangeNav);
  menu.parentElement.classList.add('has-menu');
  menu.hidden = false;
  menu.addEventListener('click', () => setOpen(!nav.classList.contains('open')));
  document.addEventListener('click', event => {
    if (!menu.contains(event.target)) setOpen(false);
  });
  document.addEventListener('focusin', event => {
    if (!nav.contains(event.target) && !menu.contains(event.target)) setOpen(false);
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && nav.classList.contains('open')) {
      setOpen(false);
      menu.focus();
    }
  });

  const switcher = document.getElementById('work-switch');
  const tabs = Array.from(switcher.querySelectorAll('button'));
  function activate(current) {
    for (const tab of tabs) {
      const selected = current === tab;
      const panel = document.getElementById(tab.getAttribute('aria-controls'));
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
      panel.hidden = !selected;
    }
  }
  for (const tab of tabs) {
    const panel = document.getElementById(tab.getAttribute('aria-controls'));
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', tab.id);
    tab.addEventListener('click', () => activate(tab));
    tab.addEventListener('keydown', event => {
      const step = {ArrowLeft: -1, ArrowRight: 1}[event.key];
      let next;
      if (step) next = tabs[(tabs.indexOf(tab) + step + tabs.length) % tabs.length];
      if (event.key === 'Home') next = tabs[0];
      if (event.key === 'End') next = tabs[tabs.length - 1];
      if (!next) return;
      event.preventDefault();
      activate(next);
      next.focus();
    });
  }
  document.querySelector('.fallback-title').hidden = true;
  activate(tabs[0]);
  switcher.hidden = false;

  // Articles are readable inline without scripting. With dialog support,
  // move the selected article's details into one native modal while open.
  const dialog = document.getElementById('study');
  if (!dialog.showModal) return;
  let source;
  const cases = document.querySelectorAll('.case-link');
  function showStudy(link) {
    source = link;
    const content = link.nextElementSibling;
    dialog.querySelector('.meta').textContent = link.querySelector('.meta').textContent;
    dialog.querySelector('#case-title').textContent = link.querySelector('h3').textContent;
    dialog.querySelector('#case-content').append(content);
    content.hidden = false;
    dialog.showModal();
    dialog.scrollTop = 0;
  }
  cases.forEach(link => {
    link.nextElementSibling.hidden = true;
    link.setAttribute('aria-haspopup', 'dialog');
    link.setAttribute('aria-label', 'Read case study — ' + link.querySelector('h3').textContent);
    link.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      showStudy(link);
    });
  });
  dialog.querySelector('button').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => {
    if (event.target === dialog) dialog.close();
  });
  dialog.addEventListener('close', () => {
    const content = dialog.querySelector('.case');
    content.hidden = true;
    source.after(content);
    source.focus({preventScroll: true});
  });
  const requested = Array.from(cases).find(link => link.hash === location.hash);
  if (requested) {
    requested.focus();
    showStudy(requested);
  }
})();
