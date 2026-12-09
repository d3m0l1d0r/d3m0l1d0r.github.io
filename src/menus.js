// The drawer is a disclosure: ordinary navigation links keep native Tab order.
export function setupDrawer(doc) {
  const menu = doc.querySelector('#nv');
  const trigger = doc.querySelector('#drawer-toggle');
  function toggle(open, restore = false) {
    menu.classList.toggle('drawer-open', open);
    trigger.setAttribute('aria-expanded', String(open));
    if (open) menu.querySelector('[aria-current], a')?.focus();
    else if (restore) trigger.focus();
  }
  trigger.onclick = () => toggle(!menu.classList.contains('drawer-open'));
  doc.addEventListener('keydown', event => {
    if (event.key === 'Escape' && menu.classList.contains('drawer-open')) toggle(false,true);
  });
  doc.addEventListener('click', event => {
    if (menu.classList.contains('drawer-open') && !trigger.contains(event.target)) toggle(false,true);
  });
}
